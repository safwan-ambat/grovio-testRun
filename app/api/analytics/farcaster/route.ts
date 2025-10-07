import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import Social from "@/app/database/models/Social";
import { AnalyticsCacheService } from "@/lib/services/AnalyticsCacheService";
import {
  Platform,
  DateRange,
  getOptimalTTL,
  mapTimeframeToDateRange,
} from "@/lib/services/CacheKeyConfig";

function getDaysFromDateRange(dateRange: string): number {
  switch (dateRange) {
    case "1d":
      return 1;
    case "7d":
      return 7;
    case "30d":
      return 30;
    case "90d":
      return 90;
    default:
      return 7;
  }
}

function toPercent(
  value: number | undefined | null,
  fractionToPercent = true
): string {
  if (value === null || value === undefined || isNaN(Number(value)))
    return "0%";
  const v = Number(value);
  const pct = fractionToPercent ? v * 100 : v;
  const decimals = fractionToPercent ? 1 : 4;
  return `${pct.toFixed(decimals)}%`;
}

function changeTypeFromNumber(
  value?: number | null
): "positive" | "negative" | "neutral" {
  if (
    value === null ||
    value === undefined ||
    isNaN(Number(value)) ||
    Number(value) === 0
  )
    return "neutral";
  return Number(value) > 0 ? "positive" : "negative";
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
      server_id,
      date_range,
      force_refresh,
    }: {
      account_id?: string;
      identifier?: string;
      server_id?: string;
      date_range?: string;
      force_refresh?: boolean;
    } = body;

    // Farcaster identifier = fid
    const fid = identifier || account_id || server_id;

    if (!fid) {
      return NextResponse.json(
        {
          error:
            "identifier, account_id, or server_id is required for Farcaster analytics",
        },
        { status: 400 }
      );
    }

    if (!/^\d+$/.test(fid.toString())) {
      return NextResponse.json(
        { error: "Farcaster identifier must be a valid numeric FID" },
        { status: 400 }
      );
    }

    // Determine date range for caching
    const dateRange = (date_range as string) || "7d";
    const dateRangeEnum = mapTimeframeToDateRange(dateRange);
    const days = getDaysFromDateRange(dateRange);

    // Create cache key options
    const cacheOptions = {
      platform: Platform.FARCASTER,
      dateRange: dateRangeEnum,
      orgId: organization.g_id,
      serverId: fid,
      ttl: getOptimalTTL(Platform.FARCASTER, dateRangeEnum),
    };

    // Check cache first
    console.log("Farcaster Analytics - Checking cache:", cacheOptions);
    const forceRefresh = force_refresh === true;
    if (forceRefresh) {
      console.log("Force refresh requested - deleting existing cache");
      await AnalyticsCacheService.delete(cacheOptions);
    }
    const cachedData = await AnalyticsCacheService.get(cacheOptions);

    if (cachedData && !forceRefresh) {
      console.log("Farcaster Analytics - Cache hit! Returning cached data");
      try {
        // Enrich cached payload with latest Social username if available
        const social = await Social.findOne({ orgId: organization.g_id });
        const fc = social?.social_id?.find?.(
          (c: any) =>
            (c.platform || "").toLowerCase() === "farcaster" &&
            String(c.server_id) === String(fid)
        );
        if (fc?.server_name && cachedData?.data?.metricsGrid?.userInfo) {
          cachedData.data.metricsGrid.userInfo.username = fc.server_name;
          if (!cachedData.data.metricsGrid.userInfo.display_name) {
            cachedData.data.metricsGrid.userInfo.display_name = fc.server_name;
          }
        }
      } catch (e) {
        console.log("Farcaster Analytics - Social enrichment failed", e);
      }
      return NextResponse.json({
        ...cachedData,
        cached: true,
        cache_timestamp: cachedData.timestamp,
        identifier: fid,
      });
    }

    console.log("Farcaster Analytics - Cache miss, making API calls");

    const baseUrl =
      process.env.FARCASTER_DASHBOARD_BASE_URL ||
      "https://dashboard.grovio.ai/farcaster_dashboard";

    const endpoints = {
      mainDashboard: `${baseUrl}/main_dashboard?fid=${encodeURIComponent(
        fid
      )}&days=${days}`,
      dashboard: `${baseUrl}/dashboard?fid=${encodeURIComponent(
        fid
      )}&days=${days}`,
      charts: `${baseUrl}/charts?fid=${encodeURIComponent(
        fid
      )}&period=daily&days=7`,
      chartsFollows: `${baseUrl}/charts/follows?fid=${encodeURIComponent(
        fid
      )}&period=daily&days=7`,
      chartsCastsReplies: `${baseUrl}/charts/casts-replies?fid=${encodeURIComponent(
        fid
      )}&days=7&period=daily`,
      performance: `${baseUrl}/performance?fid=${encodeURIComponent(
        fid
      )}&days=${days}&include_ai=true`,
      sentiment: `${baseUrl}/sentiment?fid=${encodeURIComponent(
        fid
      )}&days=${days}&include_suggestions=true`,
      posting: `${baseUrl}/posting?fid=${encodeURIComponent(fid)}&days=${days}`,
    } as const;

    async function fetchJson(url: string) {
      const res = await fetch(url, { headers: { Accept: "application/json" } });
      if (!res.ok) {
        const text = await res.text();
        return { error: `HTTP ${res.status}: ${text.slice(0, 300)}` };
      }
      const contentType = res.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await res.text();
        return { error: `Non-JSON response: ${text.slice(0, 200)}` };
      }
      return await res.json();
    }

    const [
      mainDashboard,
      dashboard,
      charts,
      chartsFollows,
      chartsCastsReplies,
      performance,
      sentiment,
      posting,
    ] = await Promise.all([
      fetchJson(endpoints.mainDashboard),
      fetchJson(endpoints.dashboard),
      fetchJson(endpoints.charts),
      fetchJson(endpoints.chartsFollows),
      fetchJson(endpoints.chartsCastsReplies),
      fetchJson(endpoints.performance),
      fetchJson(endpoints.sentiment),
      fetchJson(endpoints.posting),
    ]);

    // Transform to UI-friendly structure
    const transformed: any = {
      metricsGrid: null,
      topContent: null,
      sentiment: null,
      bestHours: null,
      bestDays: null,
      bottomMetrics: null,
      behaviorMetrics: null,
      chartData: null,
    };

    try {
      // Metrics grid from main_dashboard.growth_snapshot and dashboard summaries
      const gs = mainDashboard?.data?.growth_snapshot || {};
      const summary = dashboard?.data?.summary || {};
      const engagementMetrics =
        dashboard?.data?.basic_metrics?.engagement_metrics || {};

      const followers = Number(
        gs.followers?.value ||
          dashboard?.data?.basic_metrics?.user_metrics?.final_followers ||
          summary.follower_growth ||
          0
      );
      const following = Number(
        gs.following?.value ||
          dashboard?.data?.basic_metrics?.user_metrics?.final_following ||
          0
      );
      const engagementRate = Number(
        summary.engagement_rate ?? engagementMetrics.engagement_rate ?? 0
      );
      const totalEngagements = Number(
        summary.total_engagement ??
          engagementMetrics.total_engagement_count ??
          0
      );

      const likes = Number(engagementMetrics.total_likes ?? 0);
      const replies = Number(engagementMetrics.total_replies ?? 0);
      const recasts = Number(engagementMetrics.total_recasts ?? 0);

      const growthComparison =
        dashboard?.data?.growth_analysis?.growth_comparison || {};

      // Try to get better user info from multiple sources
      let username = dashboard?.data?.username;
      let displayName = dashboard?.data?.display_name;

      // If we don't have username from dashboard, try to get it from main dashboard
      if (!username) {
        username =
          mainDashboard?.data?.username || mainDashboard?.data?.display_name;
      }
      if (!displayName) {
        displayName =
          mainDashboard?.data?.display_name || mainDashboard?.data?.username;
      }

      // If still no username, try to fetch from profile API
      if (!username) {
        try {
          const farcasterServerUrl = process.env.FARCASTER_SERVER_URL;
          if (farcasterServerUrl) {
            const profileUrl = `${farcasterServerUrl}/api/user/info?fid=${fid}`;
            const profileResponse = await fetch(profileUrl, {
              method: "GET",
              headers: { "Content-Type": "application/json" },
            });

            if (profileResponse.ok) {
              const profileData = await profileResponse.json();
              if (profileData.success && profileData.data?.users?.[0]) {
                username = profileData.data.users[0].username;
                displayName =
                  profileData.data.users[0].display_name || username;
              }
            }
          }
        } catch (profileError) {
          console.log(
            "Could not fetch profile data for username:",
            profileError
          );
        }
      }

      // Prefer Social collection username if available (authoritative mapping)
      try {
        const social = await Social.findOne({ orgId: organization.g_id });
        if (social?.social_id && Array.isArray(social.social_id)) {
          const farcasterConnection = social.social_id.find(
            (connection: any) =>
              (connection.platform || "").toLowerCase() === "farcaster" &&
              String(connection.server_id) === String(fid)
          );
          if (farcasterConnection?.server_name) {
            username = farcasterConnection.server_name;
            if (!displayName) displayName = farcasterConnection.server_name;
          }
        }
      } catch (socialError) {
        console.log(
          "Could not fetch username from social collection:",
          socialError
        );
      }

      // Final fallback: try usernames present in performance datasets
      if (!username) {
        username =
          performance?.data?.performance_analysis?.username ||
          performance?.data?.content_suggestions?.username ||
          posting?.data?.username ||
          charts?.data?.username ||
          chartsFollows?.data?.username ||
          chartsCastsReplies?.data?.username ||
          username;
      }

      transformed.metricsGrid = {
        userInfo: {
          username: username || `@fid_${fid}`,
          display_name: displayName || username || `Farcaster User`,
          verified:
            dashboard?.data?.verified || mainDashboard?.data?.verified || false,
        },
        metrics: [
          {
            title: "Followers vs Following",
            value: followers.toLocaleString(),
            subtitle: ` / ${following.toLocaleString()}`,
            change:
              gs.followers?.growth !== undefined
                ? `${gs.followers.growth > 0 ? "+" : ""}${(
                    gs.followers.growth as number
                  ).toFixed(1)}%`
                : undefined,
            changeType: changeTypeFromNumber(gs.followers?.growth),
            image: "/images/general/completness.svg",
            highlight: true,
          },
          {
            title: "Engagement rate",
            value: toPercent(engagementRate, false),
            change:
              growthComparison?.engagement_rate?.percentage_change !== undefined
                ? `${
                    growthComparison.engagement_rate.percentage_change > 0
                      ? "+"
                      : ""
                  }${Number(
                    growthComparison.engagement_rate.percentage_change
                  ).toFixed(1)}%`
                : "",
            changeType: changeTypeFromNumber(
              growthComparison?.engagement_rate?.percentage_change
            ),
          },
          {
            title: "Engagements",
            value: totalEngagements.toLocaleString(),
            change:
              growthComparison?.engagement_count?.growth_rate !== undefined
                ? `${
                    growthComparison.engagement_count.growth_rate > 0 ? "+" : ""
                  }${Number(
                    growthComparison.engagement_count.growth_rate
                  ).toFixed(1)}%`
                : "",
            changeType: changeTypeFromNumber(
              growthComparison?.engagement_count?.growth_rate as number
            ),
          },
          {
            title: "Replies",
            value: replies.toLocaleString(),
            change:
              growthComparison?.replies?.growth_rate !== undefined
                ? `${
                    growthComparison.replies.growth_rate > 0 ? "+" : ""
                  }${Number(growthComparison.replies.growth_rate).toFixed(1)}%`
                : "",
            changeType: changeTypeFromNumber(
              growthComparison?.replies?.growth_rate
            ),
          },
          {
            title: "Likes",
            value: likes.toLocaleString(),
            change:
              growthComparison?.likes?.growth_rate !== undefined
                ? `${growthComparison.likes.growth_rate > 0 ? "+" : ""}${Number(
                    growthComparison.likes.growth_rate
                  ).toFixed(1)}%`
                : "",
            changeType: changeTypeFromNumber(
              growthComparison?.likes?.growth_rate
            ),
          },
          {
            title: "Recasts",
            value: recasts.toLocaleString(),
            change:
              growthComparison?.recasts?.growth_rate !== undefined
                ? `${
                    growthComparison.recasts.growth_rate > 0 ? "+" : ""
                  }${Number(growthComparison.recasts.growth_rate).toFixed(1)}%`
                : "",
            changeType: changeTypeFromNumber(
              growthComparison?.recasts?.growth_rate
            ),
          },
        ],
      };

      // Top content
      const topCasts = dashboard?.data?.top_casts?.top_casts || [];
      transformed.topContent = Array.isArray(topCasts)
        ? topCasts.map((cast: any, idx: number) => ({
            id: cast.hash || idx + 1,
            type: "text",
            date: cast.date || "",
            content: cast.text || cast.content || "",
            engagement: cast.total_engagement
              ? `${Math.round(Number(cast.total_engagement))}%`
              : "",
            likes: cast.likes || 0,
            comments: cast.replies || 0,
            shares: cast.recasts || 0,
            views: cast.views || 0,
            tweetUrl: cast.url || "#",
          }))
        : [];

      // Sentiment
      const sentimentData =
        sentiment?.data?.sentiment_analysis || sentiment?.data || {};
      if (
        sentimentData &&
        (sentimentData.sentiment || sentimentData.texts_analyzed)
      ) {
        const label = (sentimentData.sentiment || "neutral").toString();
        const breakdown = sentimentData.sentiment_breakdown || {};
        const totalAnalyzed =
          sentimentData.texts_analyzed ||
          sentimentData.current_period?.content_stats?.texts_analyzed ||
          0;

        transformed.sentiment = {
          overallSentiment: {
            score: Math.round((sentimentData.confidence || 0) * 100),
            trend: "+0.0%",
            label: label.charAt(0).toUpperCase() + label.slice(1),
          },
          sentimentData: [
            {
              label: "Positive",
              value: Math.round(breakdown.positive_percentage || 0),
              count: Math.round(
                ((breakdown.positive_percentage || 0) * totalAnalyzed) / 100
              ),
              iconColor: "text-ggreen",
            },
            {
              label: "Neutral",
              value: Math.round(breakdown.neutral_percentage || 0),
              count: Math.round(
                ((breakdown.neutral_percentage || 0) * totalAnalyzed) / 100
              ),
              iconColor: "text-gmid",
            },
            {
              label: "Negative",
              value: Math.round(breakdown.negative_percentage || 0),
              count: Math.round(
                ((breakdown.negative_percentage || 0) * totalAnalyzed) / 100
              ),
              iconColor: "text-gred",
            },
          ],
          keyInsights: [
            "Most positive responses on product updates",
            "Higher sentiment during business hours",
            "Thread content generates more positive engagement",
          ],
          totalTweetsAnalyzed: totalAnalyzed,
        };
      }

      // Posting analytics (best hours/days)
      const postingData = posting?.data || {};
      const bestHours = postingData.best_hours_to_post || {};
      const bestDays = postingData.best_days_to_post || {};

      const hourlyAnalysis: Record<string, any> = {};
      (bestHours.hours || []).forEach((h: any) => {
        const hour = (h.hour || "00:00:00").split(":")[0];
        hourlyAnalysis[hour] = {
          engagement_score: Number(h.engagement_score || 0),
          post_count: Number(h.post_count || 0),
        };
      });

      let peakHour: number | null = null;
      if (typeof bestHours.peak_time === "string") {
        const match = bestHours.peak_time.match(/^(\d{2})/);
        peakHour = match ? Number(match[1]) : null;
      }

      const dailyAnalysis: Record<string, any> = {};
      (bestDays.days || []).forEach((d: any) => {
        const day = d.day || "";
        dailyAnalysis[day] = {
          engagement_score: Number(d.percentage || 0),
          post_count: Number(d.post_count || 0),
        };
      });

      transformed.bestHours = {
        hourlyAnalysis,
        peakHour,
        peakEngagementScore:
          bestHours.peak_time?.match(/\(([^)]+)\)/)?.[1] || undefined,
        totalTweets: postingData?.engagement_metrics?.total_posts || 0,
      };
      transformed.bestDays = {
        dailyAnalysis,
        bestDay: bestDays.best_day || undefined,
        bestDayScore: bestDays.best_day?.match(/\(([^)]+)\)/)?.[1] || undefined,
        totalTweets: postingData?.engagement_metrics?.total_posts || 0,
      };

      // Bottom metrics
      const avgReplies =
        postingData?.engagement_metrics?.avg_replies_per_post || 0;
      const followerGrowthRate =
        dashboard?.data?.growth_analysis?.growth_comparison?.followers
          ?.growth_rate;
      transformed.bottomMetrics = [
        {
          icon: "/images/general/msg3.svg",
          label: "Avg. Replies per Cast",
          value: Number(avgReplies || 0).toFixed(1),
          change: "",
          changeLabel: "from last period",
          changeType: "neutral",
        },
        {
          icon: "/images/general/growth.svg",
          label: "Follower Growth Rate",
          value:
            followerGrowthRate !== undefined
              ? `${Number(followerGrowthRate).toFixed(1)}%`
              : "0%",
          change: "",
          changeLabel: "growth period",
          changeType: changeTypeFromNumber(Number(followerGrowthRate || 0)),
        },
      ];

      // Chart data - maps to all charts endpoints response structure
      const mainChartsList = charts?.data?.data || charts?.data || [];
      const followsList =
        chartsFollows?.data?.data || chartsFollows?.data || [];
      const castsRepliesList =
        chartsCastsReplies?.data?.data || chartsCastsReplies?.data || [];

      if (
        Array.isArray(mainChartsList) ||
        Array.isArray(followsList) ||
        Array.isArray(castsRepliesList)
      ) {
        transformed.chartData = {
          // Follows data from follows endpoint
          followsData: followsList.map((row: any) => ({
            date: row.period_label,
            value: Number(row.new_follows || 0),
          })),
          // Posts/Replies data from casts-replies endpoint
          postsRepliesData: castsRepliesList.map((row: any) => ({
            date: row.period_label,
            // Upstream may return either `casts` or `posts`; normalize to `posts`
            posts: Number(row.posts ?? row.casts ?? 0),
            replies: Number(row.replies ?? 0),
          })),
          // Main charts data from general charts endpoint (for main chart)
          chartsData: mainChartsList.map((row: any) => ({
            date: row.period_label,
            // Some endpoints use `engagement`, others `engagements`
            engagements: Number(row.engagement ?? row.engagements ?? 0),
            likes: Number(row.likes ?? 0),
            newFollows: Number(row.new_follows ?? row.newFollows ?? 0),
            // Normalize casts/posts to a single `posts` key for charts
            posts: Number(row.posts ?? row.casts ?? 0),
            // Provide `casts` as well for compatibility with any consumers
            casts: Number(row.casts ?? row.posts ?? 0),
            replies: Number(row.replies ?? 0),
            recasts: Number(row.recasts ?? row.reposts ?? 0),
          })),
        };
      }

      // Behavior metrics
      const behavior = performance?.data?.behavior_matrix || {};
      const behaviorCurrent = behavior.current_period || {};
      const behaviorMatrix = behavior.behavior_matrix || {};

      console.log("Farcaster behavior data:", {
        performance: performance?.data,
        behavior,
        behaviorMatrix,
        hasBehaviorData: !!behaviorMatrix.posting_frequency,
      });

      transformed.behaviorMetrics = {
        behaviorMetrics: [
          {
            label: "Posting Frequency",
            value: `${(behaviorMatrix.posting_frequency ?? 0).toFixed(2)}/day`,
            change: "+0.0%",
            changeType: "neutral",
            icon: "/images/general/hourglass.svg",
            description: "Average posts per day",
          },
          {
            label: "Engagement Rate",
            value: toPercent(behaviorMatrix.engagement_rate, true),
            change: "+0.0%",
            changeType: "neutral",
            icon: "/images/general/growth.svg",
            description: "Average engagement per post",
          },
          {
            label: "Interaction Ratio",
            value: `${Number(behaviorMatrix.interaction_ratio || 0).toFixed(
              1
            )}`,
            change: "+0.0%",
            changeType: "neutral",
            icon: "/images/general/msg3.svg",
            description: "Replies per post",
          },
          {
            label: "Virality Score",
            value: `${Number(behaviorMatrix.virality_score || 0).toFixed(1)}`,
            change: "+0.0%",
            changeType: "neutral",
            icon: "/images/general/lightning.svg",
            description: "Likes + recasts per post",
          },
        ],
        topActions: [],
      };

      // Transform performance analysis data for ContentInsights component
      const performanceAnalysis =
        performance?.data?.performance_analysis?.performance_analysis || {};
      const contentSuggestions =
        performance?.data?.content_suggestions?.content_suggestions || {};

      transformed.performanceAnalysis = {
        contentAnalysis:
          performanceAnalysis.content_categories?.map((category: any) => ({
            type: category.category,
            performance: category.priority,
            avgEngagement: `${category.percentage}%`,
            bestTime: category.best_time,
            reason: category.description,
          })) || [],
      };

      transformed.contentSuggestions = {
        suggestions:
          contentSuggestions.recommendations?.map((rec: any) => ({
            title: rec.title,
            priority: rec.priority,
            reason: rec.description,
            action: rec.action,
            expected_impact: rec.expected_impact,
            icon: "Lightbulb", // Default icon
          })) || [],
        quickWin: contentSuggestions.optimal_timing
          ? {
              title: "Optimal Timing",
              description: contentSuggestions.optimal_timing.recommendation,
              expected_impact: contentSuggestions.optimal_timing.impact,
            }
          : null,
        contentCalendar: [],
        performanceInsights: {
          engagement_opportunities:
            contentSuggestions.recommendations?.map((rec: any) => rec.action) ||
            [],
        },
      };
    } catch (e) {
      // Best-effort transform; continue
      console.error("Farcaster transform error", e);
    }

    const responseData = {
      success: true,
      data: transformed,
      raw_data: {
        mainDashboard,
        dashboard,
        charts,
        chartsFollows,
        chartsCastsReplies,
        performance,
        sentiment,
        posting,
      },
      identifier: fid,
      date_range: dateRange,
      timestamp: new Date().toISOString(),
    };

    // Cache the successful response
    try {
      await AnalyticsCacheService.set(responseData, cacheOptions);
      console.log("Farcaster Analytics - Data cached successfully");
    } catch (cacheError) {
      console.error("Farcaster Analytics - Failed to cache data:", cacheError);
      // Don't fail the request if caching fails
    }

    return NextResponse.json(responseData);
  } catch (error) {
    console.error("Farcaster Analytics API Error:", error);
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
