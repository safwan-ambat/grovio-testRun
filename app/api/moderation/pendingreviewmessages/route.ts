import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect_telegram, dbConnect_discord, ensureConnectionReady } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Pending Review Messages API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse URL parameters
    const url = new URL(request.url);
    const serverid = url.searchParams.get('serverid');
    const user_id = url.searchParams.get('user_id');
    const platform = url.searchParams.get('platform') || 'discord';


    console.log("Pending Review Messages API - Server ID -----------------------------------------:", typeof serverid);;

    console.log("Pending Review Messages API - Server ID:", serverid);
    console.log("Pending Review Messages API - User ID:", user_id);
    console.log("Pending Review Messages API - Platform:", platform);

    // If no serverid provided, return empty data
    if (!serverid) {
      console.log("Pending Review Messages API - No server ID provided, returning empty data");
      return NextResponse.json({
        success: true,
        data: []
      });
    }

    // Connect to appropriate database based on platform using separate connections
    let connection;
    if (platform === 'telegram') {
      connection = dbConnect_telegram;
      console.log("Pending Review Messages API - Using Telegram database connection");
    } else {
      connection = dbConnect_discord;
      console.log("Pending Review Messages API - Using Discord database connection");
    }

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(connection, "Pending Review Messages API");

    // Get the collection from appropriate database
    const pendingReviewCollection = connection.collection("pendingreviewmessages");
    console.log("Pending Review Messages API - Got pendingreviewmessages collection");

    // Build query based on platform
    let query: any;
    if (platform === 'telegram') {
      // For Telegram, use chat_id
      query = { chat_id: parseInt(serverid) };
    } else {
      // For Discord, use server_id
      query = { server_id: serverid };
    }

    const pendingMessages = await pendingReviewCollection.find(query).sort({ created_at: -1 }).toArray();
    
    console.log("Pending Review Messages API - Found messages:", pendingMessages.length);

    return NextResponse.json({
      success: true,
      data: pendingMessages
    });

  } catch (error) {
    console.error("Pending Review Messages API - Error:", error);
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