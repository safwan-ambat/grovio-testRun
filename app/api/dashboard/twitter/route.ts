import { NextRequest, NextResponse } from "next/server";

// Twitter Main Dashboard proxy
// Calls the working twitter_dashboard service and normalizes the payload to
// the same structure used by the Dashboard UI (main_dashboard → growth_snapshot, etc.)

function toPercentString(value: number | string | undefined): string {
  const num = Number(value);
  if (isNaN(num)) return "0%";
  return `${num.toFixed(1)}%`;
}

function safeNumber(value: any, fallback: number = 0): number {
  if (value === null || value === undefined) return fallback;
  const num = Number(value);
  return isNaN(num) ? fallback : num;
}

function formatChange(growthRate: any): {
  change: string;
  trend: "up" | "down" | "neutral";
} {
  if (growthRate === null || growthRate === undefined) {
    return { change: "+0.0%", trend: "neutral" };
  }
  const num = Number(growthRate);
  if (isNaN(num) || num === 0) return { change: "+0.0%", trend: "neutral" };
  return {
    change: `${num > 0 ? "+" : ""}${num.toFixed(1)}%`,
    trend: num > 0 ? "up" : "down",
  };
}

function computeHealthScore(
  engagementRate: number,
  sentimentStatus?: string
): number {
  // Basic heuristic: engagement (0-100) weighted + sentiment modifier
  const engagementComponent = Math.max(0, Math.min(100, engagementRate * 100));
  let sentimentComponent = 50;
  const s = (sentimentStatus || "neutral").toLowerCase();
  if (s === "positive") sentimentComponent = 75;
  else if (s === "negative") sentimentComponent = 25;
  // Average the two for a simple health score
  return Math.round(engagementComponent * 0.6 + sentimentComponent * 0.4);
}

