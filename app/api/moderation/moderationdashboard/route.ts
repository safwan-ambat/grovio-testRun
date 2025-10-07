import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { ensureConnectionReady } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId } = await auth();
    if (!userId) {
      console.log("Get Moderation Dashboard Data API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const serverid = url.searchParams.get("serverid");
    const platform = url.searchParams.get('platform') || 'discord';

    if (!serverid) {
      console.log("Get Moderation Dashboard Data API - No serverid provided");
      return NextResponse.json({ 
        success: true, 
        data: {
          totalMessagesModerated: 0,
          totalBotActions: 0,
          totalUserActions: 0,
          pendingReviewCount: 0,
        }
      });
    }

    const serverIdStr = String(serverid);
    console.log("Get Moderation Dashboard Data API - Querying server ID:", serverIdStr);
    console.log("Get Moderation Dashboard Data API - Platform:", platform);

    // Connect to appropriate database based on platform using separate connections
    let connection;
    if (platform === 'telegram') {
      const { dbConnect_telegram } = await import('@/app/database/connections');
      connection = dbConnect_telegram;
      console.log("Get Moderation Dashboard Data API - Using Telegram database connection");
    } else {
      const { dbConnect_discord } = await import('@/app/database/connections');
      connection = dbConnect_discord;
      console.log("Get Moderation Dashboard Data API - Using Discord database connection");
    }

    // Ensure connection is ready before proceeding
    await ensureConnectionReady(connection, "Get Moderation Dashboard Data API");

    // Get collections from appropriate database
    const pendingReviewCollection = connection.collection("pendingreviewmessages");
    const moderatedLogsCollection = connection.collection("moderatedmessagelogs");
    const userActionLogsCollection = connection.collection("useractionlogs");

    // Build query based on platform
    let baseQuery: any;
    if (platform === 'telegram') {
      // For Telegram, use chat_id - convert to integer to match database format
      baseQuery = { chat_id: parseInt(serverIdStr) };
    } else {
      // For Discord, use server_id
      baseQuery = { server_id: serverIdStr };
    }

    console.log("Get Moderation Dashboard Data API - Using query:", baseQuery);
    console.log("Get Moderation Dashboard Data API - Query type check:", {
      platform,
      serverIdStr,
      parsedChatId: platform === 'telegram' ? parseInt(serverIdStr) : 'N/A',
      queryType: typeof baseQuery.chat_id || typeof baseQuery.server_id
    });

    // Count queries
    const [
      pendingCount,
      moderatedCount,
      botActions,
      userActionsFromMod,
      userActionLogsCount,
    ] = await Promise.all([
      pendingReviewCollection.countDocuments(baseQuery),
      moderatedLogsCollection.countDocuments(baseQuery),
      moderatedLogsCollection.countDocuments({
        ...baseQuery,
        $or: [{ action_taken_by: "bot" }, { deleted_by: "bot" }],
      }),
      moderatedLogsCollection.countDocuments({
        ...baseQuery,
        $and: [
          { action_taken_by: { $ne: "bot" } },
          { deleted_by: { $ne: "bot" } },
        ],
      }),
      userActionLogsCollection.countDocuments(baseQuery),
    ]);

    // Debug: Check what's actually in the collections
    if (platform === 'telegram') {
      const samplePending = await pendingReviewCollection.findOne({});
      const sampleModerated = await moderatedLogsCollection.findOne({});
      const sampleUserAction = await userActionLogsCollection.findOne({});
      
      console.log("Get Moderation Dashboard Data API - Debug samples:", {
        pendingSample: samplePending ? { chat_id: samplePending.chat_id, type: typeof samplePending.chat_id } : null,
        moderatedSample: sampleModerated ? { chat_id: sampleModerated.chat_id, type: typeof sampleModerated.chat_id } : null,
        userActionSample: sampleUserAction ? { chat_id: sampleUserAction.chat_id, type: typeof sampleUserAction.chat_id } : null
      });
    }

    console.log("Counts => pending:", pendingCount, "| moderated:", moderatedCount, "| bot:", botActions, "| user mod:", userActionsFromMod, "| user logs:", userActionLogsCount);

    return NextResponse.json({
      success: true,
      data: {
        totalMessagesModerated: pendingCount + moderatedCount,
        totalBotActions: botActions,
        totalUserActions: userActionsFromMod + userActionLogsCount,
        pendingReviewCount: pendingCount,
      },
    });
  } catch (error) {
    console.error("Get Moderation Dashboard Data API - Error:", error);
    // Return default data structure instead of error to match other endpoints
    return NextResponse.json(
      {
        success: true,
        data: {
          totalMessagesModerated: 0,
          totalBotActions: 0,
          totalUserActions: 0,
          pendingReviewCount: 0,
        },
      },
      { status: 200 }
    );
  }
}
