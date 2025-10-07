import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { createUserActionLogEntry } from "@/lib/userActionLogUtils";
import { dbConnect_telegram, dbConnect_discord, ensureConnectionReady } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("User Action Logs API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse URL parameters
    const url = new URL(request.url);
    const serverid = url.searchParams.get("serverid");
    const user_id = url.searchParams.get("user_id");
    const platform = url.searchParams.get('platform') || 'discord';

    console.log("User Action Logs API - Server ID:", serverid);
    console.log("User Action Logs API - User ID:", user_id);
    console.log("User Action Logs API - Platform:", platform);

    // If no serverid provided, return empty data
    if (!serverid) {
      console.log(
        "User Action Logs API - No server ID provided, returning empty data"
      );
      return NextResponse.json({
        success: true,
        data: [],
      });
    }

    // Connect to appropriate database based on platform using separate connections
    let connection;
    if (platform === 'telegram') {
      connection = dbConnect_telegram;
      console.log("User Action Logs API - Using Telegram database connection");
    } else {
      connection = dbConnect_discord;
      console.log("User Action Logs API - Using Discord database connection");
    }

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(connection, "User Action Logs API");

    const userActionLogsCollection = connection.collection("useractionlogs");
    console.log("User Action Logs API - Got useractionlogs collection");

    // Build query based on platform
    let query: any;
    if (platform === 'telegram') {
      // For Telegram, use chat_id
      query = { chat_id: parseInt(serverid) };
    } else {
      // For Discord, use server_id
      query = { server_id: serverid };
    }

    const userActionLogs = await userActionLogsCollection
      .find(query)
      .sort({ action_taken_at: -1 })
      .limit(50)
      .toArray();

    console.log("User Action Logs API - Found logs:", userActionLogs.length);

    return NextResponse.json({
      success: true,
      data: userActionLogs,
    });
  } catch (error) {
    console.error("User Action Logs API - Error:", error);
    return NextResponse.json(
      {
        success: true,
        data: [], // Return empty data instead of error
      },
      { status: 200 }
    );
  }
}

export async function POST(request: Request) {
  try {
    // Parse the request body
    const { messageId, actionType, duration, reason, action_taken_by, platform } =
      await request.json();

    if (!messageId || !actionType) {
      return NextResponse.json(
        { error: "Message ID and action type are required" },
        { status: 400 }
      );
    }

    const platformToUse = platform || 'discord';

    console.log("User Action Logs API - Message ID:", messageId);
    console.log("User Action Logs API - Action Type:", actionType);
    console.log("User Action Logs API - User ID:", action_taken_by);
    console.log("User Action Logs API - Platform:", platformToUse);

    // Connect to appropriate database based on platform using separate connections
    let connection;
    if (platformToUse === 'telegram') {
      connection = dbConnect_telegram;
      console.log("User Action Logs API POST - Using Telegram database connection");
    } else {
      connection = dbConnect_discord;
      console.log("User Action Logs API POST - Using Discord database connection");
    }

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(connection, "User Action Logs API POST");

    const pendingReviewCollection = connection.collection("pendingreviewmessages");
    const userActionLogsCollection = connection.collection("useractionlogs");

    // Find the pending message
    const ObjectId = mongoose.Types.ObjectId;
    const pendingMessage = await pendingReviewCollection.findOne({
      _id: new ObjectId(messageId),
    });

    if (!pendingMessage) {
      return NextResponse.json({ error: "Message not found" }, { status: 404 });
    }

    console.log(
      "User Action Logs API - Found pending message:",
      pendingMessage.message_text
    );

    // Create user action log entry with platform-specific fields
    const userActionLogEntry = createUserActionLogEntry({
      user_id: pendingMessage.user_id,
      username: pendingMessage.username || pendingMessage.user_id,
      message_id: pendingMessage.message_id,
      action_type: actionType as any,
      duration: duration || null,
      triggering_message: pendingMessage.message_text,
      violations: pendingMessage.violations || [],
      confidence_score: pendingMessage.confidence_score || 0,
      moderator: action_taken_by || "Moderator",
      action_taken_by: action_taken_by || "Moderator",
      reason: reason || `User ${actionType}ed for policy violation`,
      ...(platformToUse === 'telegram' ? {
        chat_id: pendingMessage.chat_id,
        ...(pendingMessage.message_thread_id && { message_thread_id: pendingMessage.message_thread_id })
      } : {
        server_id: pendingMessage.server_id,
        channel_id: pendingMessage.channel_id
      })
    });

    // Insert into user action logs
    const insertResult = await userActionLogsCollection.insertOne(
      userActionLogEntry
    );
    console.log(
      "User Action Logs API - Inserted user action log:",
      insertResult.insertedId
    );

    // NOTE: We don't remove from pending review here anymore
    // This will be handled by the handleDeleteMessage function
    // to ensure proper Discord deletion and logging
    console.log(
      "User Action Logs API - User action logged, message deletion will be handled separately"
    );

    return NextResponse.json({
      success: true,
      message: `User action (${actionType}) recorded successfully`,
      userActionLogId: insertResult.insertedId,
    });
  } catch (error) {
    console.error("User Action Logs API - Error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
