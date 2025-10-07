import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";
import Organization from "@/app/database/models/Organization";
import { TwitterAuthDataService } from "@/lib/services/TwitterAuthDataService";

interface TwitterMonitoringRequest {
  username: string;
  tweet_refresh_rate_in_minutes?: number;
  user_data_refresh_rate_in_minutes?: number;
  force_add?: boolean;
}

interface TwitterBotApiResponse {
  success: boolean;
  message: string;
  data?: {
    username: string;
    author_id: string;
    name?: string;
    description?: string;
    location?: string;
    followers_count?: number;
    following_count?: number;
    verified?: boolean;
    verified_type?: string | null;
    verified_followers_count?: number | null;
    status_count?: number;
    like_count?: number | null;
    fetch_frequency_in_minutes?: number;
    tweet_refresh_rate_in_minutes?: number;
    user_data_refresh_rate_in_minutes?: number;
  };
  error?: string;
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body: TwitterMonitoringRequest = await request.json();
    const {
      username,
      tweet_refresh_rate_in_minutes = 30,
      user_data_refresh_rate_in_minutes = 10080,
      force_add = false,
    } = body;

    if (!username || typeof username !== "string") {
      return NextResponse.json(
        { error: "username is required and must be a string" },
        { status: 400 }
      );
    }

    // Clean username (remove @ if present)
    const cleanUsername = username.startsWith("@")
      ? username.slice(1)
      : username;

    // Validate username format
    if (!/^[A-Za-z0-9_]{1,15}$/.test(cleanUsername)) {
      return NextResponse.json(
        {
          error:
            "Invalid username format. Username must be 1-15 characters and contain only letters, numbers, and underscores",
        },
        { status: 400 }
      );
    }

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Check if user is already being monitored
    const existingAuthData = await TwitterAuthData.findOne({
      orgId,
      organizationGId: organization.g_id,
      username: { $regex: new RegExp(`^${cleanUsername}$`, "i") },
      isActive: true,
    });

    if (existingAuthData && !force_add) {
      return NextResponse.json({
        success: true,
        message: `User @${cleanUsername} is already being monitored`,
        data: {
          username: existingAuthData.username,
          author_id: existingAuthData.authorId,
          monitoring_since: existingAuthData.created_at,
          tweet_refresh_rate_in_minutes:
            existingAuthData.botApiResponse?.data
              ?.tweet_refresh_rate_in_minutes || tweet_refresh_rate_in_minutes,
        },
      });
    }

    // Multiple bot API URLs to try (fallback strategy)
    const botApiUrls = [
      process.env.NEXT_PUBLIC_TWITTER_BOT_URL ||
        "https://bots.grovio.ai/twitter_bot",
      process.env.TWITTER_BOT_FALLBACK_URL,
      "https://bots.grovio.ai/twitter_bot", // Deployed URL as fallback
    ].filter(Boolean);

    let botResponse: Response | null = null;
    let botData: TwitterBotApiResponse | null = null;
    let lastError: string = "";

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
            username: cleanUsername,
            tweet_refresh_rate_in_minutes,
            user_data_refresh_rate_in_minutes,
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

    // If all bot APIs failed, try to get user data directly from Twitter API
    if (!botData?.success) {
      console.log(
        "All bot APIs failed, attempting direct Twitter API lookup..."
      );

      // Try to get user data from stored OAuth tokens
      const existingTokenData =
        await TwitterAuthDataService.getTwitterAuthDataWithTokens(
          userId,
          orgId
        );

      if (existingTokenData?.accessToken) {
        try {
          const directTwitterResponse = await fetch(
            `https://api.twitter.com/2/users/by/username/${cleanUsername}?user.fields=public_metrics,description,location,verified,verified_type`,
            {
              headers: {
                Authorization: `Bearer ${existingTokenData.accessToken}`,
              },
            }
          );

          if (directTwitterResponse.ok) {
            const twitterUserData = await directTwitterResponse.json();

            if (twitterUserData.data) {
              // Create a mock bot response for storage
              botData = {
                success: true,
                message: "User found via direct Twitter API lookup",
                data: {
                  username: twitterUserData.data.username,
                  author_id: twitterUserData.data.id,
                  name: twitterUserData.data.name,
                  description: twitterUserData.data.description,
                  location: twitterUserData.data.location,
                  followers_count:
                    twitterUserData.data.public_metrics?.followers_count || 0,
                  following_count:
                    twitterUserData.data.public_metrics?.following_count || 0,
                  verified: twitterUserData.data.verified || false,
                  verified_type: twitterUserData.data.verified_type,
                  status_count:
                    twitterUserData.data.public_metrics?.tweet_count || 0,
                  tweet_refresh_rate_in_minutes,
                  user_data_refresh_rate_in_minutes,
                },
              };
              console.log(
                "Successfully retrieved user data from Twitter API directly"
              );
            }
          } else {
            const twitterError = await directTwitterResponse.text();
            console.log(`Direct Twitter API error: ${twitterError}`);
          }
        } catch (twitterError: any) {
          console.log(
            `Direct Twitter API lookup failed: ${twitterError.message}`
          );
        }
      }
    }

