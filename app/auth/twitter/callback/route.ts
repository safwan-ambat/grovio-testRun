import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import Social from "@/app/database/models/Social";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";

interface TwitterUserData {
  id: string;
  username: string;
  name: string;
  public_metrics?: {
    followers_count: number;
    following_count: number;
    tweet_count: number;
  };
}

export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.redirect(new URL("/sign-in", request.url));
    }

    const searchParams = request.nextUrl.searchParams;
    const code = searchParams.get("code");
    const state = searchParams.get("state");
    const error = searchParams.get("error");

    // Handle OAuth errors
    if (error) {
      console.error("Twitter OAuth error:", error);
      return NextResponse.redirect(
        new URL("/onboarding?error=twitter_auth_failed", request.url)
      );
    }

    if (!code || !state) {
      return NextResponse.redirect(
        new URL("/onboarding?error=missing_params", request.url)
      );
    }

    // Verify state parameter
    const storedState = request.cookies.get("twitter_oauth_state")?.value;
    if (!storedState || storedState !== state) {
      return NextResponse.redirect(
        new URL("/onboarding?error=invalid_state", request.url)
      );
    }

    let stateData;
    try {
      stateData = JSON.parse(Buffer.from(state, "base64").toString());
    } catch (e) {
      return NextResponse.redirect(
        new URL("/onboarding?error=invalid_state_format", request.url)
      );
    }

    // Exchange authorization code for access token
    const tokenResponse = await fetch(
      "https://api.twitter.com/2/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
          Authorization: `Basic ${Buffer.from(
            `${process.env.TWITTER_CLIENT_ID}:${process.env.TWITTER_CLIENT_SECRET}`
          ).toString("base64")}`,
        },
        body: new URLSearchParams({
          grant_type: "authorization_code",
          code,
          redirect_uri: process.env.TWITTER_CALLBACK_URL!,
          code_verifier: "challenge", // PKCE placeholder
        }),
      }
    );

    if (!tokenResponse.ok) {
      const errorText = await tokenResponse.text();
      console.error("Token exchange failed:", errorText);
      return NextResponse.redirect(
        new URL("/onboarding?error=token_exchange_failed", request.url)
      );
    }

    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    // Store raw token response for complete data preservation
    const rawTokenResponse = tokenData;

    // Fetch user data from Twitter API
    const userResponse = await fetch(
      "https://api.twitter.com/2/users/me?user.fields=public_metrics",
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    if (!userResponse.ok) {
      const errorText = await userResponse.text();
      console.error("User data fetch failed:", errorText);
      return NextResponse.redirect(
        new URL("/onboarding?error=user_data_failed", request.url)
      );
    }

    const userData: { data: TwitterUserData } = await userResponse.json();
    const twitterUser = userData.data;

    // Store raw user response for complete data preservation
    const rawUserResponse = userData;

    await dbConnect();

    // Get organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.redirect(
        new URL("/onboarding?error=organization_not_found", request.url)
      );
    }

    // Call Twitter bot API to register the user
    let botResponse: Response | null = null;
    let botData: any = null;
    let lastError: string = "";

    // Multiple bot API URLs to try (fallback strategy)
    const botApiUrls = [
      process.env.NEXT_PUBLIC_TWITTER_BOT_URL ||
        "https://bots.grovio.ai/twitter_bot",
      process.env.TWITTER_BOT_FALLBACK_URL,
      "https://bots.grovio.ai/twitter_bot", // Deployed URL as fallback
    ].filter(Boolean);

    // Try each bot API URL
    for (const baseUrl of botApiUrls) {
      try {
        console.log(`Trying Twitter bot API: ${baseUrl}/users`);

        botResponse = await fetch(`${baseUrl}/users`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
          },
          body: JSON.stringify({
            username: twitterUser.username,
            tweet_refresh_rate_in_minutes: 1,
            user_data_refresh_rate_in_minutes: 30,
          }),
        });

        if (botResponse.ok) {
          botData = await botResponse.json();
          if (botData?.success && botData?.data?.author_id) {
            console.log(`Successfully registered user with API: ${baseUrl}`);
            break;
          } else {
            lastError =
              botData?.message ||
              botData?.error ||
              "Unknown error from bot API";
            console.log(`Bot API returned unsuccessful response: ${lastError}`);
          }
        } else {
          const errorText = await botResponse.text();
          lastError = errorText;
          console.log(
            `Bot API HTTP error (${botResponse.status}): ${errorText}`
          );
        }
      } catch (fetchError: any) {
        lastError = fetchError.message || "Network error";
        console.log(`Failed to connect to bot API ${baseUrl}: ${lastError}`);
        continue;
      }
    }

    // If all bot APIs failed, create a mock response for OAuth flow continuity
    if (!botData?.success || !botData?.data?.author_id) {
      console.log(
        "All bot APIs failed, creating fallback response for OAuth flow..."
      );

      // Create a fallback response using Twitter user data
      botData = {
        success: true,
        message: "User registered via OAuth flow (bot API unavailable)",
        data: {
          username: twitterUser.username,
          author_id: twitterUser.id, // Use Twitter user ID as fallback
          name: twitterUser.name,
          followers_count: twitterUser.public_metrics?.followers_count || 0,
          following_count: twitterUser.public_metrics?.following_count || 0,
          status_count: twitterUser.public_metrics?.tweet_count || 0,
          tweet_refresh_rate_in_minutes: 1,
          user_data_refresh_rate_in_minutes: 30,
          fallback_mode: true,
          original_error: lastError,
        },
      };

      console.log("Created fallback bot response for OAuth continuation");
    }

    // Store all Twitter OAuth data in the database
    try {
      console.log("Attempting to save Twitter auth data...");
      console.log("User ID:", userId);
      console.log("Org ID:", orgId);
      console.log("Organization G_ID:", organization.g_id);
      console.log("Twitter User ID:", twitterUser.id);
      console.log("Username:", twitterUser.username);

      // Check if Twitter auth data already exists for this user and organization
      const existingAuthData = await TwitterAuthData.findOne({
        userId,
        orgId,
        twitterUserId: twitterUser.id,
      });

      const twitterAuthDataPayload = {
        userId,
        orgId,
        organizationGId: organization.g_id,
        // OAuth token data
        accessToken: tokenData.access_token,
        tokenType: tokenData.token_type || "bearer",
        refreshToken: tokenData.refresh_token,
        expiresIn: tokenData.expires_in,
        scope: tokenData.scope,
        // Twitter user data
        twitterUserId: twitterUser.id,
        username: twitterUser.username,
        name: twitterUser.name,
        // Twitter user metrics
        followersCount: twitterUser.public_metrics?.followers_count || 0,
        followingCount: twitterUser.public_metrics?.following_count || 0,
        tweetCount: twitterUser.public_metrics?.tweet_count || 0,
        // Bot API data
        botApiResponse: botData,
        authorId: botData.data.author_id,
        // OAuth flow metadata
        authorizationCode: code,
        state: state,
        stateData: stateData,
        // Connection status
        isActive: true,
        lastTokenRefresh: new Date(),
        // Raw data for debugging and future reference
        rawTokenResponse: rawTokenResponse,
        rawUserResponse: rawUserResponse,
      };

      console.log("Twitter auth data payload prepared:", {
        userId: twitterAuthDataPayload.userId,
        orgId: twitterAuthDataPayload.orgId,
        username: twitterAuthDataPayload.username,
        twitterUserId: twitterAuthDataPayload.twitterUserId,
      });

      let savedAuthData;
      if (existingAuthData) {
        // Update existing record
        savedAuthData = await TwitterAuthData.findByIdAndUpdate(
          existingAuthData._id,
          twitterAuthDataPayload,
          { new: true, upsert: true }
        );
        console.log("Updated existing Twitter auth data:", savedAuthData?._id);
      } else {
        // Create new record
        const newTwitterAuthData = new TwitterAuthData(twitterAuthDataPayload);
        savedAuthData = await newTwitterAuthData.save();
        console.log("Saved new Twitter auth data:", savedAuthData?._id);
      }

      // Verify the data was actually saved
      const verifyData = await TwitterAuthData.findById(savedAuthData._id);
      if (verifyData) {
        console.log("✅ Twitter auth data successfully verified in database");
      } else {
        console.error("❌ Failed to verify Twitter auth data in database");
      }
    } catch (authDataError) {
      console.error("❌ Error saving Twitter auth data:", authDataError);
      // Log the full error for debugging
      const error = authDataError as Error;
      console.error("Full error details:", {
        message: error?.message || "Unknown error",
        stack: error?.stack || "No stack trace",
        name: error?.name || "Unknown error type",
      });
      // Continue with the existing flow even if auth data saving fails
    }

    // Update social table
    console.log(
      "Updating Social collection for organization:",
      organization.g_id
    );
    let social = await Social.findOne({ orgId: organization.g_id });

    if (!social) {
      console.log(
        "Creating new Social record for organization:",
        organization.g_id
      );
      social = new Social({
        orgId: organization.g_id,
        social_id: [],
      });
    }

    console.log(
      "Current social_id array length:",
      social.social_id?.length || 0
    );
    console.log(
      "Looking for existing Twitter connection with author_id:",
      botData.data.author_id
    );

    // Check if Twitter connection already exists
    const existingTwitterIndex = social.social_id.findIndex(
      (entry: any) => entry.server_id === botData.data.author_id
    );

    console.log("Existing Twitter index found:", existingTwitterIndex);

    if (existingTwitterIndex >= 0) {
      // Update existing entry
      console.log(
        "Updating existing Twitter entry at index:",
        existingTwitterIndex
      );
      social.social_id[existingTwitterIndex].server_name = twitterUser.username;
      social.social_id[existingTwitterIndex].active = true;
      console.log(
        "Updated Twitter entry:",
        social.social_id[existingTwitterIndex]
      );
    } else {
      console.log("No existing Twitter entry found, creating new entry...");
      // Check for existing inactive Twitter entries
      const twitterIndices = social.social_id
        .map((entry: any, idx: number) => ({ entry, idx }))
        .filter(({ entry }: any) => entry.platform?.toLowerCase() === "twitter")
        .map(({ idx }: any) => idx);

      console.log("Found Twitter indices:", twitterIndices);

      if (twitterIndices.length > 0) {
        // Update first inactive entry or first Twitter entry
        const inactiveIndex = twitterIndices.find(
          (idx: number) => social.social_id[idx]?.active === false
        );
        const targetIndex =
          inactiveIndex !== undefined ? inactiveIndex : twitterIndices[0];

        console.log("Reusing existing Twitter entry at index:", targetIndex);
        social.social_id[targetIndex].server_id = botData.data.author_id;
        social.social_id[targetIndex].server_name = twitterUser.username;
        social.social_id[targetIndex].active = true;
        console.log(
          "Updated reused Twitter entry:",
          social.social_id[targetIndex]
        );
      } else {
        // Create new Twitter entry with X### sequence
        console.log("Creating brand new Twitter entry with X### sequence...");
        let nextNumber = 1;
        const xIds = social.social_id
          .filter(
            (obj: any) => obj.platform_id && /^X\d{3}$/.test(obj.platform_id)
          )
          .map((obj: any) => parseInt(String(obj.platform_id).slice(1), 10))
          .filter((n: number) => Number.isFinite(n));

        if (xIds.length > 0) {
          nextNumber = Math.max(...xIds) + 1;
        }

        const platformId = `X${String(nextNumber).padStart(3, "0")}`;
        console.log("Generated platform ID:", platformId);

        const newTwitterEntry = {
          platform_id: platformId,
          server_id: botData.data.author_id,
          server_name: twitterUser.username,
          platform: "twitter",
          active: true,
        };

        console.log("New Twitter entry to add:", newTwitterEntry);
        social.social_id.push(newTwitterEntry);
      }
    }

    console.log("Marking social_id as modified and saving...");
    social.markModified("social_id");
    const savedSocial = await social.save();

    console.log("✅ Social collection updated successfully");
    console.log(
      "Updated social_id array length:",
      savedSocial.social_id?.length || 0
    );
    console.log(
      "Twitter entries in social:",
      savedSocial.social_id.filter(
        (entry: any) =>
          entry.platform?.toLowerCase() === "twitter" ||
          entry.platform_id?.startsWith("X")
      )
    );

    // Clear OAuth state cookie and redirect to appropriate page
    const response = NextResponse.redirect(
      new URL(
        stateData.returnTo +
          "?connected=twitter&username=" +
          encodeURIComponent(twitterUser.username),
        request.url
      )
    );
    response.cookies.delete("twitter_oauth_state");

    return response;
  } catch (error) {
    console.error("Twitter OAuth callback error:", error);
    return NextResponse.redirect(
      new URL("/onboarding?error=callback_failed", request.url)
    );
  }
}
