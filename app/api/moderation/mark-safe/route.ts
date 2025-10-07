import { NextResponse } from "next/server";
import { dbConnect_discord } from "@/app/database";

export async function POST(request: Request) {
  try {


    // Parse the request body
    const { messageId, reason , action_taken_by } = await request.json();

    if (!messageId) {
      return NextResponse.json({ error: "Message ID is required" }, { status: 400 });
    }

    console.log("Mark Safe API - Message ID:", messageId);

    // Connect to Discord database
    await dbConnect_discord();
    console.log("Mark Safe API - Connected to Discord database");

    // Get the collections from Discord database
    const mongoose = require("mongoose");
    const db = mongoose.connection.db;
    
    if (!db) {
      throw new Error("Database connection not established");
    }
    
    const pendingReviewCollection = db.collection("pendingreviewmessages");
    const moderatedLogsCollection = db.collection("moderatedmessagelogs");

    // Find the pending message
    const ObjectId = mongoose.Types.ObjectId;
    const pendingMessage = await pendingReviewCollection.findOne({ _id: new ObjectId(messageId) });
    
    if (!pendingMessage) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    console.log("Mark Safe API - Found pending message:", pendingMessage.message_text);

    // Create moderated log entry
    const moderatedLogEntry = {
      user_id: pendingMessage.user_id,
      username: pendingMessage.username || pendingMessage.user_id, // Store username in direct field
      server_id: pendingMessage.server_id,
      message_id: pendingMessage.message_id,
      channel_id: pendingMessage.channel_id,
      action_taken: "marked-safe",
      action_taken_by: action_taken_by || "Moderator", // Using the portal user's ID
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

    // Insert into moderated logs
    const insertResult = await moderatedLogsCollection.insertOne(moderatedLogEntry);
    console.log("Mark Safe API - Inserted moderated log:", insertResult.insertedId);

    // Remove from pending review
    const deleteResult = await pendingReviewCollection.deleteOne({ _id: new ObjectId(messageId) });
    console.log("Mark Safe API - Deleted pending message:", deleteResult.deletedCount);

    if (deleteResult.deletedCount === 0) {
      console.warn("Mark Safe API - Warning: Pending message was not deleted");
    }

    return NextResponse.json({
      success: true,
      message: "Message marked as safe successfully",
      moderatedLogId: insertResult.insertedId
    });

  } catch (error) {
    console.error("Mark Safe API - Error:", error);
    return NextResponse.json(
      { error: "Internal server error", details: error instanceof Error ? error.message : "Unknown error" },
      { status: 500 }
    );
  }
} 