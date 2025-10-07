import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect_telegram, ensureConnectionReady } from "@/app/database/connections";

export async function POST(request: Request) {
  try {
    console.log("Telegram Mark Safe API - Request received");
    
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Telegram Mark Safe API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { chatId, messageId, reason, moderatorId, moderatorEmail } = await request.json();
    
    // Use the moderator email passed from frontend, fallback to userId if not provided
    const userEmail = moderatorEmail || userId;
    
    // Convert chatId and messageId to integers to match database format
    const chatIdInt = parseInt(chatId);
    const messageIdInt = parseInt(messageId);
    
    console.log("Telegram Mark Safe API - Params:", { 
      chatId: chatIdInt, 
      messageId: messageIdInt, 
      userEmail,
      originalChatId: chatId,
      originalMessageId: messageId
    });

    // Connect to Telegram database using the correct pattern
    console.log("Telegram Mark Safe API - Connecting to Telegram database");

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(dbConnect_telegram, "Telegram Mark Safe API");

    // Get the collections from Telegram database - using the working pattern from other routes
    const pendingReviewCollection = dbConnect_telegram.collection("pendingreviewmessages");
    const moderatedLogsCollection = dbConnect_telegram.collection("moderatedmessagelogs");

    // Find the pending message by chatId and messageId
    const pendingMessage = await pendingReviewCollection.findOne({ 
      chat_id: chatIdInt,
      message_id: messageIdInt
    });
    
    if (!pendingMessage) {
      console.log("Telegram Mark Safe API - Message not found");
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    console.log("Telegram Mark Safe API - Found pending message:", pendingMessage.message_text);

    try {
      // Create moderated log entry for marking message as safe
      const moderatedLogEntry = {
        user_id: pendingMessage.user_id,
        username: pendingMessage.username || pendingMessage.user_id,
        chat_id: pendingMessage.chat_id,
        message_id: pendingMessage.message_id,
        action_taken: "marked-safe",
        action_taken_by: userEmail,
        message_text: pendingMessage.message_text,
        confidence_score: pendingMessage.confidence_score,
        violations: pendingMessage.violations,
        reason: reason || "Marked as safe by moderator",
        original_status: pendingMessage.status,
        moderation_rules_applied: {
          custom_confidence: pendingMessage.confidence_score,
          manual_review: true
        },
        action_taken_at: new Date()
      };

      console.log("Telegram Mark Safe API - moderatedLogEntry", moderatedLogEntry);

      // Insert into moderated logs
      const insertResult = await moderatedLogsCollection.insertOne(moderatedLogEntry);
      console.log("Telegram Mark Safe API - Inserted moderated log:", insertResult.insertedId);

      // Remove from pending review since it's now marked as safe
      const deleteResult = await pendingReviewCollection.deleteOne({ 
        chat_id: chatIdInt,
        message_id: messageIdInt
      });
      console.log("Telegram Mark Safe API - Deleted pending message:", deleteResult.deletedCount);

      if (deleteResult.deletedCount === 0) {
        console.warn("Telegram Mark Safe API - Warning: Pending message was not deleted");
      }

      return NextResponse.json({
        success: true,
        message: "Message marked as safe successfully",
        moderatedLogId: insertResult.insertedId
      });

    } catch (dbError) {
      console.error("Telegram Mark Safe API - Database error:", dbError);
      return NextResponse.json(
        { error: "Database operation failed", details: dbError instanceof Error ? dbError.message : "Unknown error" },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error("Telegram Mark Safe API - Error:", error);
    return NextResponse.json(
      { error: "Failed to mark message as safe", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}