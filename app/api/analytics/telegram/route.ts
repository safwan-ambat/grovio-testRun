import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import AnalyticsCacheService from "@/lib/services/AnalyticsCacheService";
import {
  Platform,
  DateRange,
  getOptimalTTL,
  mapTimeframeToDateRange,
} from "@/lib/services/CacheKeyConfig";

// Helper function to determine date range from timeframe parameters or default
function determineDateRange(
  timeframe_from?: string,
  timeframe_to?: string,
  dateRangeString?: string
): DateRange {
  // If we have a direct date range string (like "1d", "7d", etc.), use that
  if (dateRangeString) {
    return mapTimeframeToDateRange(dateRangeString);
  }

  // If no timeframe parameters, use default
  if (!timeframe_from || !timeframe_to) {
    return DateRange.DEFAULT;
  }

  // Calculate days difference to determine range
  const from = new Date(timeframe_from);
  const to = new Date(timeframe_to);
  const diffDays = Math.ceil(
    (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays <= 1) return DateRange.LAST_1_DAY;
  if (diffDays <= 7) return DateRange.LAST_7_DAYS;
  if (diffDays <= 30) return DateRange.LAST_30_DAYS;
  if (diffDays <= 90) return DateRange.LAST_90_DAYS;
  if (diffDays <= 180) return DateRange.LAST_6_MONTHS;
  if (diffDays <= 365) return DateRange.LAST_YEAR;

  return DateRange.CUSTOM;
}

// Helper function to get days parameter from date range
function getDaysFromDateRange(dateRange: string): string {
  switch (dateRange) {
    case "1d":
      return "1";
    case "7d":
      return "7";
    case "30d":
      return "30";
    case "90d":
      return "90";
    default:
      return "7";
  }
}

// Function to call Telegram analytics endpoints
async function callTelegramEndpoint(
  url: string,
  chatId: string,
  days: string
): Promise<{ url: string; data: any; error?: string; timing: number }> {
  const startTime = Date.now();
  const fullUrl = `${url}?chat_id=${chatId}&days=${days}`;

  try {
    console.log(`Telegram Analytics - Calling ${url}`);

    const response = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${url} error:`, errorText);

      return {
        url,
        data: null,
        error: `HTTP ${response.status}: ${errorText}`,
        timing,
      };
    }

    let data;
    const contentType = response.headers.get("content-type");
    if (contentType && contentType.includes("application/json")) {
      data = await response.json();
    } else {
      const text = await response.text();
      console.error(
        `${url} returned non-JSON response:`,
        text.substring(0, 200)
      );
      return {
        url,
        data: null,
        error: `Non-JSON response from ${url}`,
        timing,
      };
    }
    console.log(`Telegram Analytics - ${url} completed in ${timing}s`);

    return {
      url,
      data,
      timing,
    };
  } catch (error) {
    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    console.error(`${url} fetch error:`, error);
    return {
      url,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
      timing,
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      chat_id,
      server_id,
      timeframe_from,
      timeframe_to,
      date_range,
      force_refresh,
    } = body;

    // Use chat_id or server_id as the identifier for Telegram
    const telegramChatId = chat_id || server_id;

    if (!telegramChatId) {
      return NextResponse.json(
        { error: "chat_id or server_id is required for Telegram analytics" },
        { status: 400 }
      );
    }

    // Determine date range for caching
    const dateRangeEnum = determineDateRange(
      timeframe_from,
      timeframe_to,
      date_range
    );
    const daysParam = date_range ? getDaysFromDateRange(date_range) : "7";

    // Create cache key options
    const cacheOptions = {
      platform: Platform.TELEGRAM,
      dateRange: dateRangeEnum,
      orgId: organization.g_id,
      serverId: telegramChatId,
      ttl: getOptimalTTL(Platform.TELEGRAM, dateRangeEnum),
    };

    // Check cache first
    console.log("Telegram Analytics - Checking cache:", cacheOptions);
    const forceRefresh = force_refresh === true;
    if (forceRefresh) {
      console.log("Force refresh requested - deleting existing cache");
      await AnalyticsCacheService.delete(cacheOptions);
    }
    const cachedData = await AnalyticsCacheService.get(cacheOptions);

    if (cachedData && !forceRefresh) {
      console.log("Telegram Analytics - Cache hit! Returning cached data");
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cache_timestamp: cachedData.timestamp,
        chat_id: telegramChatId,
      });
    }

    console.log("Telegram Analytics - Cache miss, making API calls");

    const startTime = Date.now();

    // Define Telegram endpoints
    const telegramEndpoints = [
      "https://dashboard.grovio.ai/telegram_dashboard/analytics/direct",
      "https://dashboard.grovio.ai/telegram_dashboard/analytics/ai",
      "https://dashboard.grovio.ai/telegram_dashboard/analytics/community-health",
      "https://dashboard.grovio.ai/telegram_dashboard/chats",
      "https://dashboard.grovio.ai/telegram_dashboard/health",
    ];

    // const telegramEndpoints = [
    //   "http://localhost:3600/analytics/direct",
    //   "http://localhost:3600/analytics/ai",
    //   "http://localhost:3600/analytics/community-health",
    //   "http://localhost:3600/analytics/chats",
    //   "http://localhost:3600/analytics/health",
    // ];

    // Call all endpoints in parallel
    const promises = telegramEndpoints.map((url) =>
      callTelegramEndpoint(url, telegramChatId, daysParam)
    );

    // Wait for all promises to complete
    const results = await Promise.allSettled(promises);

    const endTime = Date.now();
    const totalTime = (endTime - startTime) / 1000;

    // Process results
    const combinedData: any = {
      direct: null,
      ai: null,
      communityHealth: null,
      chats: null,
      health: null,
    };
    const errors: Array<{ endpoint: string; error: string }> = [];
    let successfulCalls = 0;

    results.forEach((result, index) => {
      const endpoint = telegramEndpoints[index];

      if (result.status === "fulfilled") {
        const { url, data, error, timing } = result.value;

        if (error) {
          errors.push({ endpoint, error });
          console.log(
            `❌ Telegram API Call Failed: ${url} - ${error} (${timing}s)`
          );
        } else {
          successfulCalls++;
          console.log(
            `✅ Telegram API Call Success: ${url} completed in ${timing}s`
          );

          // Map endpoints to data structure
          if (url.includes("/direct")) {
            combinedData.direct = data;
          } else if (url.includes("/ai")) {
            combinedData.ai = data;
          } else if (url.includes("/community-health")) {
            combinedData.communityHealth = data;
          } else if (url.includes("/chats")) {
            combinedData.chats = data;
          } else if (url.includes("/health")) {
            combinedData.health = data;
          }
        }
      } else {
        const endpoint = telegramEndpoints[index];
        errors.push({
          endpoint,
          error: result.reason?.message || "Promise rejected",
        });
        console.log(
          `💥 Telegram API Call Promise Rejected: ${endpoint} - ${
            result.reason?.message || "Promise rejected"
          }`
        );
      }
    });

    console.log(
      `Telegram Analytics - Completed: ${successfulCalls}/${telegramEndpoints.length} successful, ${totalTime}s total`
    );

    const responseData = {
      success: true,
      data: combinedData,
      chat_id: telegramChatId,
      successful_calls: successfulCalls,
      total_calls: telegramEndpoints.length,
      calculation_time: totalTime,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString(),
      date_range: date_range || "7d",
    };

    // Debug log the actual data being returned
    console.log("📊 Telegram Analytics Response Data:", {
      chat_id: telegramChatId,
      date_range: date_range || "7d",
      successful_calls: successfulCalls,
      has_direct_data: !!combinedData.direct,
      has_ai_data: !!combinedData.ai,
      has_community_data: !!combinedData.communityHealth,
      direct_sample: combinedData.direct
        ? Object.keys(combinedData.direct).slice(0, 3)
        : [],
      ai_sample: combinedData.ai
        ? Object.keys(combinedData.ai).slice(0, 3)
        : [],
    });

    // Cache the successful response
    if (successfulCalls > 0) {
      try {
        await AnalyticsCacheService.set(responseData, cacheOptions);
        console.log("Telegram Analytics - Data cached successfully");
      } catch (cacheError) {
        console.error("Telegram Analytics - Failed to cache data:", cacheError);
        // Don't fail the request if caching fails
      }
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Telegram Analytics API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch Telegram analytics data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
