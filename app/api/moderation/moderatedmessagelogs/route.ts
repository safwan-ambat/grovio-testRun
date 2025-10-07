import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ensureConnectionReady } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Moderated Message Logs API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse URL parameters
    const url = new URL(request.url);
    const serverid = url.searchParams.get('serverid');
    const user_id = url.searchParams.get('user_id');
    const platform = url.searchParams.get('platform') || 'discord';

    console.log("Moderated Message Logs API - Server ID:", serverid);
    console.log("Moderated Message Logs API - User ID:", user_id);
    console.log("Moderated Message Logs API - Platform:", platform);

    // If no serverid provided, return empty data
    if (!serverid) {
      console.log("Moderated Message Logs API - No server ID provided, returning empty data");
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // Connect to appropriate database based on platform using separate connections
    let connection;
    if (platform === 'telegram') {
      const { dbConnect_telegram } = await import('@/app/database/connections');
      connection = dbConnect_telegram;
      console.log("Moderated Message Logs API - Using Telegram database connection");
    } else {
      const { dbConnect_discord } = await import('@/app/database/connections');
      connection = dbConnect_discord;
      console.log("Moderated Message Logs API - Using Discord database connection");
    }

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(connection, "Moderated Message Logs API");

    // Get the collection from appropriate database
    const moderatedLogsCollection = connection.collection("moderatedmessagelogs");
    console.log("Moderated Message Logs API - Got moderatedmessagelogs collection");

    // Build query based on platform
    let query: any;
    if (platform === 'telegram') {
      // For Telegram, use chat_id - convert to integer and handle both string and number formats
      const chatId = parseInt(serverid);
      query = { chat_id: chatId };
      console.log("Moderated Message Logs API - Telegram query:", query);
    } else {
      // For Discord, use server_id
      query = { server_id: serverid };
      console.log("Moderated Message Logs API - Discord query:", query);
    }

    // Sort by action_taken_at instead of created_at, as that's the field used in moderated logs
    const moderatedLogs = await moderatedLogsCollection
      .find(query)
      .sort({ action_taken_at: -1 })
      .limit(50)
      .toArray();
    
    console.log("Moderated Message Logs API - Found logs:", moderatedLogs.length);
    
    // Debug: Log a sample log entry to see the structure
    if (moderatedLogs.length > 0) {
      console.log("Moderated Message Logs API - Sample log entry:", {
        chat_id: moderatedLogs[0].chat_id,
        action_taken: moderatedLogs[0].action_taken,
        action_taken_at: moderatedLogs[0].action_taken_at
      });
    }

    return NextResponse.json({
      success: true,
      data: moderatedLogs
    });

  } catch (error) {
    console.error("Moderated Message Logs API - Error:", error);
    // Return empty data instead of error to match other endpoints
    return NextResponse.json(
      {
        success: true,
        data: []
      },
      { status: 200 }
    );
  }
} 