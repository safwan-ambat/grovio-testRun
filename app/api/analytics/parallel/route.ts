import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import { ANALYTICS_ENDPOINTS } from "../types";
import TokenEncoder from "../../moderation/token";
import AnalyticsCacheService from "@/lib/services/AnalyticsCacheService";
import {
  Platform,
  DateRange,
  getOptimalTTL,
  CacheKeyPrefix,
  mapTimeframeToDateRange,
} from "@/lib/services/CacheKeyConfig";

// Use the standardized TokenEncoder from moderation/token

// Helper function to determine platform from server_id or context
function determinePlatform(serverId?: string, platform?: string): Platform {
  // If platform is explicitly provided, use it
  if (platform) {
    switch (platform.toLowerCase()) {
      case "discord":
        return Platform.DISCORD;
      case "telegram":
        return Platform.TELEGRAM;
      case "twitter":
        return Platform.TWITTER;
      default:
        return Platform.DISCORD;
    }
  }

  // Try to determine from server_id patterns
  if (serverId) {
    // Telegram chat IDs are typically negative numbers or start with -
    if (serverId.startsWith("-") || /^-?\d+$/.test(serverId)) {
      return Platform.TELEGRAM;
    }
    // Discord server IDs are typically long positive numbers
    if (/^\d{17,19}$/.test(serverId)) {
      return Platform.DISCORD;
    }
  }

  // Default to Discord for backward compatibility
  return Platform.DISCORD;
}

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

