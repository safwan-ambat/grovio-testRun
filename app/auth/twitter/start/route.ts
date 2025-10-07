import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const returnTo = searchParams.get("returnTo") || "/onboarding";

    // Generate state parameter to prevent CSRF attacks
    const state = Buffer.from(
      JSON.stringify({
        userId,
        orgId,
        returnTo,
        timestamp: Date.now(),
      })
    ).toString("base64");

    // Build Twitter OAuth authorization URL
    const twitterAuthUrl = new URL("https://twitter.com/i/oauth2/authorize");
    twitterAuthUrl.searchParams.set("response_type", "code");
    twitterAuthUrl.searchParams.set(
      "client_id",
      process.env.TWITTER_CLIENT_ID!
    );
    twitterAuthUrl.searchParams.set(
      "redirect_uri",
      process.env.TWITTER_CALLBACK_URL!
    );
    twitterAuthUrl.searchParams.set(
      "scope",
      process.env.TWITTER_SCOPES || "tweet.read users.read offline.access"
    );
    twitterAuthUrl.searchParams.set("state", state);
    twitterAuthUrl.searchParams.set("code_challenge", "challenge"); // PKCE placeholder
    twitterAuthUrl.searchParams.set("code_challenge_method", "plain");

    // Store state in session/cookie for verification in callback
    const response = NextResponse.redirect(twitterAuthUrl.toString());
    response.cookies.set("twitter_oauth_state", state, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 600, // 10 minutes
    });

    return response;
  } catch (error) {
    console.error("Twitter OAuth start error:", error);
    return NextResponse.redirect(
      new URL("/onboarding?error=oauth_start_failed", request.url)
    );
  }
}