function transformTwitterDashboard(apiPayload: any, periodLabel: string) {
  const data = apiPayload?.data || {};
  const gs = data.growth_snapshot || {};
  const ch = data.channel_health?.twitter || {};

  // Followers
  const followersValue =
    gs.followers?.formatted_value || gs.followers?.value || "0";
  const followersGrowthRate = gs.followers?.growth_rate ?? 0;
  const followersChange = formatChange(followersGrowthRate);

  // Following (we will surface this in the second card for Twitter)
  const followingValue =
    gs.following?.formatted_value || gs.following?.value || "0";
  const followingGrowthRate = gs.following?.growth_rate ?? 0;
  const followingChange = formatChange(followingGrowthRate);

  // Engagement (count)
  const engagementValue =
    gs.engagement?.formatted_value || gs.engagement?.value || "0";
  const engagementGrowthRate = gs.engagement?.growth_rate ?? 0;
  const engagementChange = formatChange(engagementGrowthRate);

  // Channel health
  const engagementRate = safeNumber(ch?.engagement_rate?.value, 0);
  const sentiment = ch?.sentiment?.value || ch?.sentiment || "neutral";
  const newFollowers =
    ch?.new_followers?.formatted || ch?.new_followers?.value || "0";

  return {
    main_dashboard: {
      // For Twitter we keep the platform-specific keys for better labels in UI
      twitter_specific: true,
      growth_snapshot: {
        followers: {
          title: gs.followers?.title || "Followers",
          value: String(followersValue),
          raw_value: safeNumber(gs.followers?.value),
          change: followersChange.change,
          trend: followersChange.trend,
          period: periodLabel,
        },
        following: {
          title: gs.following?.title || "Following",
          value: String(followingValue),
          raw_value: safeNumber(gs.following?.value),
          change: followingChange.change,
          trend: followingChange.trend,
          period: periodLabel,
        },
        engagement: {
          title: gs.engagement?.title || "Engagement",
          value: String(engagementValue),
          raw_value: safeNumber(gs.engagement?.value),
          change: engagementChange.change,
          trend: engagementChange.trend,
          period: periodLabel,
        },
        // Backward-compatible fields so existing UI still renders something if needed
        active_members: {
          value: String(followersValue),
          raw_value: safeNumber(gs.followers?.value),
          change: followersChange.change,
          trend: followersChange.trend,
          period: periodLabel,
        },
        growth_rate: {
          value: String(followingValue),
          raw_value: safeNumber(gs.following?.value),
          change: followingChange.change,
          trend: followingChange.trend,
          period: periodLabel,
        },
      },
      // Suggested actions
      suggested_actions: Array.isArray(data.suggested_actions)
        ? data.suggested_actions.map((a: any) => ({
            action: a?.title || a?.action || "Suggested Action",
            type: a?.action_type || a?.type || "general",
            description: a?.description || "",
            priority: a?.priority || "medium",
            reason: a?.reason || a?.metrics_context,
          }))
        : [],
      // Recent activity: normalize object or array to a flat array
      recent_activity: Array.isArray(data.recent_activity)
        ? data.recent_activity.map((r: any) => ({
            icon: r?.icon || "📈",
            title: r?.title || r?.description || "Recent activity",
            time: r?.time || r?.category || periodLabel,
          }))
        : Object.keys(data.recent_activity || {}).map((key) => {
            const item = data.recent_activity[key];
            return {
              icon:
                key.includes("tweet") || key.includes("post")
                  ? "💬"
                  : key.includes("follow")
                  ? "👥"
                  : "📈",
              title: item?.description || `${key}: ${item?.value ?? ""}`,
              time: item?.category || periodLabel,
            };
          }),
      quick_actions: [
        {
          type: "announce",
          title: "Send Announcement",
          description: "Broadcast important news to your community",
        },
        {
          type: "poll_ama",
          title: "Create Poll",
          description: "Engage your community with interactive polls",
        },
        {
          type: "campaign",
          title: "Start Campaign",
          description: "Launch a community engagement campaign",
        },
        {
          type: "reward",
          title: "Reward Users",
          description: "Recognize active community members",
        },
        {
          type: "reactivate",
          title: "Re-engage Users",
          description: "Reach out to inactive community members",
        },
      ],
      channel_health: [
        {
          platform: "Twitter",
          engagement:
            ch?.engagement_rate?.formatted ||
            toPercentString(engagementRate * 100),
          sentiment,
          new_joiners: String(newFollowers),
          health_score: computeHealthScore(engagementRate, sentiment),
        },
      ],
      last_updated: new Date().toISOString(),
      status: "✅ Calculated",
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      identifier,
      account_id,
      start_date,
      end_date,
    }: {
      identifier?: string;
      account_id?: string;
      start_date?: string;
      end_date?: string;
    } = body;

    // Accept either identifier or account_id
    const userIdentifier = identifier || account_id;
    if (!userIdentifier) {
      return NextResponse.json(
        { error: "identifier or account_id is required for Twitter dashboard" },
        { status: 400 }
      );
    }

    // Default to a 7d window if not provided
    const today = new Date();
    const defaultEnd = today.toISOString().split("T")[0];
    const start =
      start_date ||
      new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
    const end = end_date || defaultEnd;

    const apiKey =
      process.env.TWITTER_ANALYTICS_API_KEY ||
      "twitter-analytics-secure-key-2025";
    const baseUrl =
      process.env.TWITTER_DASHBOARD_BASE_URL ||
      "https://dashboard.grovio.ai/twitter_dashboard";
    const url = `${baseUrl}/user/${encodeURIComponent(
      userIdentifier
    )}/main_dashboard?start_date=${start}&end_date=${end}`;

    const started = Date.now();
    const response = await fetch(url, {
      method: "GET",
      headers: {
        "X-API-Key": apiKey,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const text = await response.text();
      return NextResponse.json(
        {
          error: `Twitter dashboard upstream error (${response.status})`,
          details: text?.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const upstream = await response.json();
    const periodLabel = `${start}→${end}`;
    const transformed = transformTwitterDashboard(upstream, periodLabel);
    const duration = (Date.now() - started) / 1000;

    return NextResponse.json({
      success: true,
      data: transformed,
      identifier: userIdentifier,
      timestamp: new Date().toISOString(),
      execution_time: duration,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch Twitter dashboard",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
