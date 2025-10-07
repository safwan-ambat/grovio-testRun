import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import TokenEncoder from "../moderation/token";

// Use the standardized TokenEncoder from moderation/token

export async function POST(request: NextRequest) {
  try {
    // Support internal scheduler bypass
    const internalSecret =
      process.env.INTERNAL_SCHEDULER_SECRET || "internal_scheduler_secret_2024";
    const providedSecret = request.headers.get("x-internal-secret");

    let userId: string | null | undefined;
    let orgId: string | null | undefined;

    if (providedSecret && providedSecret === internalSecret) {
      const bodyClone = await request
        .clone()
        .json()
        .catch(() => ({}));
      userId = "internal-scheduler";
      orgId = bodyClone?.org_gid || null;
    } else {
      // Get the current user from Clerk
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

    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity
    // Use organization.g_id for Grovio API calls
    const token = encoder.encodeToken(organization.g_id, validitySeconds);

    const body = await request.json();

    console.log("Dashboard API - Received request:", body);
    console.log("Dashboard API - Using User ID:", userId);

    // Get server_id from request
    let serverId = body.server_id;
    let platform = body.platform;

    // If no server_id provided, try to get organization's Discord server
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
            "Dashboard API - Using organization's Discord server:",
            serverId
          );
        }
      }
    }

    // Prepare request body for Grovio API
    const requestBody = {
      server_id: serverId,
    };

    console.log("Dashboard API - Sending to Grovio API:", {
      url: "https://agents.grovio.ai/dashboard/dashboard/main",
      body: requestBody,
    });

    // Call Grovio Dashboard API

    const response = await fetch(
      "https://agents.grovio.ai/dashboard/dashboard/main",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          Accept: "application/json",
        },
        body: JSON.stringify(requestBody),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Grovio Dashboard API error:", errorText);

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

      throw new Error(
        `Grovio Dashboard API error (${response.status}): ${errorDetail}`
      );
    }

    const data = await response.json();
    console.log("Dashboard API - Grovio API response received successfully");

    // Check if the API returned an error
    if (data.success === false || data.error) {
      console.error("Grovio Dashboard API returned error:", data.error);
      return NextResponse.json(
        {
          success: false,
          error: data.error || "The dashboard service encountered an error",
          details: "The Grovio API returned an error response",
        },
        { status: 500 }
      );
    }

    // Transform the API response to match dashboard format
    const transformedData = transformApiResponseToDashboard(data);

    // Return the dashboard data
    return NextResponse.json({
      success: true,
      data: transformedData,
      server_id: serverId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Dashboard API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch dashboard data",
        details: error instanceof Error ? error.message : "Unknown error",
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

// Transform the main dashboard API response to match expected format
function transformApiResponseToDashboard(apiData: any) {
  const mainDashboard = apiData?.main_dashboard || {};
  const growthSnapshot = mainDashboard.growth_snapshot || {};
  const criticalAlerts = mainDashboard.critical_alerts || [];
  const suggestedActions = mainDashboard.suggested_actions || [];
  const recentActivity = mainDashboard.recent_activity || {};
  const channelHealth = mainDashboard.channel_health || {};

  return {
    main_dashboard: {
      growth_snapshot: {
        active_members: {
          value: extractValue(growthSnapshot.active_members).toString(),
          change: growthSnapshot.growth_rate
            ? `${growthSnapshot.growth_rate > 0 ? "+" : ""}${safeToFixed(
                growthSnapshot.growth_rate
              )}%`
            : "+0%",
          trend: growthSnapshot.growth_rate >= 0 ? "up" : "down",
          raw_value: extractValue(growthSnapshot.active_members),
          period: `${growthSnapshot.period_days || 7}d`,
        },
        growth_rate: {
          value: `${safeToFixed(growthSnapshot.growth_rate)}%`,
          change: growthSnapshot.growth_rate
            ? `${growthSnapshot.growth_rate > 0 ? "+" : ""}${safeToFixed(
                growthSnapshot.growth_rate
              )}%`
            : "+0%",
          trend: growthSnapshot.growth_rate >= 0 ? "up" : "down",
          raw_value: extractValue(growthSnapshot.growth_rate),
          period: `${growthSnapshot.period_days || 7}d`,
        },
        engagement: {
          value: `${safeToFixed(growthSnapshot.engagement_rate)}%`,
          change: growthSnapshot.engagement_rate
            ? `${growthSnapshot.engagement_rate > 0 ? "+" : ""}${safeToFixed(
                growthSnapshot.engagement_rate
              )}%`
            : "+0%",
          trend: growthSnapshot.engagement_rate >= 0 ? "up" : "down",
          raw_value: extractValue(growthSnapshot.engagement_rate),
          period: `${growthSnapshot.period_days || 7}d`,
        },
      },
      critical_alerts: {
        alerts: Array.isArray(criticalAlerts) ? criticalAlerts : [],
        count: Array.isArray(criticalAlerts) ? criticalAlerts.length : 0,
        current_page: "dashboard",
      },
      suggested_actions: Array.isArray(suggestedActions)
        ? suggestedActions
        : [
            {
              action: "Analyze engagement patterns",
              priority: "medium",
              type: "engagement_analysis",
              description:
                "Review your community engagement patterns to identify opportunities for improvement",
              potential: "+10% engagement",
            },
            {
              action: "Monitor active discussions",
              priority: "low",
              type: "discussion_monitoring",
              description:
                "Keep track of trending discussions and participate actively",
              potential: "+5% activity",
            },
          ],
      recent_activity: Array.isArray(recentActivity.messages_per_day)
        ? recentActivity.messages_per_day.map(
            (activity: any, index: number) => ({
              icon: "💬",
              title: activity.title || `Activity ${index + 1}`,
              time: activity.time || "Recent",
              type: "message",
            })
          )
        : [
            {
              icon: "💬",
              title: `${extractValue(
                growthSnapshot.total_messages
              )} messages in ${growthSnapshot.period_days || 7} days`,
              time: "Recent activity",
              type: "message",
            },
            {
              icon: "👥",
              title: `${extractValue(
                growthSnapshot.active_members
              )} active members`,
              time: "Community growth",
              type: "growth",
            },
            {
              icon: "📈",
              title: `${safeToFixed(
                growthSnapshot.engagement_rate
              )}% engagement rate`,
              time: "Engagement metrics",
              type: "engagement",
            },
          ],
      channel_health: Array.isArray(channelHealth.total_channels_analyzed)
        ? channelHealth.total_channels_analyzed.map(
            (channel: any, index: number) => ({
              platform: channel.platform || "Discord",
              engagement:
                channel.engagement ||
                `${safeToFixed(growthSnapshot.engagement_rate)}%`,
              sentiment: channel.sentiment || "positive",
              new_joiners: channel.new_joiners || "0",
              health_score:
                channel.health_score ||
                extractValue(channelHealth.engagement_score) * 100,
            })
          )
        : [
            {
              platform: "Discord",
              engagement: `${safeToFixed(growthSnapshot.engagement_rate)}%`,
              sentiment: "positive",
              new_joiners: "0",
              health_score: extractValue(channelHealth.engagement_score) * 100,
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
      last_updated: new Date().toISOString(),
      status: "✅ Calculated",
    },
  };
}