// Function to call individual analytics endpoint
async function callAnalyticsEndpoint(
  endpoint: string,
  token: string,
  requestBody: any
): Promise<{ endpoint: string; data: any; error?: string; timing: number }> {
  const baseUrl = "https://agents.grovio.ai";
  const fullUrl = `${baseUrl}${endpoint}`;
  const startTime = Date.now();

  try {
    console.log(`Parallel Analytics - Calling ${endpoint}`);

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
    const timing = (endTime - startTime) / 1000;

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${endpoint} error:`, errorText);

      return {
        endpoint,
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
        `${endpoint} returned non-JSON response:`,
        text.substring(0, 200)
      );
      return {
        endpoint,
        data: null,
        error: `Non-JSON response from ${endpoint}`,
        timing,
      };
    }
    console.log(`Parallel Analytics - ${endpoint} completed in ${timing}s`);
    console.log(`⏱️  API Call Timing: ${endpoint} took ${timing}s`);

    if (data.success === false || data.error) {
      return {
        endpoint,
        data: null,
        error: data.error || "API returned error",
        timing,
      };
    }

    return {
      endpoint,
      data: data.analytics_data,
      timing,
    };
  } catch (error) {
    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    console.error(`${endpoint} fetch error:`, error);
    console.log(
      `⏱️  API Call Timing (Error): ${endpoint} failed after ${timing}s`
    );
    return {
      endpoint,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
      timing,
    };
  }
}

export async function POST(request: NextRequest) {
  try {
    const internalSecret =
      process.env.INTERNAL_SCHEDULER_SECRET || "internal_scheduler_secret_2024";
    const providedSecret = request.headers.get("x-internal-secret");

    let userId: string | null | undefined;
    let orgId: string | null | undefined;

    if (providedSecret && providedSecret === internalSecret) {
      // Internal call: accept org_gid from body and bypass clerk auth
      const body = await request
        .clone()
        .json()
        .catch(() => ({}));
      orgId = body?.org_gid || null;
      userId = "internal-scheduler";
    } else {
      const authResult = await auth();
      userId = authResult.userId;
      orgId = authResult.orgId;
    }

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Find organization
    let organization;
    if (providedSecret && providedSecret === internalSecret && orgId) {
      // Internal: find by g_id
      organization = await Organization.findOne({ g_id: orgId });
    } else {
      // External: find by externalOrgId
      organization = await Organization.findOne({ externalOrgId: orgId });
    }

    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    // Use organization.g_id for cache and token
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600;
    const token = encoder.encodeToken(
      organization.g_id,
      validitySeconds,
      "g_id"
    );

    const body = await request.json();
    const {
      server_id,
      timeframe_from,
      timeframe_to,
      include_ai_metrics = false,
      date_range, // Add support for direct date range parameter
      platform: platformParam, // Add support for explicit platform parameter
    } = body;

    // Determine platform and date range for caching
    const platform = determinePlatform(server_id, platformParam);
    const dateRange = determineDateRange(
      timeframe_from,
      timeframe_to,
      date_range
    );

    // Create cache key options
    const cacheOptions = {
      platform: platform,
      dateRange: dateRange,
      orgId: organization.g_id,
      serverId: server_id,
      ttl: getOptimalTTL(platform, dateRange),
    };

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
            "Parallel Analytics - Using organization's Discord server:",
            serverId
          );
        }
      }
    }

    // Prepare request body with top-level timeframe fields (Grovio format)
    const requestBody: any = {
      server_id: serverId,
    };

    // Add timeframe as top-level keys: timeframe_from/timeframe_to (no nested object)
    if (timeframe_from && timeframe_to) {
      // Remove timezone info if present to match API expectations
      requestBody.timeframe_from = timeframe_from
        .replace("Z", "")
        .replace(/\.\d{3}/, "");
      requestBody.timeframe_to = timeframe_to
        .replace("Z", "")
        .replace(/\.\d{3}/, "");
    } else if (date_range) {
      // Generate timeframe_from/timeframe_to from date_range
      const now = new Date();
      const toIso = now
        .toISOString()
        .replace("Z", "")
        .replace(/\.\d{3}/, "");
      const fromDate = new Date(now);

      switch (date_range) {
        case "1d":
          fromDate.setDate(now.getDate() - 1);
          break;
        case "7d":
          fromDate.setDate(now.getDate() - 7);
          break;
        case "30d":
          fromDate.setDate(now.getDate() - 30);
          break;
        case "90d":
          fromDate.setDate(now.getDate() - 90);
          break;
        default:
          fromDate.setDate(now.getDate() - 7);
      }

      requestBody.timeframe_from = fromDate
        .toISOString()
        .replace("Z", "")
        .replace(/\.\d{3}/, "");
      requestBody.timeframe_to = toIso;
    }

    // Update cache options with actual serverId
    cacheOptions.serverId = serverId;

    console.log(
      "Parallel Analytics - Request body:",
      JSON.stringify(requestBody, null, 2)
    );

    // Check cache first
    console.log("Parallel Analytics - Checking cache:", cacheOptions);
    const forceRefresh = body.force_refresh === true;
    if (forceRefresh) {
      console.log("Force refresh requested - deleting existing cache");
      await AnalyticsCacheService.delete(cacheOptions);
    }
    const cachedData = await AnalyticsCacheService.get(cacheOptions);

    if (cachedData && !forceRefresh) {
      console.log("Parallel Analytics - Cache hit! Returning cached data");
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cache_timestamp: cachedData.timestamp,
        server_id: serverId,
      });
    }

    console.log("Parallel Analytics - Cache miss, making API calls");
    console.log("Parallel Analytics - Starting parallel calls:", {
      server_id: serverId,
      include_ai_metrics,
      endpoints: Object.keys(ANALYTICS_ENDPOINTS).length,
    });

    const startTime = Date.now();

    // Create array of endpoints to call
    const endpointsToCall = Object.entries(ANALYTICS_ENDPOINTS);
    // Always include all endpoints including AI endpoints

    console.log(
      `Parallel Analytics - Calling ${endpointsToCall.length} endpoints in parallel`
    );

    // Call all endpoints in parallel
    const promises = endpointsToCall.map(([key, config]) =>
      callAnalyticsEndpoint(config.path, token, requestBody)
    );

    // Wait for all promises to complete (even if some fail)
    const results = await Promise.allSettled(promises);

    const endTime = Date.now();
    const totalTime = (endTime - startTime) / 1000;

    // Process results
    const successfulResults: any = {};
    const errors: Array<{ endpoint: string; error: string }> = [];
    let totalMetrics = 0;

    results.forEach((result, index) => {
      const [endpointKey] = endpointsToCall[index];

      if (result.status === "fulfilled") {
        const { endpoint, data, error, timing } = result.value;

        if (error) {
          errors.push({ endpoint, error });
          console.log(
            `❌ API Call Failed: ${endpoint} - ${error} (${timing}s)`
          );
        } else {
          successfulResults[endpointKey] = {
            data,
            timing,
            endpoint,
          };

          totalMetrics +=
            ANALYTICS_ENDPOINTS[endpointKey as keyof typeof ANALYTICS_ENDPOINTS]
              .metrics;
        }
      } else {
        const [endpointKey] = endpointsToCall[index];
        const endpointPath =
          ANALYTICS_ENDPOINTS[endpointKey as keyof typeof ANALYTICS_ENDPOINTS]
            .path;
        errors.push({
          endpoint: endpointPath,
          error: result.reason?.message || "Promise rejected",
        });

      }
    });

    const successfulCalls = Object.keys(successfulResults).length;
    const totalCalls = endpointsToCall.length;



    // Calculate performance improvement
    const sequentialEstimate = endpointsToCall.reduce((sum, [key]) => {
      const config =
        ANALYTICS_ENDPOINTS[key as keyof typeof ANALYTICS_ENDPOINTS];
      const avgTime = config.requiresAI ? 12.5 : 3.5; // Average times from documentation
      return sum + avgTime;
    }, 0);

    const performanceImprovement = `${(
      ((sequentialEstimate - totalTime) / sequentialEstimate) *
      100
    ).toFixed(1)}% faster (${sequentialEstimate.toFixed(
      1
    )}s → ${totalTime.toFixed(1)}s)`;

    const responseData = {
      success: true,
      data: successfulResults,
      server_id: serverId,
      total_metrics: totalMetrics,
      successful_calls: successfulCalls,
      total_calls: totalCalls,
      calculation_time: totalTime,
      errors: errors.length > 0 ? errors : undefined,
      timestamp: new Date().toISOString(),
      performance_improvement: performanceImprovement,
      timeframe: {
        from: requestBody.timeframe_from,
        to: requestBody.timeframe_to,
      },
    };

    // Cache the successful response
    if (successfulCalls > 0) {
      try {
        await AnalyticsCacheService.set(responseData, cacheOptions);

      } catch (cacheError) {

        // Don't fail the request if caching fails
      }
    }

    // Kick off background warm for other timeframes so future switches are instant
    try {
      const isBackgroundWarm = body.background_warm === true;
      if (!isBackgroundWarm) {
        const allRanges = ["1d", "7d", "30d", "90d"] as const;
        const currentRange =
          typeof body.date_range === "string" ? body.date_range : undefined;
        const toWarm = allRanges.filter((r) => r !== currentRange);

        // Use direct route handler calls for background warming
        toWarm.forEach(async (range) => {
          try {
            const warmRequest = new NextRequest(
              new URL("/api/analytics/parallel", "http://localhost"),
              {
                method: "POST",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: request.headers.get("Authorization") || "",
                  "x-internal-secret": providedSecret || "",
                },
                body: JSON.stringify({
                  server_id: serverId,
                  include_ai_metrics: true,
                  platform,
                  date_range: range,
                  background_warm: true,
                  org_gid: organization.g_id,
                }),
              }
            );

            // Call directly without awaiting to keep it background
            POST(warmRequest).catch(() => {
              // Background warm failed silently
            });
          } catch (e) {
            // Background warm setup failed silently
          }
        });
      }
    } catch (e) {
      // Failed to schedule background warm silently
    }

    return NextResponse.json(responseData);
  } catch (error) {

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
