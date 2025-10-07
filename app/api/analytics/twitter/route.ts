import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import { AnalyticsCacheService } from "@/lib/services/AnalyticsCacheService";
import {
  Platform,
  DateRange,
  getOptimalTTL,
} from "@/lib/services/CacheKeyConfig";

// Helper function to determine date range enum
function determineDateRange(
  timeframeFrom?: string,
  timeframeTo?: string,
  dateRange?: string
): DateRange {
  if (dateRange) {
    switch (dateRange) {
      case "1d":
        return DateRange.LAST_1_DAY;
      case "7d":
        return DateRange.LAST_7_DAYS;
      case "30d":
        return DateRange.LAST_30_DAYS;
      case "90d":
        return DateRange.LAST_90_DAYS;
      default:
        return DateRange.LAST_7_DAYS;
    }
  }
  return DateRange.LAST_7_DAYS;
}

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

// Function to call Twitter analytics endpoints
async function callTwitterEndpoint(
  url: string,
  identifier: string,
  dateRange?: string
): Promise<{ url: string; data: any; error?: string; timing: number }> {
  const startTime = Date.now();

  // Build URL with parameters
  let fullUrl = url.replace("{identifier}", identifier);

  // Always include date parameters for proper growth rate calculation
  const startDate = getStartDateFromRange(dateRange || "7d");
  const endDate = getEndDate();

  if (!url.includes("?")) {
    fullUrl += `?start_date=${startDate}&end_date=${endDate}`;
  } else {
    fullUrl += `&start_date=${startDate}&end_date=${endDate}`;
  }

  try {
    console.log(`Twitter Analytics - Calling ${fullUrl}`);

    const response = await fetch(fullUrl, {
      method: "GET",
      headers: {
        "X-API-Key": "twitter-analytics-secure-key-2025",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    if (!response.ok) {
      const errorText = await response.text();
      console.error(`${fullUrl} error:`, errorText);

      return {
        url: fullUrl,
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
        `${fullUrl} returned non-JSON response:`,
        text.substring(0, 200)
      );
      return {
        url: fullUrl,
        data: null,
        error: `Non-JSON response from ${fullUrl}`,
        timing,
      };
    }
    console.log(`Twitter Analytics - ${fullUrl} completed in ${timing}s`);

    return {
      url: fullUrl,
      data,
      timing,
    };
  } catch (error) {
    const endTime = Date.now();
    const timing = (endTime - startTime) / 1000;

    console.error(`${fullUrl} fetch error:`, error);
    return {
      url: fullUrl,
      data: null,
      error: error instanceof Error ? error.message : "Unknown error",
      timing,
    };
  }
}

// Helper function to get start date from date range
function getStartDateFromRange(dateRange: string): string {
  const today = new Date();
  const days = parseInt(getDaysFromDateRange(dateRange));
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - days);
  return startDate.toISOString().split("T")[0];
}

// Helper function to get end date (today)
function getEndDate(): string {
  return new Date().toISOString().split("T")[0];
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
      account_id,
      identifier,
      timeframe_from,
      timeframe_to,
      date_range,
      force_refresh,
    } = body;

    // Use account_id or identifier for Twitter
    const twitterIdentifier = identifier || account_id;

    if (!twitterIdentifier) {
      return NextResponse.json(
        { error: "identifier or account_id is required for Twitter analytics" },
        { status: 400 }
      );
    }

    // Determine date range for caching
    const dateRangeEnum = determineDateRange(
      timeframe_from,
      timeframe_to,
      date_range
    );

    // Create cache key options
    const cacheOptions = {
      platform: Platform.TWITTER as string,
      dateRange: dateRangeEnum as string,
      orgId: organization.g_id,
      serverId: twitterIdentifier,
      ttl: getOptimalTTL(Platform.TWITTER, dateRangeEnum),
    };

    // Check cache first
    console.log("Twitter Analytics - Checking cache:", cacheOptions);
    const forceRefresh = force_refresh === true;
    if (forceRefresh) {
      console.log("Force refresh requested - deleting existing cache");
      await AnalyticsCacheService.delete(cacheOptions);
    }
    const cachedData = await AnalyticsCacheService.get(cacheOptions);

    if (cachedData && !forceRefresh) {
      console.log("Twitter Analytics - Cache hit, returning cached data");
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cache_timestamp: cachedData.timestamp,
        identifier: twitterIdentifier,
      });
    }

    console.log("Twitter Analytics - Cache miss, making API calls");

    const startTime = Date.now();

    // Define Twitter endpoints based on your working API
    const baseUrl = "https://dashboard.grovio.ai/twitter_dashboard";
    const days = getDaysFromDateRange(date_range || "7d");

    // Use original comprehensive endpoints for full analytics
    // Trends are handled by dedicated /trends endpoint
    const twitterEndpoints = [
      `${baseUrl}/user/{identifier}/dashboard`,
      `${baseUrl}/user/{identifier}/top-content`,
      `${baseUrl}/user/{identifier}/sentiment`,
      `${baseUrl}/user/{identifier}/posting-analytics`,
      `${baseUrl}/user/{identifier}/best-hours`,
      `${baseUrl}/user/{identifier}/best-days`,
      `${baseUrl}/user/{identifier}/replies-per-tweet`,
      `${baseUrl}/user/{identifier}/performance-analysis`,
      `${baseUrl}/user/{identifier}/content-suggestions`,
      // Chart endpoints
      `${baseUrl}/user/{identifier}/follows-over-time?days=${days}`,
      `${baseUrl}/user/{identifier}/posts-and-replies-over-time?days=${days}`,
      `${baseUrl}/user/{identifier}/charts?days=${days}`,
    ];

    // Call all endpoints in parallel
    const promises = twitterEndpoints.map((url) =>
      callTwitterEndpoint(url, twitterIdentifier, date_range)
    );

    // Wait for all promises to complete
    const results = await Promise.allSettled(promises);

    const endTime = Date.now();
    const totalTime = (endTime - startTime) / 1000;

    // Process results - comprehensive data structure for full analytics
    const combinedData: any = {
      dashboard: null,
      topContent: null,
      sentiment: null,
      postingAnalytics: null,
      bestHours: null,
      bestDays: null,
      repliesPerTweet: null,
      performanceAnalysis: null,
      contentSuggestions: null,
      followsOverTime: null,
      postsAndRepliesOverTime: null,
      chartsData: null,
    };
    const endpointNames = [
      "dashboard",
      "topContent",
      "sentiment",
      "postingAnalytics",
      "bestHours",
      "bestDays",
      "repliesPerTweet",
      "performanceAnalysis",
      "contentSuggestions",
      "followsOverTime",
      "postsAndRepliesOverTime",
      "chartsData",
    ];

    const errors: Array<{ endpoint: string; error: string }> = [];
    let successfulCalls = 0;

    results.forEach((result, index) => {
      const endpointName = endpointNames[index];

      if (result.status === "fulfilled") {
        const response = result.value;
        if (response.error) {
          errors.push({
            endpoint: endpointName,
            error: response.error,
          });
        } else {
          combinedData[endpointName] = response.data;
          successfulCalls++;
        }
      } else {
        errors.push({
          endpoint: endpointName,
          error: result.reason?.message || "Promise rejected",
        });
      }
    });

    // Transform data for analytics components
    const transformedData = transformTwitterData(combinedData);
    // Ensure client components can access the identifier without relying on
    // the top-level API envelope. This prevents hard-coded fallbacks.
    (transformedData as any).identifier = twitterIdentifier;

    const responseData = {
      success: true,
      data: transformedData,
      raw_data: combinedData,
      identifier: twitterIdentifier,
      date_range: date_range || "7d",
      timestamp: new Date().toISOString(),
      execution_summary: {
        total_endpoints: twitterEndpoints.length,
        successful_calls: successfulCalls,
        failed_calls: twitterEndpoints.length - successfulCalls,
        success_rate: (successfulCalls / twitterEndpoints.length) * 100,
        total_execution_time: totalTime,
        errors: errors,
      },
    };

    // Cache the successful response
    if (successfulCalls > 0) {
      console.log("Twitter Analytics - Caching response data");
      await AnalyticsCacheService.set(responseData, cacheOptions);
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Twitter Analytics API Error:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 }
    );
  }
}

