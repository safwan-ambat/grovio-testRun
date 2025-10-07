import TokenEncoder from "../../token/index";
import axios from "axios";
import { NextResponse } from "next/server";
export async function POST(request: Request) {
  try {
    console.log(request);
    const encoder = new TokenEncoder();
    const { gid, serverId, reason, userId, duration } = await request.json();
    const token = encoder.encodeToken(gid);
    const res = await axios.post(
      `${process.env.NEXT_PUBLIC_DISCORD_MODERATION_BOT_URL}/api/moderation/timeout`,
      {
        serverId,
        reason,
        userId,
        duration,
      },
      {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }
    );
    return NextResponse.json(res.data);
  } catch (error) {
    return NextResponse.json(
      { error: "Failed to suspend user" },
      { status: 500 }
    );
  }
}
