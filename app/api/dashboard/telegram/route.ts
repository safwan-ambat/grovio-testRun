import { NextRequest, NextResponse } from "next/server";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { chat_id, server_id, days = 7 } = body;

    console.log("Telegram Dashboard API - Received request:", {
      chat_id,
      server_id,
      days,
    });

    // Use chat_id or server_id as the identifier for Telegram
    const telegramChatId = chat_id || server_id;

    if (!telegramChatId) {
      return NextResponse.json(
        { error: "chat_id or server_id is required for Telegram dashboard" },
        { status: 400 }
      );
    }

    // Call the same Telegram dashboard URL as analytics page
    const telegramApiUrl = `https://dashboard.grovio.ai/telegram_dashboard/analytics/direct?chat_id=${telegramChatId}&days=${days}`;

    // const telegramApiUrl = `http://localhost:3600/analytics/direct?chat_id=${telegramChatId}&days=${days}`;
    console.log("Calling Telegram API at:", telegramApiUrl);

    const response = await fetch(telegramApiUrl, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Telegram API error:", errorText);
      throw new Error(`Telegram API error (${response.status}): ${errorText}`);
    }

    const data = await response.json();
    console.log("Telegram Dashboard API - Response received successfully");

    // Transform the Telegram API response to match dashboard format
    const transformedData = transformTelegramDataToDashboard(data);

    return NextResponse.json({
      success: true,
      data: transformedData,
      chat_id: telegramChatId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Error in Telegram dashboard API:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      },
      { status: 500 }
    );
  }
}

// Helper function to safely convert values to numbers and format them
function safeToFixed(value: any, decimals: number = 1): string {
  const num = Number(value);
  return isNaN(num) ? "0" : num.toFixed(decimals);
}

// Helper function to extract numeric value from object or primitive
function extractValue(value: any): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value) || 0;
  if (typeof value === "object" && value.current !== undefined)
    return Number(value.current) || 0;
  return Number(value) || 0;
}

