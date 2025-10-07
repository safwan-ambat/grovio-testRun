import TokenEncoder from "../../token/index";
import axios from "axios";
import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect_discord, ensureConnectionReady } from "@/app/database/connections";

export async function POST(request: Request) {
  try {
    console.log(request);
    
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Delete Message API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const encoder = new TokenEncoder();
    const { gid, serverId, channelId, messageId, reason, moderatorId, moderatorEmail } = await request.json();
    
    // Use the moderator email passed from frontend, fallback to userId if not provided
    const userEmail = moderatorEmail || userId;
    
    console.log("Delete Message API - Params:", { gid, serverId, channelId, messageId });

    // Connect to Discord database
    console.log("Delete Message API - Connecting to Discord database");

    // Get the collections from Discord database
    const db = dbConnect_discord;
    
    // Ensure connection is ready before proceeding
    await ensureConnectionReady(db, "Delete Message API");
    
    const pendingReviewCollection = db.collection("pendingreviewmessages");
    const moderatedLogsCollection = db.collection("moderatedmessagelogs");

    // Find the pending message by serverId, channelId, and messageId
    const pendingMessage = await pendingReviewCollection.findOne({ 
      server_id: serverId,
      channel_id: channelId,
      message_id: messageId
    });
    
    if (!pendingMessage) {
      console.log("Delete Message API - Pending message not found, proceeding with Discord deletion only");
    } else {
      console.log("Delete Message API - Found pending message:", pendingMessage.message_text);

      try {
        // Create moderated log entry for message deletion
        const moderatedLogEntry = {
          user_id: pendingMessage.user_id,
          username: pendingMessage.username || pendingMessage.user_id,
          server_id: pendingMessage.server_id,
          message_id: pendingMessage.message_id,
          channel_id: pendingMessage.channel_id,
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

        console.log("Delete Message API - moderatedLogEntry", moderatedLogEntry);

        // Insert into moderated logs
        const insertResult = await moderatedLogsCollection.insertOne(moderatedLogEntry);
        console.log("Delete Message API - Inserted moderated log:", insertResult.insertedId);
      } catch (dbError) {
        console.error("Delete Message API - Database logging error:", dbError);
        // Continue with Discord deletion even if logging fails
      }
    }

    // Delete from Discord
    const token = encoder.encodeToken(gid);
    const res = await axios.post(
      `${process.env.NEXT_PUBLIC_DISCORD_MODERATION_BOT_URL}/api/bot/deleteMessage`,
      {
        serverId,
        channelId,
        messageId,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );

    console.log("Delete Message API - Discord deletion response:", res.data);

    // If Discord deletion was successful and we found a pending message, remove it from pending review
    if (pendingMessage && res.data) {
      try {
        const deleteResult = await pendingReviewCollection.deleteOne({ 
          server_id: serverId,
          channel_id: channelId,
          message_id: messageId
        });
        console.log("Delete Message API - Deleted pending message:", deleteResult.deletedCount);
      } catch (dbError) {
        console.error("Delete Message API - Error deleting pending message:", dbError);
        // Don't fail the whole operation if pending cleanup fails
      }
    }

    return NextResponse.json({
      success: true,
      message: "Message deleted successfully",
      discordResponse: res.data
    });
  } catch (error) {
    console.error("Delete Message API - Error:", error);
    return NextResponse.json(
      { error: "Failed to delete message", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
}
