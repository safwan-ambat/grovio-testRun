import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Social from "@/app/database/models/Social";
import dbConnect from "@/app/database";

export async function GET() {
  try {
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Find social record for the user
    const social = await Social.findOne({ user_id: userId });

    if (!social || !social.social_id || social.social_id.length === 0) {
      return NextResponse.json({
        serverId: null,
        message: "No Discord server connected",
      });
    }

    // Find the first Discord server (platform_id starts with 'D')
    const discordServer = social.social_id.find(
      (item: any) => item.platform_id && item.platform_id.startsWith("D")
    );

    if (!discordServer) {
      return NextResponse.json({
        serverId: null,
        message: "No Discord server found",
      });
    }

    return NextResponse.json({
      serverId: discordServer.server_id,
      platformId: discordServer.platform_id,
      serverName: discordServer.serverName || null,
    });
  } catch (error) {
    console.error("Error fetching Discord server:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