// Helper function to normalize growth rate like Telegram
function normalizeGrowthRate(growthRate: any): {
  change?: string;
  changeType: string;
} {
  // Handle null/undefined growth rates (no historical data available)
  if (growthRate == null || growthRate === undefined) {
    return { change: undefined, changeType: "neutral" };
  }

  // Handle numeric growth rates
  if (typeof growthRate === "number") {
    if (growthRate === 0) {
      return { change: "0%", changeType: "neutral" };
    }
    return {
      change: `${growthRate > 0 ? "+" : ""}${growthRate.toFixed(1)}%`,
      changeType: growthRate > 0 ? "positive" : "negative",
    };
  }

  // Handle string growth rates (e.g., "5.2%")
  if (typeof growthRate === "string") {
    const numValue = parseFloat(growthRate.replace("%", ""));
    if (!isNaN(numValue)) {
      return {
        change: growthRate.includes("%") ? growthRate : `${growthRate}%`,
        changeType:
          numValue > 0 ? "positive" : numValue < 0 ? "negative" : "neutral",
      };
    }
  }

  return { change: undefined, changeType: "neutral" };
}

// Transform Twitter API data for analytics components
// This function uses a dynamic configuration-driven approach that:
// 1. Automatically adapts to different API response structures
// 2. Filters out metrics that don't exist in the data
// 3. Allows easy addition of new metrics without changing core logic
// 4. Provides helper functions for runtime metric management
function transformTwitterData(rawData: any) {
  const transformed: any = {
    metricsGrid: null,
    topContent: null,
    sentiment: null,
    bestHours: null,
    bestDays: null,
    postingAnalytics: null,
    performanceAnalysis: null,
    contentSuggestions: null,
    chartData: null,
  };

  try {
    // Transform dashboard data based on the correct API structure
    if (rawData.dashboard) {
      console.log("🔍 Dashboard Data Keys:", Object.keys(rawData.dashboard));

      // Handle the main_dashboard structure from your API
      if (rawData.dashboard.main_dashboard?.growth_snapshot) {
        const dashboard = rawData.dashboard.main_dashboard;

        // Transform growth snapshot data to metrics format
        transformed.metricsGrid = {
          userInfo: {
            username: "Twitter User",
            author_id: rawData.chat_id || "unknown",
          },
          metrics: transformDashboardGrowthSnapshot(dashboard.growth_snapshot),
        };

        // Add dashboard-specific data
        transformed.dashboardData = {
          growthSnapshot: dashboard.growth_snapshot,
          suggestedActions: transformSuggestedActions(
            dashboard.suggested_actions || []
          ),
          recentActivity: transformRecentActivity(
            dashboard.recent_activity || []
          ),
          channelHealth: transformChannelHealth(dashboard.channel_health || []),
          criticalAlerts: dashboard.critical_alerts || { count: 0, alerts: [] },
          quickActions: dashboard.quick_actions || [],
        };

        console.log(
          "✅ Dashboard data transformed from main_dashboard.growth_snapshot"
        );
      } else if (rawData.dashboard.growth_snapshot) {
        // Direct growth_snapshot structure
        const dashboard = rawData.dashboard;

        // Transform growth snapshot data to metrics format
        transformed.metricsGrid = {
          userInfo: {
            username: dashboard.user?.username || "User",
            author_id: dashboard.user?.author_id,
          },
          metrics: transformDashboardGrowthSnapshot(dashboard.growth_snapshot),
        };

        // Add dashboard-specific data
        transformed.dashboardData = {
          growthSnapshot: dashboard.growth_snapshot,
          suggestedActions: transformSuggestedActions(
            dashboard.suggested_actions || []
          ),
          recentActivity: transformRecentActivity(
            dashboard.recent_activity || {}
          ),
          channelHealth: transformChannelHealth(dashboard.channel_health || {}),
        };

        console.log("✅ Dashboard data transformed from growth_snapshot");
      } else if (rawData.dashboard.dashboard?.metrics) {
        // Legacy format fallback
        const metrics = rawData.dashboard.dashboard.metrics;
        const userInfo = rawData.dashboard.dashboard.user_info;

        transformed.metricsGrid = {
          userInfo,
          metrics: transformMetricsGrid(metrics),
        };
        console.log("✅ Dashboard data transformed from legacy metrics format");
      }
    }

    // Transform top content data
    if (rawData.topContent?.data?.top_content) {
      transformed.topContent = rawData.topContent.data.top_content.map(
        (tweet: any) => ({
          id: tweet.rank,
          type: tweet.content_type?.toLowerCase() || "text",
          date: tweet.date,
          content: tweet.text,
          engagement: `${tweet.engagement_rate || 0}%`,
          likes: tweet.metrics?.likes || 0,
          comments: tweet.metrics?.replies || 0,
          shares: tweet.metrics?.retweets || 0,
          views: tweet.metrics?.views || 0,
          tweetUrl: `https://x.com/${rawData.topContent.data.user?.username}/status/${tweet.post_id}`,
        })
      );
    }

    // Transform sentiment data
    if (rawData.sentiment?.data) {
      const sentimentData = rawData.sentiment.data;
      transformed.sentiment = {
        overallSentiment: {
          score: sentimentData.overall_score || 0,
          trend: sentimentData.growth_rate
            ? `${sentimentData.growth_rate > 0 ? "+" : ""}${
                sentimentData.growth_rate
              }%`
            : "+0%",
          label: sentimentData.sentiment_label || "Neutral",
        },
        sentimentData: [
          {
            label: "Positive",
            value: sentimentData.breakdown?.positive?.percentage || 0,
            count: sentimentData.breakdown?.positive?.count || 0,
            iconColor: "text-ggreen",
          },
          {
            label: "Neutral",
            value: sentimentData.breakdown?.neutral?.percentage || 0,
            count: sentimentData.breakdown?.neutral?.count || 0,
            iconColor: "text-gmid",
          },
          {
            label: "Negative",
            value: sentimentData.breakdown?.negative?.percentage || 0,
            count: sentimentData.breakdown?.negative?.count || 0,
            iconColor: "text-gred",
          },
        ],
        keyInsights: sentimentData.key_insights || [],
        totalTweetsAnalyzed: sentimentData.total_tweets_analyzed || 0,
      };

      // Transform behavior metrics from sentiment data
      if (sentimentData.behavior_metrics) {
        const behaviorMetrics = [
          {
            label: "Click Rate",
            value: `${sentimentData.behavior_metrics.click_rate?.value || 0}%`,
            change: `${
              sentimentData.behavior_metrics.click_rate?.change > 0 ? "+" : ""
            }${sentimentData.behavior_metrics.click_rate?.change || 0}%`,
            changeType:
              sentimentData.behavior_metrics.click_rate?.change >= 0
                ? "positive"
                : "negative",
            icon: "/images/general/click.svg",
            description:
              sentimentData.behavior_metrics.click_rate?.description ||
              "Profile clicks from posts",
          },
          {
            label: "Save Rate",
            value: `${(
              sentimentData.behavior_metrics.save_rate?.value * 100
            ).toFixed(1)}%`,
            change: `${
              sentimentData.behavior_metrics.save_rate?.change > 0 ? "+" : ""
            }${sentimentData.behavior_metrics.save_rate?.change || 0}%`,
            changeType:
              sentimentData.behavior_metrics.save_rate?.change >= 0
                ? "positive"
                : "negative",
            icon: "/images/general/save.svg",
            description:
              sentimentData.behavior_metrics.save_rate?.description ||
              "Content saves & bookmarks",
          },
          {
            label: "Share Rate",
            value: `${(
              sentimentData.behavior_metrics.share_rate?.value * 100
            ).toFixed(1)}%`,
            change: `${
              sentimentData.behavior_metrics.share_rate?.change > 0 ? "+" : ""
            }${sentimentData.behavior_metrics.share_rate?.change || 0}%`,
            changeType:
              sentimentData.behavior_metrics.share_rate?.change >= 0
                ? "positive"
                : "negative",
            icon: "/images/general/connect.svg",
            description:
              sentimentData.behavior_metrics.share_rate?.description ||
              "Content reshares",
          },
          {
            label: "View Duration",
            value: sentimentData.behavior_metrics.view_duration?.value || "0s",
            change: `${
              sentimentData.behavior_metrics.view_duration?.change > 0
                ? "+"
                : ""
            }${sentimentData.behavior_metrics.view_duration?.change || 0}s`,
            changeType:
              sentimentData.behavior_metrics.view_duration?.change >= 0
                ? "positive"
                : "negative",
            icon: "/images/general/vision.svg",
            description:
              sentimentData.behavior_metrics.view_duration?.description ||
              "Average time spent viewing",
          },
        ];

        const topActions =
          sentimentData.top_user_actions?.map((action: any) => ({
            action: action.action,
            count: action.count,
            trend: action.trend || "up",
            description: action.description,
          })) || [];

        // Store behavior metrics in the expected nested structure
        transformed.behaviorMetrics = {
          behaviorMetrics,
          topActions,
        };
      }
    }

    // Transform best hours data
    if (rawData.bestHours?.data || rawData.postingAnalytics?.data?.best_hours) {
      const hoursData =
        rawData.bestHours?.data || rawData.postingAnalytics.data.best_hours;
      transformed.bestHours = {
        hourlyAnalysis: hoursData.hourly_analysis || {},
        peakHour: hoursData.peak_hour,
        peakEngagementScore: hoursData.peak_engagement_score || "0%",
        totalTweets: hoursData.total_tweets || 0,
      };
    }

    // Transform best days data
    if (rawData.bestDays?.data || rawData.postingAnalytics?.data?.best_days) {
      const daysData =
        rawData.bestDays?.data || rawData.postingAnalytics.data.best_days;
      transformed.bestDays = {
        dailyAnalysis: daysData.daily_analysis || {},
        bestDay: daysData.best_day,
        bestDayScore: daysData.best_day_score || "0%",
        totalTweets: daysData.total_tweets || 0,
      };
    }

    // Transform posting analytics
    if (rawData.postingAnalytics?.data) {
      transformed.postingAnalytics = rawData.postingAnalytics.data;
    }

    // Transform performance analysis data

    // Handle both direct data structure and nested data structure
    let performanceData = null;
    if (rawData.performanceAnalysis?.data?.content_analysis) {
      // New nested structure
      performanceData = rawData.performanceAnalysis.data;
    } else if (rawData.performanceAnalysis?.content_analysis) {
      // Direct structure (in case API returns data directly)
      performanceData = rawData.performanceAnalysis;
    }

    if (performanceData?.content_analysis) {
      transformed.performanceAnalysis = {
        contentAnalysis: performanceData.content_analysis.map((item: any) => ({
          type: item.content_type,
          performance: item.performance_level,
          avgEngagement: `${item.engagement_percentage}%`,
          bestTime: item.best_time,
          reason: item.recommendation,
          totalTweets: item.total_tweets,
          averageEngagement: item.average_engagement,
        })),
        bestTimes: performanceData.best_times || [],
        summary: performanceData.summary || {},
        user: performanceData.user || {},
      };
    }

    // Transform content suggestions data

    // Handle both direct data structure and nested data structure
    let suggestionsData = null;
    if (rawData.contentSuggestions?.data?.suggestions) {
      // New nested structure
      suggestionsData = rawData.contentSuggestions.data;
    } else if (rawData.contentSuggestions?.suggestions) {
      // Direct structure (in case API returns data directly)
      suggestionsData = rawData.contentSuggestions;
    }

    if (suggestionsData?.suggestions) {
      transformed.contentSuggestions = {
        suggestions: suggestionsData.suggestions.map((item: any) => ({
          title: item.title,
          priority: item.priority,
          reason: item.description,
          action: item.action,
          icon: getIconForSuggestion(item.title),
        })),
        quickWin: suggestionsData.quick_win || null,
        contentCalendar: suggestionsData.content_calendar || [],
        performanceInsights: suggestionsData.performance_insights || {},
      };
    }
    // Transform bottom metrics dynamically
    if (rawData.postingAnalytics?.data) {
      const postingData = rawData.postingAnalytics.data;
      transformed.bottomMetrics = transformBottomMetrics(postingData);
      console.log(
        "✅ Bottom Metrics Transformed:",
        JSON.stringify(transformed.bottomMetrics, null, 2)
      );
    } else {
      console.log("❌ No postingAnalytics data found for bottom metrics");
      console.log("Available rawData keys:", Object.keys(rawData));
    }

    // Transform chart data from chart endpoints
    if (
      rawData.followsOverTime ||
      rawData.postsAndRepliesOverTime ||
      rawData.chartsData
    ) {
      const followsFromCharts =
        rawData.chartsData?.data?.follows_over_time?.data ||
        rawData.chartsData?.data?.follows_over_time;
      const postsRepliesFromCharts =
        rawData.chartsData?.data?.posts_and_replies_over_time?.data ||
        rawData.chartsData?.data?.posts_and_replies_over_time;

      const followsRaw = rawData.followsOverTime?.data || followsFromCharts;
      const postsRepliesRaw =
        rawData.postsAndRepliesOverTime?.data || postsRepliesFromCharts;

      transformed.chartData = {
        followsOverTime: followsRaw || null,
        postsAndRepliesOverTime: postsRepliesRaw || null,
        chartsData: rawData.chartsData?.data || rawData.chartsData || null,
        // Combined chart data for easier access
        followsData: transformFollowsData(followsRaw),
        postsRepliesData: transformPostsRepliesData(postsRepliesRaw),
      };
      console.log(
        "✅ Chart Data Transformed:",
        JSON.stringify(transformed.chartData, null, 2)
      );
    } else {
      console.log("❌ No chart data found");
      console.log("Available rawData keys:", Object.keys(rawData));
    }
  } catch (error) {
    console.error("Error transforming Twitter data:", error);
  }

  return transformed;
}

