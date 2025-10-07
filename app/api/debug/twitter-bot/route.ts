import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

export async function GET(request: NextRequest) {
  const { userId } = await auth();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const testUsername =
    request.nextUrl.searchParams.get("username") || "twitter";
  const botUrl = process.env.NEXT_PUBLIC_TWITTER_BOT_URL;

  if (!botUrl) {
    return NextResponse.json({
      error: "Bot API URL not configured",
      env_check: {
        NEXT_PUBLIC_TWITTER_BOT_URL: false,
        TWITTER_BOT_API_KEY: !!process.env.TWITTER_BOT_API_KEY,
      },
    });
  }

  try {
    const response = await fetch(`${botUrl}/users/${testUsername}`, {
      headers: { "X-API-Key": process.env.TWITTER_BOT_API_KEY || "" },
    });

    return NextResponse.json({
      success: true,
      url: botUrl,
      testUsername,
      status: response.status,
      ok: response.ok,
      data: response.ok ? await response.json() : await response.text(),
    });
  } catch (error: any) {
    return NextResponse.json({
      error: error.message,
      url: botUrl,
      testUsername,
    });
  }
}
