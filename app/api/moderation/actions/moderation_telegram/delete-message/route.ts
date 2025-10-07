import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect_telegram, ensureConnectionReady } from "@/app/database/connections";

export async function POST(request: Request) {
  try {
    console.log("Telegram Delete Message API - Request received");
    
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Telegram Delete Message API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { chatId, messageId, reason, moderatorId, moderatorEmail } = await request.json();
    
    // Use the moderator email passed from frontend, fallback to userId if not provided
    const userEmail = moderatorEmail || userId;
    
    // Ensure chatId and messageId are integers to match database format
    const chatidInt = parseInt(chatId);
    const messageIdInt = parseInt(messageId);
    
    console.log("Telegram Delete Message API - Params:", { 
      chatId: chatidInt, 
      messageId: messageIdInt, 
      userEmail,
      originalChatId: chatId,
      originalMessageId: messageId
    });

    // Connect to Telegram database
    console.log("Telegram Delete Message API - Connecting to Telegram database");

    // Get the collections from Telegram database
    const db = dbConnect_telegram;
    
    // Ensure connection is ready before proceeding
    await ensureConnectionReady(db, "Telegram Delete Message API");
    
    const pendingReviewCollection = db.collection("pendingreviewmessages");
    const moderatedLogsCollection = db.collection("moderatedmessagelogs");

    // Find the pending message by chatId and messageId
    console.log("Telegram Delete Message API - Searching for pending message with query:", { 
      chat_id: chatidInt, 
      message_id: messageIdInt 
    });
    
    const pendingMessage = await pendingReviewCollection.findOne({ 
      chat_id: chatidInt,
      message_id: messageIdInt
    });
    
    if (!pendingMessage) {
      console.log("Telegram Delete Message API - Pending message not found, proceeding with Telegram deletion only");
      
      // Let's also try to find any message with similar IDs for debugging
      const debugQuery = await pendingReviewCollection.findOne({ 
        chat_id: chatidInt 
      });
      console.log("Telegram Delete Message API - Debug: Found any message with same chat_id:", debugQuery ? "Yes" : "No");
      if (debugQuery) {
        console.log("Telegram Delete Message API - Debug: Sample message_id from DB:", debugQuery.message_id, "Type:", typeof debugQuery.message_id);
        console.log("Telegram Delete Message API - Debug: Looking for message_id:", messageIdInt, "Type:", typeof messageIdInt);
      }
    } else {
      console.log("Telegram Delete Message API - Found pending message:", pendingMessage.message_text);

      try {
        // Create moderated log entry for message deletion
        const moderatedLogEntry = {
          user_id: pendingMessage.user_id,
          username: pendingMessage.username || pendingMessage.user_id,
          chat_id: parseInt(pendingMessage.chat_id),
          message_id: parseInt(pendingMessage.message_id),
          action_taken: "deleted",
          deleted_by: userEmail,
          message_text: pendingMessage.message_text,
          confidence_score: pendingMessage.confidence_score,
          violations: pendingMessage.violations,
          reason: reason || "Message deleted by moderator",
          original_status: pendingMessage.status,
          moderation_rules_applied: {
            custom_confidence: pendingMessage.confidence_score,
            manual_review: true
          },
          action_taken_at: new Date()
        };

        console.log("Telegram Delete Message API - moderatedLogEntry", moderatedLogEntry);

        // Insert into moderated logs
        const insertResult = await moderatedLogsCollection.insertOne(moderatedLogEntry);
        console.log("Telegram Delete Message API - Successfully inserted moderated log with ID:", insertResult.insertedId);
        console.log("Telegram Delete Message API - Insert result acknowledged:", insertResult.acknowledged);
      } catch (dbError) {
        console.error("Telegram Delete Message API - Database logging error:", dbError);
        // Continue with Telegram deletion even if logging fails
      }
    }

    // Delete from Telegram server
    try {
      console.log("Telegram Delete Message API - Calling Telegram bot delete API");
      
      const telegramResponse = await fetch(`${process.env.NEXT_PUBLIC_TELEGRAM_MODERATION_BOT_URL}/users/bot/deleteMessage`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          chat_id: chatidInt,
          message_id: messageIdInt,
        }),
      });

      const telegramResult = await telegramResponse.json();
      console.log("Telegram Delete Message API - Telegram deletion response:", telegramResult);

      if (!telegramResponse.ok) {
        throw new Error(`Telegram API error: ${telegramResult.error || 'Unknown error'}`);
      }

      // If Telegram deletion was successful and we found a pending message, remove it from pending review
      if (pendingMessage && telegramResult) {
        try {
          console.log("Telegram Delete Message API - Attempting to delete pending message with query:", {
            chat_id: chatidInt,
            message_id: messageIdInt
          });
          
          const deleteResult = await pendingReviewCollection.deleteOne({ 
            chat_id: chatidInt,
            message_id: messageIdInt
          });
          
          console.log("Telegram Delete Message API - Delete operation result:");
          console.log("  - Deleted count:", deleteResult.deletedCount);
          console.log("  - Acknowledged:", deleteResult.acknowledged);
          
          if (deleteResult.deletedCount === 0) {
            console.warn("Telegram Delete Message API - Warning: No pending message was deleted from database");
          } else {
            console.log("Telegram Delete Message API - Successfully deleted pending message from database");
          }
        } catch (dbError) {
          console.error("Telegram Delete Message API - Error deleting pending message:", dbError);
          // Don't fail the whole operation if pending cleanup fails
        }
      }

      return NextResponse.json({
        success: true,
        message: "Message deleted successfully from Telegram",
        telegramResponse: telegramResult
      });

    } catch (telegramError) {
      console.error("Telegram Delete Message API - Telegram API error:", telegramError);
      return NextResponse.json(
        { 
          error: "Failed to delete message from Telegram", 
          details: telegramError instanceof Error ? telegramError.message : "Unknown error" 
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error("Telegram Delete Message API - Error:", error);
    return NextResponse.json(
      { error: "Failed to delete message", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
} 