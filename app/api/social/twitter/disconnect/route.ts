import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/app/database";
import Social from "@/app/database/models/Social";
import Organization from "@/app/database/models/Organization";
import { auth } from "@clerk/nextjs/server";
import { TwitterAuthDataService } from "@/lib/services/TwitterAuthDataService";
import axios from "axios";

interface TwitterDisconnectBody {
  serverId?: string; // author_id of the Twitter account to disconnect
  username?: string; // username of the Twitter account to disconnect
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();
    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Resolve organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    let body: TwitterDisconnectBody;
    try {
      body = (await request.json()) as TwitterDisconnectBody;
    } catch (e) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body?.serverId && !body?.username) {
      return NextResponse.json(
        { error: "Either 'serverId' or 'username' is required" },
        { status: 400 }
      );
    }

    // Find the social record
    const social = await Social.findOne({ orgId: organization.g_id });
    if (!social) {
      return NextResponse.json(
        { error: "No social connections found for this organization" },
        { status: 404 }
      );
    }

    // Find the Twitter connection to disconnect
    let connectionIndex = -1;
    let targetConnection: any = null;

    if (body.serverId) {
      connectionIndex = social.social_id.findIndex(
        (connection: any) =>
          connection.platform?.toLowerCase() === "twitter" &&
          connection.server_id === body.serverId
      );
    } else if (body.username) {
      connectionIndex = social.social_id.findIndex(
        (connection: any) =>
          connection.platform?.toLowerCase() === "twitter" &&
          connection.server_name?.toLowerCase() === body.username.toLowerCase()
      );
    }

    if (connectionIndex === -1) {
      return NextResponse.json(
        { error: "Twitter connection not found" },
        { status: 404 }
      );
    }

    targetConnection = social.social_id[connectionIndex];

    // Step 1: Disconnect from the Twitter bot service
    try {
      console.log(
        `Disconnecting Twitter bot for username: ${targetConnection.server_name}, author_id: ${targetConnection.server_id}`
      );

      const response = await axios.post(
        `${process.env.NEXT_PUBLIC_TWITTER_BOT_URL}/users/${targetConnection.server_id}/disable-scheduler`,
        {},
        {
          headers: {
            "Content-Type": "application/json",
          },
        }
      );

      if (response.data.success) {
        console.log(
          `✅ Twitter scheduler disabled for user ${targetConnection.server_name} (author_id: ${targetConnection.server_id})`
        );
      } else {
        console.log(
          `❌ Failed to disable scheduler for Twitter user ${targetConnection.server_name}:`,
          response.data.message || response.data
        );
      }
    } catch (error: any) {
      console.error(
        `❌ Error disabling scheduler for Twitter user ${targetConnection.server_name}:`,
        error.response?.data || error.message
      );
      // Continue with disconnect even if bot API fails
    }

    // Step 2: Remove Twitter auth data from database
    try {
      const removed = await TwitterAuthDataService.removeTwitterAuthData(
        userId,
        orgId,
        targetConnection.server_id
      );
      console.log(
        `Twitter auth data removal ${
          removed ? "successful" : "failed"
        } for user ${targetConnection.server_name}`
      );
    } catch (error) {
      console.error("Error removing Twitter auth data:", error);
      // Continue with disconnect even if auth data removal fails
    }

    // Step 3: Update the social connection to inactive
    social.social_id[connectionIndex].active = false;
    social.markModified("social_id");
    await social.save();

    console.log(
      `Platform twitter (server: ${targetConnection.server_id}) disconnected successfully for org: ${organization.g_id}`
    );

    return NextResponse.json({
      success: true,
      message: `Twitter account @${targetConnection.server_name} disconnected successfully`,
      data: {
        username: targetConnection.server_name,
        author_id: targetConnection.server_id,
        platform_id: targetConnection.platform_id,
      },
    });
  } catch (error: any) {
    console.error("[twitter/disconnect] error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
