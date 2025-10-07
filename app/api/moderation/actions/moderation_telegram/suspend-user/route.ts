import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect_telegram, ensureConnectionReady } from "@/app/database/connections";
import { createUserActionLogEntry, parseDurationToSeconds } from "@/lib/userActionLogUtils";

export async function POST(request: Request) {
  try {
    console.log("Telegram Suspend User API - Request received");

    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Telegram Suspend User API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      chatId,
      messageId,
      userId: targetUserId,
      reason,
      duration,
      moderatorEmail,
    } = await request.json();

    // Use the moderator email passed from frontend, fallback to userId if not provided
    const userEmail = moderatorEmail || userId;

    // Convert chatId and messageId to integers to match database format
    const chatIdInt = parseInt(chatId);
    const messageIdInt = parseInt(messageId);

    console.log("Telegram Suspend User API - Params:", {
      chatId: chatIdInt,
      messageId: messageIdInt,
      targetUserId,
      duration,
      userEmail,
      originalChatId: chatId,
      originalMessageId: messageId
    });

    // Convert duration to until_date timestamp
    const parseDurationToTimestamp = (durationStr: string): number => {
      const [amountStr, unit] = durationStr.split("-");
      const amount = parseInt(amountStr);

      const unitToMinutes: Record<string, number> = {
        minute: 1,
        minutes: 1,
        hour: 60,
        hours: 60,
        day: 1440, // 60 * 24
        days: 1440,
        week: 10080, // 60 * 24 * 7
        weeks: 10080,
        month: 43200, // 60 * 24 * 30
        months: 43200,
        year: 525600, // 60 * 24 * 365
      };

      const minutes = amount * (unitToMinutes[unit] || 0);
      const currentTime = Math.floor(Date.now() / 1000); // Current time in seconds
      const suspensionTime = minutes * 60; // Convert minutes to seconds
      return currentTime + suspensionTime;
    };



    const untilDate = duration
      ? parseDurationToTimestamp(duration)
      : Math.floor(Date.now() / 1000) + 3600; // Default 1 hour

    console.log(
      "Telegram Suspend User API - Until date:",
      untilDate,
      "Duration:",
      duration
    );

    // Connect to Telegram database using the correct pattern
    console.log("Telegram Suspend User API - Connecting to Telegram database");

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(dbConnect_telegram, "Telegram Suspend User API");

    // Get the collections from Telegram database - using the working pattern from other routes
    const pendingReviewCollection = dbConnect_telegram.collection(
      "pendingreviewmessages"
    );
    const moderatedLogsCollection = dbConnect_telegram.collection(
      "moderatedmessagelogs"
    );
    const userActionLogsCollection =
      dbConnect_telegram.collection("useractionlogs");

    // Find the pending message by chatId and messageId
    const pendingMessage = await pendingReviewCollection.findOne({
      chat_id: chatIdInt,
      message_id: messageIdInt,
    });

    if (!pendingMessage) {
      console.log(
        "Telegram Suspend User API - Pending message not found, proceeding with Telegram suspend only"
      );
    } else {
      console.log(
        "Telegram Suspend User API - Found pending message:",
        pendingMessage.message_text
      );
    }

    try {
      // Step 1: Suspend user from Telegram chat
      console.log(
        "Telegram Suspend User API - Calling Telegram bot suspend API"
      );

      const telegramSuspendResponse = await fetch(
        `${process.env.NEXT_PUBLIC_TELEGRAM_MODERATION_BOT_URL}/users/bot/suspendChatMember`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            user_id: targetUserId,
            until_date: untilDate,
          }),
        }
      );

      const telegramSuspendResult = await telegramSuspendResponse.json();
      console.log(
        "Telegram Suspend User API - Telegram suspend response:",
        telegramSuspendResult
      );

      if (!telegramSuspendResponse.ok) {
        throw new Error(
          `Telegram suspend API error: ${
            telegramSuspendResult.error || "Unknown error"
          }`
        );
      }

      // Step 2: Delete the message from Telegram
      console.log(
        "Telegram Suspend User API - Calling Telegram bot delete message API"
      );

      const telegramDeleteResponse = await fetch(
        `${process.env.NEXT_PUBLIC_TELEGRAM_MODERATION_BOT_URL}/users/bot/deleteMessage`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chat_id: chatId,
            message_id: String(messageId),
          }),
        }
      );

      const telegramDeleteResult = await telegramDeleteResponse.json();
      console.log(
        "Telegram Suspend User API - Telegram delete response:",
        telegramDeleteResult
      );

      if (!telegramDeleteResponse.ok) {
        console.warn(
          "Telegram Suspend User API - Failed to delete message, but proceeding with logging"
        );
      }

      // Step 3 & 4: Create logs only if we found a pending message
      if (pendingMessage) {
        try {
          // Step 3: Create moderated log entry for message deletion
          const moderatedLogEntry = {
            user_id: pendingMessage.user_id,
            username: pendingMessage.username || pendingMessage.user_id,
            chat_id: pendingMessage.chat_id,
            message_id: pendingMessage.message_id,
            action_taken: "deleted",
            deleted_by: userEmail,
            message_text: pendingMessage.message_text,
            confidence_score: pendingMessage.confidence_score,
            violations: pendingMessage.violations,
            reason: reason || "Message deleted due to user suspend action",
            original_status: pendingMessage.status,
            moderation_rules_applied: {
              custom_confidence: pendingMessage.confidence_score,
              manual_review: true,
            },
            action_taken_at: new Date()
          };

          console.log(
            "Telegram Suspend User API - moderatedLogEntry",
            moderatedLogEntry
          );

          // Insert into moderated logs
          const moderatedInsertResult = await moderatedLogsCollection.insertOne(
            moderatedLogEntry
          );
          console.log(
            "Telegram Suspend User API - Inserted moderated log:",
            moderatedInsertResult.insertedId
          );

          // Step 4: Create user action log entry
          const userActionLogEntry = createUserActionLogEntry({
            user_id: pendingMessage.user_id,
            username: pendingMessage.username || pendingMessage.user_id,
            message_id: pendingMessage.message_id,
            action_type: "suspend",
            duration: duration ? parseDurationToSeconds(duration) : null,
            triggering_message: pendingMessage.message_text,
            violations: pendingMessage.violations || [],
            confidence_score: pendingMessage.confidence_score || 0,
            moderator: userEmail,
            action_taken_by: userEmail,
            reason: reason || "User suspended for policy violation",
            chat_id: pendingMessage.chat_id
          });

          console.log(
            "Telegram Suspend User API - userActionLogEntry",
            userActionLogEntry
          );

          // Insert into user action logs
          const userActionInsertResult =
            await userActionLogsCollection.insertOne(userActionLogEntry);
          console.log(
            "Telegram Suspend User API - Inserted user action log:",
            userActionInsertResult.insertedId
          );

          // Step 5: Remove from pending review
          const deleteResult = await pendingReviewCollection.deleteOne({
            chat_id: chatIdInt,
            message_id: messageIdInt,
          });
          console.log(
            "Telegram Suspend User API - Deleted pending message:",
            deleteResult.deletedCount
          );

          if (deleteResult.deletedCount === 0) {
            console.warn(
              "Telegram Suspend User API - Warning: Pending message was not deleted"
            );
          }
        } catch (dbError) {
          console.error(
            "Telegram Suspend User API - Database logging error:",
            dbError
          );
          // Continue with success response even if logging fails
        }
      } else {
        console.log(
          "Telegram Suspend User API - No pending message found, skipping database logging"
        );
      }

      return NextResponse.json({
        success: true,
        message: "User suspended successfully from Telegram",
        telegramSuspendResponse: telegramSuspendResult,
        telegramDeleteResponse: telegramDeleteResult,
        moderatedLogId: pendingMessage ? "logged" : "no_pending_message",
        userActionLogId: pendingMessage ? "logged" : "no_pending_message",
        duration: duration,
        untilDate: untilDate,
        suspendedUntil: new Date(untilDate * 1000).toISOString(),
      });
    } catch (actionError) {
      console.error("Telegram Suspend User API - Action error:", actionError);
      return NextResponse.json(
        {
          error: "Failed to suspend user from Telegram",
          details:
            actionError instanceof Error
              ? actionError.message
              : "Unknown error",
        },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error("Telegram Suspend User API - Error:", error);
    return NextResponse.json(
      {
        error: "Failed to suspend user",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