// Transform Telegram API response to match dashboard expected format
function transformTelegramDataToDashboard(telegramData: any) {
  // 1) Handle "dashboard"-style payload (top-level growth_snapshot, recent_activity, suggested_actions, channel_health)
  if (
    telegramData?.endpoint_type === "dashboard" ||
    telegramData?.growth_snapshot
  ) {
    const gs = telegramData.growth_snapshot || {};
    const ra = telegramData.recent_activity || {};
    const sa = Array.isArray(telegramData.suggested_actions)
      ? telegramData.suggested_actions
      : [];
    const ch = telegramData.channel_health || {};

    // Normalize growth snapshot
    const activeMembers = gs.active_members || {};
    const growthRate = gs.growth_rate || {};
    const engagement = gs.engagement || {};

    // Normalize recent activity (object of keyed metrics -> array)
    const recentActivityArray = Object.keys(ra).map((key) => {
      const item = ra[key] || {};
      return {
        icon:
          key === "messages_sent_7d"
            ? "📈"
            : key === "active_users_participated"
            ? "👥"
            : "💬",
        title: item.description || `${key}: ${item.value}`,
        time: item.category || "Recent activity",
      };
    });

    // Normalize suggested actions (map title -> action for UI)
    const suggestedActions = sa.map((item: any) => ({
      action: item.title || item.id || "Suggested Action",
      type: item.action_type || "general",
      description: item.description || "",
      priority: item.priority || "low",
      reason: item.reason,
      metrics_context: item.metrics_context,
    }));

    // Normalize channel health (single object -> array)
    const channelHealthArray = [
      {
        platform: "Telegram",
        engagement: ch?.engagement?.value || "0%",
        sentiment: ch?.sentiment?.value || ch?.sentiment || "neutral",
        new_joiners: (
          ch?.new_joiners?.value ??
          ch?.new_joiners ??
          0
        ).toString(),
        health_score: Math.round(ch?.engagement?.numeric_value ?? 0),
      },
    ];

    return {
      main_dashboard: {
        growth_snapshot: {
          active_members: {
            value: String(activeMembers.value ?? 0),
            change:
              typeof activeMembers.display_growth === "string"
                ? activeMembers.display_growth
                : `${activeMembers.growth_rate > 0 ? "+" : ""}${safeToFixed(
                    activeMembers.growth_rate
                  )}%`,
            trend: activeMembers.growth_direction || "up",
            raw_value: Number(activeMembers.value ?? 0),
            period: activeMembers.period || "24h",
          },
          growth_rate: {
            value:
              typeof growthRate.value === "string"
                ? growthRate.value
                : `${safeToFixed(growthRate.value)}%`,
            change:
              typeof growthRate.display_growth === "string"
                ? growthRate.display_growth
                : `${growthRate.growth_rate > 0 ? "+" : ""}${safeToFixed(
                    growthRate.growth_rate
                  )}%`,
            trend: growthRate.growth_direction || "up",
            raw_value: Number(growthRate.growth_rate ?? 0),
            period: growthRate.period || "7d",
          },
          engagement: {
            value: String(engagement.value ?? 0),
            change:
              typeof engagement.display_growth === "string"
                ? engagement.display_growth
                : `${engagement.growth_rate > 0 ? "+" : ""}${safeToFixed(
                    engagement.growth_rate
                  )}%`,
            trend: engagement.growth_direction || "up",
            raw_value: Number(engagement.value ?? 0),
            period: engagement.period || "7d",
          },
        },
        critical_alerts: {
          count: 0,
          alerts: [],
        },
        suggested_actions: suggestedActions,
        recent_activity: recentActivityArray,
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
        channel_health: channelHealthArray,
      },
    };
  }

  // 2) Fallback to "direct" analytics shape
  const analytics = telegramData?.analytics || {};
  const coreMetrics = analytics.core_metrics || {};
  // Prefer direct metrics if available
  const activeUsersMetric =
    coreMetrics.active_users ||
    coreMetrics.daily_active_users ||
    coreMetrics.unique_senders ||
    {};
  const avgMessagesPerUserMetric = coreMetrics.avg_messages_per_user || {};
  const messageVelocityMetric = coreMetrics.message_velocity || {};
  const totalMessagesMetric = coreMetrics.total_messages || {};

  return {
    main_dashboard: {
      growth_snapshot: {
        active_members: {
          value: (typeof activeUsersMetric.current !== "undefined"
            ? activeUsersMetric.current
            : extractValue(activeUsersMetric)
          ).toString(),
          change:
            typeof activeUsersMetric.growth_rate !== "undefined"
              ? `${activeUsersMetric.growth_rate > 0 ? "+" : ""}${safeToFixed(
                  activeUsersMetric.growth_rate
                )}%`
              : "+0%",
          trend: activeUsersMetric.growth_direction || "up",
          raw_value:
            typeof activeUsersMetric.current !== "undefined"
              ? Number(activeUsersMetric.current)
              : extractValue(activeUsersMetric),
          period: "7d",
        },
        growth_rate: {
          value:
            typeof activeUsersMetric.growth_rate !== "undefined"
              ? `${safeToFixed(activeUsersMetric.growth_rate)}%`
              : "0%",
          change:
            typeof activeUsersMetric.growth_rate !== "undefined"
              ? `${activeUsersMetric.growth_rate > 0 ? "+" : ""}${safeToFixed(
                  activeUsersMetric.growth_rate
                )}%`
              : "+0%",
          trend: activeUsersMetric.growth_direction || "up",
          raw_value: Number(activeUsersMetric.growth_rate || 0),
          period: "7d",
        },
        engagement: {
          value: safeToFixed(
            typeof avgMessagesPerUserMetric.current !== "undefined"
              ? avgMessagesPerUserMetric.current
              : extractValue(avgMessagesPerUserMetric)
          ),
          change:
            typeof avgMessagesPerUserMetric.growth_rate !== "undefined"
              ? `${
                  avgMessagesPerUserMetric.growth_rate > 0 ? "+" : ""
                }${safeToFixed(avgMessagesPerUserMetric.growth_rate)}%`
              : "+0%",
          trend: avgMessagesPerUserMetric.growth_direction || "up",
          raw_value:
            typeof avgMessagesPerUserMetric.current !== "undefined"
              ? Number(avgMessagesPerUserMetric.current)
              : extractValue(avgMessagesPerUserMetric),
          period: "7d",
        },
      },
      critical_alerts: {
        count: 0,
        alerts: [],
      },
      suggested_actions: [
        {
          action: "Boost Engagement",
          type: "engagement_boost",
          description:
            "Consider posting more interactive content based on your current engagement patterns",
          potential: `+${Math.round(
            extractValue(coreMetrics.message_velocity) * 0.1
          )} messages/day`,
          priority: "medium",
        },
        {
          action: "Content Optimization",
          type: "content_optimization",
          description:
            "Analyze your top-performing content types and create similar posts",
          potential: "+15% engagement",
          priority: "high",
        },
        {
          action: "Community Growth",
          type: "community_growth",
          description:
            "Leverage your active members to invite new participants",
          potential: `+${Math.round(
            extractValue(coreMetrics.daily_active_users) * 0.2
          )} members`,
          priority: "medium",
        },
      ],
      recent_activity: [
        {
          icon: "📈",
          title: `${extractValue(
            typeof totalMessagesMetric.current !== "undefined"
              ? totalMessagesMetric.current
              : totalMessagesMetric
          )} messages sent in the last ${
            telegramData?.period?.days_analyzed || 7
          } days`,
          time: "Recent activity",
        },
        {
          icon: "💬",
          title: `${extractValue(
            (coreMetrics.unique_senders &&
              (coreMetrics.unique_senders.current ??
                coreMetrics.unique_senders)) ||
              activeUsersMetric.current ||
              activeUsersMetric
          )} active users participated`,
          time: "User engagement",
        },
        {
          icon: "🚀",
          title: `${safeToFixed(
            extractValue(
              typeof messageVelocityMetric.current !== "undefined"
                ? messageVelocityMetric.current
                : messageVelocityMetric
            )
          )} messages per day average`,
          time: "Activity level",
        },
      ],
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
          platform: "Telegram",
          engagement: `${Math.round(
            extractValue(coreMetrics.avg_messages_per_user) * 10
          )}%`,
          sentiment: "positive",
          new_joiners: Math.round(
            extractValue(coreMetrics.daily_active_users) * 0.2
          ).toString(),
          health_score: Math.min(
            100,
            Math.max(
              0,
              Math.round(extractValue(coreMetrics.daily_active_users) * 2)
            )
          ),
        },
      ],
    },
  };
}
