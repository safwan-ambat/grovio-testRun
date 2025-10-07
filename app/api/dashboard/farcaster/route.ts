import { NextRequest, NextResponse } from "next/server";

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

function formatChange(growth: any): {
  change: string;
  trend: "up" | "down" | "neutral";
} {
  if (growth === null || growth === undefined) {
    return { change: "+0.0%", trend: "neutral" };
  }
  const num = Number(growth);
  if (isNaN(num) || num === 0) return { change: "+0.0%", trend: "neutral" };
  return {
    change: `${num > 0 ? "+" : ""}${num.toFixed(1)}%`,
    trend: num > 0 ? "up" : "down",
  };
}

function transformFarcasterMainDashboard(upstream: any) {
  // Upstream (main_dashboard) shape from the actual API response
  const data = upstream?.data || {};
  const growthSnapshot = data.growth_snapshot || {};
  const period = upstream?.timeframe || "7d";

  // Extract values directly from growth_snapshot
  const followersValue = safeNumber(growthSnapshot.followers?.value, 0);
  const followersGrowth = safeNumber(growthSnapshot.followers?.growth, 0);
  const followersChange = formatChange(followersGrowth);

  const followingValue = safeNumber(growthSnapshot.following?.value, 0);
  const followingGrowth = safeNumber(growthSnapshot.following?.growth, 0);
  const followingChange = formatChange(followingGrowth);

  const engagementValue = safeNumber(growthSnapshot.engagement?.value, 0);
  const engagementGrowth = safeNumber(growthSnapshot.engagement?.growth, 0);
  const engagementChange = formatChange(engagementGrowth);

  // Calculate engagement rate (simplified - using engagement value as base)
  const engagementRate = engagementValue > 0 ? 0.1 : 0; // Default to 10% if there's engagement

  return {
    main_dashboard: {
      growth_snapshot: {
        followers: {
          title: "Followers",
          value: String(followersValue),
          raw_value: followersValue,
          change: followersChange.change,
          trend: followersChange.trend,
          period,
        },
        following: {
          title: "Following",
          value: String(followingValue),
          raw_value: followingValue,
          change: followingChange.change,
          trend: followingChange.trend,
          period,
        },
        engagement: {
          title: "Engagement",
          value: String(engagementValue),
          raw_value: engagementValue,
          change: engagementChange.change,
          trend: engagementChange.trend,
          period,
        },
      },
      suggested_actions: data.suggested_actions || [],
      recent_activity: data.recent_activity || [],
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
      ],
      channel_health: [
        {
          platform: "Farcaster",
          engagement:
            data.channel_health?.engagement ||
            toPercentString(engagementRate * 100),
          sentiment: data.channel_health?.sentiment || "neutral",
          new_joiners: String(data.channel_health?.new_joiners || 0),
          health_score: Math.round(
            Math.min(100, Math.max(0, engagementRate * 100)) || 0
          ),
        },
      ],
      performance_analysis:
        data.performance_analysis?.performance_analysis || {},
      content_suggestions: data.content_suggestions?.content_suggestions || {},
      behavior_matrix: data.behavior_matrix?.behavior_matrix || {},
      last_updated: new Date().toISOString(),
      status: "✅ Calculated",
    },
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json().catch(() => ({}));
    const {
      fid,
      identifier,
      days,
    }: { fid?: string | number; identifier?: string; days?: number } = body;

    // Prefer explicit fid, else use identifier if numeric-like, else fallback demo fid
    let farcasterFid: string = String(
      fid || (identifier && /\d+/.test(identifier) ? identifier : "12142")
    );

    const numDays = Number(days) || 7;

    const baseUrl =
      process.env.FARCASTER_DASHBOARD_BASE_URL ||
      "https://dashboard.grovio.ai/farcaster_dashboard";

    const mainDashboardUrl = `${baseUrl}/main_dashboard?fid=${encodeURIComponent(
      farcasterFid
    )}&days=${numDays}`;
    const performanceUrl = `${baseUrl}/performance?fid=${encodeURIComponent(
      farcasterFid
    )}&days=${numDays}&include_ai=true`;

    const started = Date.now();

    // Fetch from both endpoints in parallel
    const [mainDashboardResponse, performanceResponse] = await Promise.all([
      fetch(mainDashboardUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }),
      fetch(performanceUrl, {
        method: "GET",
        headers: {
          Accept: "application/json",
        },
      }),
    ]);

    if (!mainDashboardResponse.ok) {
      const text = await mainDashboardResponse.text();
      return NextResponse.json(
        {
          error: `Farcaster main dashboard upstream error (${mainDashboardResponse.status})`,
          details: text?.slice(0, 500),
        },
        { status: 502 }
      );
    }

    if (!performanceResponse.ok) {
      const text = await performanceResponse.text();
      return NextResponse.json(
        {
          error: `Farcaster performance upstream error (${performanceResponse.status})`,
          details: text?.slice(0, 500),
        },
        { status: 502 }
      );
    }

    const mainDashboardData = await mainDashboardResponse.json();
    const performanceData = await performanceResponse.json();

    // Combine the data from both endpoints
    const combinedData = {
      ...mainDashboardData,
      data: {
        ...mainDashboardData.data,
        performance_analysis: performanceData.data?.performance_analysis || {},
        content_suggestions: performanceData.data?.content_suggestions || {},
        behavior_matrix: performanceData.data?.behavior_matrix || {},
      },
    };

    const transformed = transformFarcasterMainDashboard(combinedData);
    const duration = (Date.now() - started) / 1000;

    return NextResponse.json({
      success: true,
      data: transformed,
      fid: farcasterFid,
      timestamp: new Date().toISOString(),
      execution_time: duration,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch Farcaster dashboard",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