// Trends functionality moved to dedicated /api/analytics/twitter/trends endpoint

// Helper functions to transform chart data
function transformFollowsData(followsApiData: any) {
  if (!followsApiData) return null;

  const series = Array.isArray(followsApiData)
    ? followsApiData
    : followsApiData.chart_data ||
      followsApiData.data?.chart_data ||
      followsApiData.data ||
      [];

  if (!Array.isArray(series)) return null;

  // Build basic records with both delta candidates and total candidates
  const records = series.map((item: any) => ({
    date: item.date || item.day || "Unknown",
    // Prefer explicit deltas if present
    delta:
      item.followers_gained ??
      item.new_follows ??
      item.followers_change ??
      undefined,
    total: item.followers ?? item.follows ?? undefined,
  }));

  const hasExplicitDelta = records.some((r) => typeof r.delta === "number");

  if (hasExplicitDelta) {
    return records.map((r) => ({ date: r.date, value: r.delta ?? 0 }));
  }

  // Fallback: derive day-over-day delta from totals when only totals exist
  if (records.every((r) => typeof r.total === "number")) {
    const out: Array<{ date: string; value: number }> = [];
    for (let i = 0; i < records.length; i++) {
      const curr = records[i].total as number;
      const prev = i > 0 ? (records[i - 1].total as number) : curr;
      const delta = curr - prev;
      out.push({ date: records[i].date, value: delta });
    }
    return out;
  }

  // As a final fallback, if structure is unknown, coerce numeric-like values
  return series.map((item: any) => ({
    date: item.date || item.day || "Unknown",
    value:
      item.followers_gained ??
      item.new_follows ??
      item.followers_change ??
      item.follows ??
      item.followers ??
      0,
  }));
}

