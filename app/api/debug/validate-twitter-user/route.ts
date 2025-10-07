import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

interface TwitterUserValidationResponse {
  exists: boolean;
  userData?: any;
  error?: string;
  suggestions?: string[];
  tested_username: string;
  api_urls_tested: string[];
  api_responses: any[];
}

export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const searchParams = request.nextUrl.searchParams;
    const username = searchParams.get("username");

    if (!username) {
      return NextResponse.json(
        { error: "username parameter is required" },
        { status: 400 }
      );
    }

    const cleanUsername = username.startsWith("@")
      ? username.slice(1)
      : username;

    // Validate username format
    if (!/^[A-Za-z0-9_]{1,15}$/.test(cleanUsername)) {
      return NextResponse.json({
        exists: false,
        error: "Invalid username format",
        suggestions: [
          "Username must be 1-15 characters",
          "Only letters, numbers, and underscores allowed",
          "Remove any special characters except underscore",
        ],
        tested_username: cleanUsername,
        api_urls_tested: [],
        api_responses: [],
      });
    }

    // Bot API URLs to test
    const botApiUrls = [
      process.env.NEXT_PUBLIC_TWITTER_BOT_URL ||
        "https://bots.grovio.ai/twitter_bot",
      process.env.TWITTER_BOT_FALLBACK_URL,
      "https://bots.grovio.ai/twitter_bot",
    ].filter(Boolean);

    const apiResponses: any[] = [];
    let userData: any = null;
    let exists = false;

    // Test each bot API
    for (const baseUrl of botApiUrls) {
      const apiResponse: any = {
        url: baseUrl,
        endpoint: `${baseUrl}/users/${cleanUsername}`,
        method: "GET",
      };

      try {
        console.log(
          `Testing user validation: ${baseUrl}/users/${cleanUsername}`
        );

        const response = await fetch(`${baseUrl}/users/${cleanUsername}`, {
          method: "GET",
          headers: {
            "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
          },
        });

        apiResponse.status = response.status;
        apiResponse.ok = response.ok;

        if (response.ok) {
          const responseData = await response.json();
          apiResponse.data = responseData;

          if (responseData.success && responseData.data) {
            exists = true;
            userData = responseData.data;
            console.log(`✅ User found via ${baseUrl}:`, responseData.data);
          }
        } else {
          const errorText = await response.text();
          apiResponse.error = errorText;
          console.log(`❌ User not found via ${baseUrl}:`, errorText);
        }
      } catch (error: any) {
        apiResponse.error = error.message;
        apiResponse.network_error = true;
        console.log(`🔌 Network error for ${baseUrl}:`, error.message);
      }

      apiResponses.push(apiResponse);
    }

    // Also test user registration (POST) if GET failed
    if (!exists) {
      console.log("User not found via GET, testing POST registration...");

      for (const baseUrl of botApiUrls) {
        const postResponse: any = {
          url: baseUrl,
          endpoint: `${baseUrl}/users`,
          method: "POST",
        };

        try {
          const response = await fetch(`${baseUrl}/users`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
            },
            body: JSON.stringify({
              username: cleanUsername,
              tweet_refresh_rate_in_minutes: 30,
              user_data_refresh_rate_in_minutes: 10080,
            }),
          });

          postResponse.status = response.status;
          postResponse.ok = response.ok;

          if (response.ok) {
            const responseData = await response.json();
            postResponse.data = responseData;

            if (responseData.success && responseData.data) {
              exists = true;
              userData = responseData.data;
              console.log(
                `✅ User registered successfully via ${baseUrl}:`,
                responseData.data
              );
              break; // Stop after first successful registration
            }
          } else {
            const errorText = await response.text();
            postResponse.error = errorText;
            console.log(`❌ Registration failed via ${baseUrl}:`, errorText);
          }
        } catch (error: any) {
          postResponse.error = error.message;
          postResponse.network_error = true;
          console.log(
            `🔌 Registration network error for ${baseUrl}:`,
            error.message
          );
        }

        apiResponses.push(postResponse);

        // If registration was successful, break the loop
        if (exists) break;
      }
    }

    const result: TwitterUserValidationResponse = {
      exists,
      tested_username: cleanUsername,
      api_urls_tested: botApiUrls,
      api_responses: apiResponses,
    };

    if (exists && userData) {
      result.userData = userData;
    } else {
      result.error = "User not found on Twitter or bot API unavailable";
      result.suggestions = [
        "Check if the username is spelled correctly",
        "Verify the account exists and is public",
        "The user might have changed their username recently",
        "Try a different username that you know exists (e.g., 'twitter', 'elonmusk')",
        "Check if the bot API is accessible",
      ];
    }

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("Twitter user validation error:", error);
    return NextResponse.json(
      {
        error: "Validation failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
