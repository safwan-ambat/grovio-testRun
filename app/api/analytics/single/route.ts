import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import TokenEncoder from "../../moderation/token";
import AnalyticsCacheService from "@/lib/services/AnalyticsCacheService";
import {
  Platform,
  DateRange,
  getOptimalTTL,
  AnalyticsEndpoint,
} from "@/lib/services/CacheKeyConfig";

// Use the standardized TokenEncoder from moderation/token

// Helper function to determine platform from server_id or context
function determinePlatform(serverId?: string): Platform {
  // Default to Discord for now, but this could be enhanced based on server_id patterns
  return Platform.DISCORD;
}

// Helper function to determine date range from timeframe parameters
function determineDateRange(
  timeframe_from?: string,
  timeframe_to?: string
): DateRange {
  if (!timeframe_from || !timeframe_to) {
    return DateRange.DEFAULT;
  }

  const from = new Date(timeframe_from);
  const to = new Date(timeframe_to);
  const diffDays = Math.ceil(
    (to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (diffDays <= 7) return DateRange.LAST_7_DAYS;
  if (diffDays <= 30) return DateRange.LAST_30_DAYS;
  if (diffDays <= 90) return DateRange.LAST_90_DAYS;
  if (diffDays <= 180) return DateRange.LAST_6_MONTHS;
  if (diffDays <= 365) return DateRange.LAST_YEAR;

  return DateRange.CUSTOM;
}

// Helper function to map endpoint path to AnalyticsEndpoint enum
function getEndpointType(endpointPath: string): AnalyticsEndpoint | undefined {
  const endpointMap: { [key: string]: AnalyticsEndpoint } = {
    "/dashboard/analytics/foundation": AnalyticsEndpoint.FOUNDATION,
    "/dashboard/analytics/voice": AnalyticsEndpoint.VOICE,
    "/dashboard/analytics/community": AnalyticsEndpoint.COMMUNITY,
    "/dashboard/analytics/activation": AnalyticsEndpoint.ACTIVATION,
    "/dashboard/analytics/content": AnalyticsEndpoint.CONTENT,
    "/dashboard/analytics/response": AnalyticsEndpoint.RESPONSE,
    "/dashboard/analytics/sentiment": AnalyticsEndpoint.SENTIMENT,
    "/dashboard/analytics/sentiment/advanced":
      AnalyticsEndpoint.SENTIMENT_ADVANCED,
    "/dashboard/analytics/llm": AnalyticsEndpoint.LLM,
    "/dashboard/analytics/moderation": AnalyticsEndpoint.MODERATION,
  };

  return endpointMap[endpointPath];
}

export async function POST(request: NextRequest) {
  try {
    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Find organization by external org ID to get their g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });

    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    // Generate a new token for this request
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity
    const token = encoder.encodeToken(userId, validitySeconds);

    const body = await request.json();
    const { endpoint, server_id, timeframe_from, timeframe_to } = body;

    if (!endpoint) {
      return NextResponse.json(
        { error: "Endpoint path is required" },
        { status: 400 }
      );
    }

    // Determine platform, date range, and endpoint type for caching
    const platform = determinePlatform(server_id);
    const dateRange = determineDateRange(timeframe_from, timeframe_to);
    const endpointType = getEndpointType(endpoint);

    console.log("Single Analytics API - Received request:", {
      endpoint,
      server_id,
      orgId: organization.g_id,
    });

    // Get server_id from request or organization's Discord server
    let serverId = server_id;
    if (!serverId) {
      const Social = (await import("@/app/database/models/Social")).default;
      const social = await Social.findOne({ orgId: organization.g_id });

      if (social && social.social_id && social.social_id.length > 0) {
        const discordServer = social.social_id.find(
          (item: any) => item.platform_id && item.platform_id.startsWith("D")
        );
        if (discordServer && discordServer.server_id) {
          serverId = discordServer.server_id;
          console.log(
            "Single Analytics API - Using organization's Discord server:",
            serverId
          );
        }
      }
    }

    // Prepare request body - only include timeframe if explicitly provided
    const requestBody: any = {
      server_id: serverId,
    };

    // Only add timeframe parameters if they were explicitly provided
    // This allows the backend to use its default working timeframe
    if (timeframe_from) {
      requestBody.timeframe_from = timeframe_from;
    }
    if (timeframe_to) {
      requestBody.timeframe_to = timeframe_to;
    }

    // Create cache key options
    const cacheOptions = {
      platform: platform,
      dateRange: dateRange,
      orgId: organization.g_id,
      serverId: serverId,
      ttl: endpointType
        ? getOptimalTTL(platform, dateRange, endpointType)
        : getOptimalTTL(platform, dateRange),
    };

    // Check cache first
    console.log("Single Analytics API - Checking cache:", cacheOptions);
    const cachedData = await AnalyticsCacheService.get({
      ...cacheOptions,
      // Add endpoint to cache key to make it specific to this endpoint
      platform: `${platform}-${endpoint.replace(/[^a-zA-Z0-9]/g, "-")}`,
    });

    if (cachedData) {
      console.log("Single Analytics API - Cache hit! Returning cached data");
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cache_timestamp: cachedData.timestamp,
      });
    }

    console.log("Single Analytics API - Cache miss, making API call");
    const baseUrl = "https://agents.grovio.ai";
    const fullUrl = `${baseUrl}${endpoint}`;

    console.log("Single Analytics API - Calling:", {
      url: fullUrl,
      body: requestBody,
    });

    const startTime = Date.now();

    // Call the specific analytics endpoint
    const response = await fetch(fullUrl, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
      body: JSON.stringify(requestBody),
    });

    const endTime = Date.now();
    const calculationTime = (endTime - startTime) / 1000;

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${endpoint} error:`, errorText);

      let errorDetail = errorText;
      try {
        const errorJson = JSON.parse(errorText);
        if (errorJson.detail) {
          if (Array.isArray(errorJson.detail)) {
            errorDetail = errorJson.detail
              .map((e: any) => `${e.loc?.join(".")} - ${e.msg}`)
              .join(", ");
          } else {
            errorDetail = errorJson.detail;
          }
        }
      } catch (e) {
        // If not JSON, use the raw error text
      }

      return NextResponse.json(
        {
          success: false,
          error: `${endpoint} error (${response.status}): ${errorDetail}`,
          endpoint,
          calculation_time: calculationTime,
        },
        { status: response.status }
      );
    }

    const data = await response.json();

    console.log(
      `Single Analytics API - ${endpoint} completed in ${calculationTime}s`
    );

    // Check if the API returned an error
    if (data.success === false || data.error) {
      console.error(`${endpoint} returned error:`, data.error);
      return NextResponse.json(
        {
          success: false,
          error: data.error || "The analytics service encountered an error",
          endpoint,
          calculation_time: calculationTime,
        },
        { status: 500 }
      );
    }

    // Prepare response data
    const responseData = {
      success: true,
      data: data.analytics_data,
      endpoint,
      server_id: serverId,
      total_metrics: data.total_metrics,
      calculation_time: calculationTime,
      analytics_type: data.analytics_type,
      timeframe: data.timeframe,
      version: data.version,
      timestamp: new Date().toISOString(),
    };

    // Cache the successful response
    try {
      await AnalyticsCacheService.set(responseData, {
        ...cacheOptions,
        // Use the same modified platform key for consistency
        platform: `${platform}-${endpoint.replace(/[^a-zA-Z0-9]/g, "-")}`,
      });
      console.log("Single Analytics API - Data cached successfully");
    } catch (cacheError) {
      console.error("Single Analytics API - Failed to cache data:", cacheError);
      // Don't fail the request if caching fails
    }

    // Return the analytics data
    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Single Analytics API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch analytics data",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
