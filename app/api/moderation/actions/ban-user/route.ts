import TokenEncoder from "../../token/index";
import axios from "axios";
import { NextResponse } from "next/server";
export async function POST(request: Request) {
  try {
    const body = await request.json();
    console.log("Request body:", body);

    const encoder = new TokenEncoder();
    const { gid, serverId, reason, userId } = body;

    if (!gid || !serverId || !userId) {
      return NextResponse.json(
        { error: "Missing required fields: gid, serverId, or userId" },
        { status: 400 }
      );
    }

    const token = encoder.encodeToken(gid);
    console.log("Generated token for gid:", gid);

    const url = `${process.env.NEXT_PUBLIC_DISCORD_MODERATION_BOT_URL}/api/guild/bans/${userId}`;
    console.log("Calling Discord bot API:", url);

    const res = await axios.put(
      url,
      {
        serverId,
        reason,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      }
    );

    console.log("Discord bot response:", res.data);
    return NextResponse.json(res.data);
  } catch (error: any) {
    console.error("Ban user error:", error);

    if (error.response) {
      console.error("Error response data:", error.response.data);
      console.error("Error response status:", error.response.status);

      return NextResponse.json(
        {
          error: "Discord bot API error",
          details: error.response.data,
          status: error.response.status,
        },
        { status: error.response.status }
      );
    }

    return NextResponse.json(
      { error: "Failed to ban user", details: error.message },
      { status: 500 }
    );
  }
}