function transformPostsRepliesData(postsRepliesApiData: any) {
  if (!postsRepliesApiData) return null;

  const series = Array.isArray(postsRepliesApiData)
    ? postsRepliesApiData
    : postsRepliesApiData.chart_data ||
      postsRepliesApiData.data?.chart_data ||
      postsRepliesApiData.data ||
      [];

  if (!Array.isArray(series)) return null;

  return series.map((item: any) => ({
    date: item.date || item.day || "Unknown",
    posts: item.posts || item.tweets || 0,
    replies: item.replies || 0,
  }));
}

// Dynamic metrics grid configuration
interface GridMetricConfig {
  key: string;
  title: string;
  icon?: string;
  highlight?: boolean;
  formatValue: (metric: any) => string;
  getGrowthRate: (metric: any) => number | null;
}

const METRICS_GRID_CONFIG: GridMetricConfig[] = [
  {
    key: "followers",
    title: "Following vs Followers",
    icon: "/images/general/completness.svg",
    highlight: true,
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "impressions",
    title: "Impressions",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "engagement_rate",
    title: "Engagement rate",
    formatValue: (metric) => metric?.formatted || `${metric?.value || 0}%`,
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "engagements",
    title: "Engagements",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "profile_visits",
    title: "Profile visits",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "replies",
    title: "Replies",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "likes",
    title: "Likes",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "retweets",
    title: "Reposts",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "bookmarks",
    title: "Bookmarks",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
  {
    key: "shares",
    title: "Shares",
    formatValue: (metric) =>
      metric?.formatted || metric?.value?.toLocaleString() || "0",
    getGrowthRate: (metric) => metric?.growth_rate,
  },
];

// Transform growth snapshot from dashboard API to metrics grid format
function transformDashboardGrowthSnapshot(growthSnapshot: any) {
  const metrics = [];

  // Transform active members
  if (growthSnapshot.active_members) {
    metrics.push({
      title: "Active Members",
      value: growthSnapshot.active_members.value || "0",
      change: growthSnapshot.active_members.change || "+0%",
      changeType:
        growthSnapshot.active_members.trend === "up"
          ? "positive"
          : growthSnapshot.active_members.trend === "down"
          ? "negative"
          : "neutral",
      image: "/images/general/completness.svg",
      highlight: true,
    });
  }

  // Transform growth rate
  if (growthSnapshot.growth_rate) {
    metrics.push({
      title: "Growth Rate",
      value: growthSnapshot.growth_rate.value || "0%",
      change: growthSnapshot.growth_rate.change || "+0%",
      changeType:
        growthSnapshot.growth_rate.trend === "up"
          ? "positive"
          : growthSnapshot.growth_rate.trend === "down"
          ? "negative"
          : "neutral",
    });
  }

  // Transform engagement
  if (growthSnapshot.engagement) {
    metrics.push({
      title: "Engagement Score",
      value: growthSnapshot.engagement.value || "0",
      change: growthSnapshot.engagement.change || "+0%",
      changeType:
        growthSnapshot.engagement.trend === "up"
          ? "positive"
          : growthSnapshot.engagement.trend === "down"
          ? "negative"
          : "neutral",
    });
  }

  // Transform following if available
  if (growthSnapshot.following) {
    metrics.push({
      title: "Following",
      value: growthSnapshot.following.value || "0",
      change: growthSnapshot.following.change || "+0%",
      changeType:
        growthSnapshot.following.trend === "up"
          ? "positive"
          : growthSnapshot.following.trend === "down"
          ? "negative"
          : "neutral",
    });
  }

  console.log(
    "✅ Transformed dashboard growth snapshot to metrics:",
    metrics.length
  );
  return metrics;
}

// Transform suggested actions from dashboard API
function transformSuggestedActions(suggestedActions: any[]) {
  return suggestedActions.map((action: any) => ({
    id: action.type || action.id,
    title: action.type || action.title,
    description: action.description,
    priority: action.priority,
    reason: action.potential || action.reason,
    actionType: action.type || action.action_type,
    metricsContext: action.potential || action.metrics_context,
  }));
}

// Transform recent activity from dashboard API
function transformRecentActivity(recentActivity: any) {
  // Handle array format from your API
  if (Array.isArray(recentActivity)) {
    return {
      activities: recentActivity.map((activity: any) => ({
        icon: activity.icon,
        title: activity.title,
        time: activity.time,
      })),
    };
  }

  // Handle object format (legacy)
  return {
    messagesSent7d: recentActivity.messages_sent_7d?.value || 0,
    activeUsersParticipated:
      recentActivity.active_users_participated?.value || 0,
    messagesPerDayAverage: recentActivity.messages_per_day_average?.value || 0,
  };
}

// Transform channel health from dashboard API
function transformChannelHealth(channelHealth: any) {
  // Handle array format from your API
  if (Array.isArray(channelHealth)) {
    return channelHealth.map((health: any) => ({
      platform: health.platform || "Twitter",
      engagement: health.engagement || "0%",
      sentiment: health.sentiment || "neutral",
      newJoiners: health.new_joiners || "0",
      healthScore: health.health_score || 0,
    }));
  }

  // Handle object format (legacy)
  return {
    channelName: channelHealth.channel_name || "Twitter",
    engagement: {
      value: channelHealth.engagement?.value || "0%",
      numericValue: channelHealth.engagement?.numeric_value || 0,
      description: channelHealth.engagement?.description || "",
    },
    sentiment: {
      value: channelHealth.sentiment?.value || "neutral",
      score: channelHealth.sentiment?.score || 0,
      description: channelHealth.sentiment?.description || "",
      color: channelHealth.sentiment?.color || "gray",
    },
    newJoiners: {
      value: channelHealth.new_joiners?.value || 0,
      description: channelHealth.new_joiners?.description || "",
      period: channelHealth.new_joiners?.period || "7 days",
    },
    healthSummary: channelHealth.health_summary || {},
  };
}

// Dynamic transformation function for metrics grid
function transformMetricsGrid(metricsData: any) {
  return METRICS_GRID_CONFIG.filter((config) => metricsData[config.key]) // Only include metrics that exist in data
    .map((config) => {
      const metric = metricsData[config.key];
      const growthRate = config.getGrowthRate(metric);

      return {
        title: config.title,
        value: config.formatValue(metric),
        ...normalizeGrowthRate(growthRate),
        ...(config.icon && { image: config.icon }),
        ...(config.highlight && { highlight: true }),
      };
    });
}

// Dynamic bottom metrics configuration
interface MetricConfig {
  key: string;
  icon: string;
  label: string;
  getValue: (data: any) => string;
  getChange: (data: any) => string;
  getChangeLabel: (data: any) => string;
  getChangeType: (data: any) => "positive" | "negative" | "neutral";
}

const BOTTOM_METRICS_CONFIG: MetricConfig[] = [
  {
    key: "replies_per_tweet",
    icon: "/images/general/msg3.svg",
    label: "Avg. Replies per Tweet",
    getValue: (data) => {
      const repliesData = data.replies_per_tweet || {};

      // If we have actual average and tweets analyzed > 0, use it
      if (
        repliesData.average_replies_per_tweet &&
        repliesData.total_tweets_analyzed > 0
      ) {
        return repliesData.average_replies_per_tweet.toFixed(1);
      }

      // If we have total replies but no tweets to divide by, show "N/A"
      if (
        repliesData.total_replies &&
        repliesData.total_replies > 0 &&
        repliesData.total_tweets_analyzed > 0
      ) {
        return (
          repliesData.total_replies / repliesData.total_tweets_analyzed
        ).toFixed(1);
      }

      // Show 0 if no meaningful data
      return "0";
    },
    getChange: (data) => {
      const repliesData = data.replies_per_tweet || {};
      if (repliesData.formatted_growth) return repliesData.formatted_growth;
      if (repliesData.growth_rate) {
        const sign = repliesData.growth_rate > 0 ? "+" : "";
        return `${sign}${repliesData.growth_rate.toFixed(1)}%`;
      }
      return "";
    },
    getChangeLabel: () => "from last period",
    getChangeType: (data) => {
      const growthRate = data.replies_per_tweet?.growth_rate;
      if (growthRate && growthRate > 0) return "positive";
      if (growthRate && growthRate < 0) return "negative";
      return "neutral";
    },
  },
  {
    key: "hashtag_performance",
    icon: "/images/general/keyword.svg",
    label: "Top Hashtag Performance",
    getValue: (data) => {
      const hashtagData = data.hashtag_performance || {};
      if (hashtagData.trending_hashtag) {
        return hashtagData.trending_hashtag.startsWith("#")
          ? hashtagData.trending_hashtag
          : `#${hashtagData.trending_hashtag}`;
      }
      if (hashtagData.top_hashtags && hashtagData.top_hashtags.length > 0) {
        const firstHashtag = hashtagData.top_hashtags[0];
        return firstHashtag.startsWith("#") ? firstHashtag : `#${firstHashtag}`;
      }
      return "No data";
    },
    getChange: () => "",
    getChangeLabel: (data) => {
      const hashtagData = data.hashtag_performance || {};
      if (
        hashtagData.trending_hashtag ||
        (hashtagData.top_hashtags && hashtagData.top_hashtags.length > 0)
      ) {
        return "Trending hashtag";
      }
      return "No hashtags found";
    },
    getChangeType: () => "neutral",
  },
  {
    key: "follower_growth",
    icon: "/images/general/growth.svg",
    label: "Follower Growth Rate",
    getValue: (data) => {
      const followerData = data.follower_growth || {};
      if (followerData.status === "error") return "No data";

      if (followerData.velocity_analysis?.simple_growth_rate) {
        return `${(
          followerData.velocity_analysis.simple_growth_rate * 100
        ).toFixed(2)}%`;
      }
      if (followerData.period_comparison?.current_period?.growth_rate) {
        return `${(
          followerData.period_comparison.current_period.growth_rate * 100
        ).toFixed(2)}%`;
      }
      return "0%";
    },
    getChange: (data) => {
      const followerData = data.follower_growth || {};
      if (followerData.status === "error") return "";

      if (followerData.period_comparison?.growth_change?.percentage_change) {
        const change =
          followerData.period_comparison.growth_change.percentage_change;
        const sign = change > 0 ? "+" : "";
        return `${sign}${change.toFixed(1)}%`;
      }
      if (followerData.velocity_analysis?.total_growth) {
        return `+${followerData.velocity_analysis.total_growth} followers`;
      }
      return "";
    },
    getChangeLabel: (data) => {
      const followerData = data.follower_growth || {};
      if (followerData.status === "error") return "Insufficient data";

      if (followerData.velocity_analysis?.analysis_period_days) {
        return `${followerData.velocity_analysis.analysis_period_days} day period`;
      }
      return "growth period";
    },
    getChangeType: (data) => {
      const followerData = data.follower_growth || {};
      if (followerData.status === "error") return "neutral";

      if (followerData.period_comparison?.growth_change?.percentage_change > 0)
        return "positive";
      if (followerData.period_comparison?.growth_change?.percentage_change < 0)
        return "negative";
      if (followerData.velocity_analysis?.total_growth > 0) return "positive";
      return "neutral";
    },
  },
];

// Dynamic transformation function for bottom metrics
function transformBottomMetrics(postingData: any) {
  // Always show all configured metrics - don't filter based on data existence
  // This ensures UI cards always appear, showing actual data or appropriate fallbacks
  console.log(
    "🔄 Transforming postingData:",
    JSON.stringify(postingData, null, 2)
  );

  const result = BOTTOM_METRICS_CONFIG.map((config) => {
    const metricResult = {
      icon: config.icon,
      label: config.label,
      value: config.getValue(postingData),
      change: config.getChange(postingData),
      changeLabel: config.getChangeLabel(postingData),
      changeType: config.getChangeType(postingData),
    };
    console.log(`📊 ${config.label}:`, metricResult);
    return metricResult;
  });

  return result;
}

// Helper functions for dynamic metric management
function addCustomMetric(config: MetricConfig) {
  BOTTOM_METRICS_CONFIG.push(config);
}

function addGridMetric(config: GridMetricConfig) {
  METRICS_GRID_CONFIG.push(config);
}

function removeMetric(key: string, type: "bottom" | "grid" = "bottom") {
  if (type === "bottom") {
    const index = BOTTOM_METRICS_CONFIG.findIndex(
      (config) => config.key === key
    );
    if (index > -1) BOTTOM_METRICS_CONFIG.splice(index, 1);
  } else {
    const index = METRICS_GRID_CONFIG.findIndex((config) => config.key === key);
    if (index > -1) METRICS_GRID_CONFIG.splice(index, 1);
  }
}

function updateMetricConfig(
  key: string,
  updates: Partial<MetricConfig>,
  type: "bottom" | "grid" = "bottom"
) {
  if (type === "bottom") {
    const config = BOTTOM_METRICS_CONFIG.find((c) => c.key === key);
    if (config) Object.assign(config, updates);
  } else {
    const config = METRICS_GRID_CONFIG.find((c) => c.key === key);
    if (config) Object.assign(config, updates as Partial<GridMetricConfig>);
  }
}

// Generic transformation utility for any metrics object
function transformMetrics<T>(
  data: Record<string, any>,
  configs: Array<{ key: string; transform: (value: any) => T }>
): T[] {
  return configs
    .filter((config) => data[config.key])
    .map((config) => config.transform(data[config.key]));
}

// Helper function to map suggestion titles to appropriate icons
function getIconForSuggestion(title: string): string {
  const titleLower = title.toLowerCase();
  if (titleLower.includes("product") || titleLower.includes("demo")) {
    return "Target";
  } else if (titleLower.includes("team") || titleLower.includes("spotlight")) {
    return "Users";
  } else if (titleLower.includes("thread") || titleLower.includes("hook")) {
    return "Zap";
  } else if (titleLower.includes("personal") || titleLower.includes("story")) {
    return "Lightbulb";
  } else if (
    titleLower.includes("visual") ||
    titleLower.includes("interactive")
  ) {
    return "Target";
  } else if (titleLower.includes("time") || titleLower.includes("schedule")) {
    return "Clock";
  }
  return "Lightbulb"; // default
}

/* 
DYNAMIC TWITTER ANALYTICS MAPPING SYSTEM

This file implements a dynamic, configuration-driven approach to mapping Twitter API responses 
to UI components. Here's how to use it:

## Adding New Metrics

### For Metrics Grid:
```typescript
addGridMetric({
  key: "new_metric",
  title: "New Metric Title",
  icon: "/images/icons/new-icon.svg",
  highlight: false,
  formatValue: (metric) => metric?.formatted || "0",
  getGrowthRate: (metric) => metric?.growth_rate,
});
```

### For Bottom Metrics:
```typescript
addCustomMetric({
  key: "new_bottom_metric",
  icon: "/images/icons/metric.svg", 
  label: "New Bottom Metric",
  getValue: (data) => data.new_bottom_metric?.value || "0",
  getChange: (data) => data.new_bottom_metric?.change || "",
  getChangeLabel: (data) => "metric period",
  getChangeType: (data) => data.new_bottom_metric?.value > 0 ? "positive" : "neutral",
});
```

## Managing Existing Metrics

### Update a metric:
```typescript
updateMetricConfig("replies_per_tweet", {
  label: "Updated Replies Label",
  getValue: (data) => // new logic
}, "bottom");
```

### Remove a metric:
```typescript
removeMetric("hashtag_performance", "bottom");
```

## Benefits

1. **Automatic Filtering**: Only shows metrics that exist in API response
2. **Easy Extension**: Add new metrics without touching transformation logic
3. **Runtime Management**: Modify metrics configuration dynamically
4. **Type Safety**: Full TypeScript support with interfaces
5. **Consistent Structure**: All metrics follow the same transformation pattern
6. **Maintainable**: Configuration separated from business logic

The system automatically handles missing data, different response formats, and provides
consistent fallbacks for robust UI rendering.
*/
