import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import TokenEncoder from "../../../../moderation/token";

const AGENT_API_URL = process.env.AGENT_API_URL || "https://agents.grovio.ai";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;

    if (!sessionId) {
      return NextResponse.json(
        { success: false, error: "Session ID is required" },
        { status: 400 }
      );
    }

    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const token = encoder.encodeToken(userId, 3600);

    const { searchParams } = new URL(request.url);
    const limit = searchParams.get("limit");
    const offset = searchParams.get("offset");

    const remoteUrl = new URL(`${AGENT_API_URL}/conversation/${sessionId}`);
    if (limit) remoteUrl.searchParams.set("limit", limit);
    if (offset) remoteUrl.searchParams.set("offset", offset);

    const remoteResponse = await fetch(remoteUrl.toString(), {
      method: "GET",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store",
    });

    if (!remoteResponse.ok) {
      const errorText = await remoteResponse.text();
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch conversation",
          details: errorText,
        },
        { status: remoteResponse.status }
      );
    }

    const data = await remoteResponse.json();

    return NextResponse.json({ success: true, ...data });
  } catch (error) {
    console.error("Error fetching conversation:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Conversation retrieval failed",
        details: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}
