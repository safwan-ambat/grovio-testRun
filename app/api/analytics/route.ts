import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import * as crypto from "crypto";

import TokenEncoder from "../moderation/token";

// Use the standardized TokenEncoder from moderation/token

export async function POST(request: NextRequest) {
  try {
    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Generate a new token for this request using userId
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity
    const token = encoder.encodeToken(userId, validitySeconds);

    const body = await request.json();

    console.log("Analytics API - Received request:", body);
    console.log("Analytics API - Using User ID:", userId);

    // Get server_id from request
    let serverId = body.server_id;

    // Find organization by external org ID to get their g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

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
            "Analytics API - Using organization's Discord server:",
            serverId
          );
        }
      }
    }

    // Prepare request body for Grovio API
    const requestBody = {
      server_id: serverId,
    };

    console.log("Analytics API - Sending to Grovio API:", {
      url: "https://agents.grovio.ai/agent_dashboard/dashboard/analytics",
      // url: "http://localhost:3002/agent_dashboard/dashboard/analytics",
      body: requestBody,
    });

    // Call Grovio Analytics API
    const response = await fetch(
      "https://agents.grovio.ai/agent_dashboard/dashboard/analytics",
      // "http://localhost:3002/agent_dashboard/dashboard/analytics",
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
      console.error("Grovio Analytics API error:", errorText);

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
        `Grovio Analytics API error (${response.status}): ${errorDetail}`
      );
    }

    const data = await response.json();
    console.log("Analytics API - Grovio API response received successfully");

    // Check if the API returned an error
    if (data.success === false || data.error) {
      console.error("Grovio Analytics API returned error:", data.error);
      return NextResponse.json(
        {
          success: false,
          error: data.error || "The analytics service encountered an error",
          details: "The Grovio API returned an error response",
        },
        { status: 500 }
      );
    }

    // Return the analytics data
    return NextResponse.json({
      success: true,
      data: data,
      server_id: serverId,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Analytics API error:", error);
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