    // If we still don't have valid data, return appropriate error
    if (!botData?.success || !botData?.data?.author_id) {
      return NextResponse.json(
        {
          error: "Failed to find or add Twitter user",
          details: lastError,
          suggestions: [
            "Verify the username is correct and the account exists",
            "Check if the account is public",
            "Ensure the username is spelled correctly (no extra characters)",
            "Try again in a few minutes in case of temporary API issues",
          ],
          debug_info: {
            cleaned_username: cleanUsername,
            attempted_apis: botApiUrls.length,
            last_error: lastError,
          },
        },
        { status: 404 }
      );
    }

    // Store the monitoring data
    const monitoringData = {
      userId,
      orgId,
      organizationGId: organization.g_id,
      // Twitter user data
      twitterUserId: botData.data.author_id,
      username: botData.data.username,
      name: botData.data.name || cleanUsername,
      // Twitter user metrics
      followersCount: botData.data.followers_count || 0,
      followingCount: botData.data.following_count || 0,
      tweetCount: botData.data.status_count || 0,
      // Bot API data
      botApiResponse: botData,
      authorId: botData.data.author_id,
      // Monitoring settings
      isActive: true,
      lastTokenRefresh: new Date(),
      // Create mock token data for monitoring
      accessToken: "monitoring_token_placeholder",
      tokenType: "monitoring",
    };

    if (existingAuthData) {
      // Update existing record
      await TwitterAuthData.findByIdAndUpdate(
        existingAuthData._id,
        monitoringData,
        { new: true }
      );
      console.log(
        "Updated existing Twitter monitoring data for user:",
        cleanUsername
      );
    } else {
      // Create new record
      const newMonitoringData = new TwitterAuthData(monitoringData);
      await newMonitoringData.save();
      console.log(
        "Created new Twitter monitoring data for user:",
        cleanUsername
      );
    }

    return NextResponse.json({
      success: true,
      message: `User @${cleanUsername} added to monitoring successfully`,
      data: {
        username: botData.data.username,
        author_id: botData.data.author_id,
        name: botData.data.name,
        followers_count: botData.data.followers_count || 0,
        following_count: botData.data.following_count || 0,
        tweet_count: botData.data.status_count || 0,
        verified: botData.data.verified || false,
        tweet_refresh_rate_in_minutes:
          botData.data.tweet_refresh_rate_in_minutes ||
          tweet_refresh_rate_in_minutes,
        user_data_refresh_rate_in_minutes:
          botData.data.user_data_refresh_rate_in_minutes ||
          user_data_refresh_rate_in_minutes,
        monitoring_started: new Date(),
      },
    });
  } catch (error: any) {
    console.error("Error adding Twitter user for monitoring:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: error.message,
      },
      { status: 500 }
    );
  }
}

// GET endpoint to retrieve monitoring status
export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const searchParams = request.nextUrl.searchParams;
    const username = searchParams.get("username");

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    let query: any = {
      orgId,
      organizationGId: organization.g_id,
      isActive: true,
    };

    if (username) {
      const cleanUsername = username.startsWith("@")
        ? username.slice(1)
        : username;
      query.username = { $regex: new RegExp(`^${cleanUsername}$`, "i") };
    }

    const monitoredUsers = await TwitterAuthData.find(query)
      .select({
        username: 1,
        name: 1,
        twitterUserId: 1,
        authorId: 1,
        followersCount: 1,
        followingCount: 1,
        tweetCount: 1,
        isActive: 1,
        created_at: 1,
        updated_at: 1,
        "botApiResponse.data.tweet_refresh_rate_in_minutes": 1,
        "botApiResponse.data.user_data_refresh_rate_in_minutes": 1,
      })
      .sort({ created_at: -1 });

    return NextResponse.json({
      success: true,
      data: monitoredUsers,
      count: monitoredUsers.length,
    });
  } catch (error: any) {
    console.error("Error retrieving Twitter monitoring data:", error);
    return NextResponse.json(
      {
        error: "Internal Server Error",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
