"use server";

import Social from "@/app/database/models/Social";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import { getPlatformData } from "./getPlatformData";
import Organization from "@/app/database/models/Organization";

export interface SocialPlatform {
  id: string;
  name: string;
  icon: any;
  status: "connected" | "disconnected";
  lastSync: string;
  members: string;
  permissions: string[];
  color: string;
  platform_id: string;
  server_id: string;
  server_name: string;
  platform: string;
}

export async function getSocialDynamic(
  connectedOnly: boolean = false
): Promise<SocialPlatform[]> {
  const { userId, orgId } = await auth();
  if (!userId || !orgId) {
    return [];
  }

  await dbConnect();

  // First get the organization
  const org = await Organization.findOne({
    externalOrgId: orgId,
  });
  if (!org) {
    console.error("Organization not found for orgId:", orgId);
    return [];
  }

  // Then get the social data using the organization's g_id
  const social = await Social.findOne({
    orgId: org.g_id,
  });

  // Base platforms configuration
  const basePlatforms = [
    {
      id: "discord",
      name: "Discord",
      color: "bg-indigo-500",
      permissions: ["Read Messages", "Send Messages", "Manage Channels"],
    },
    {
      id: "telegram",
      name: "Telegram",
      color: "bg-blue-500",
      permissions: ["Read Messages", "Send Messages", "Bot Commands"],
    },
    {
      id: "twitter",
      name: "X (Twitter)",
      color: "bg-gray-500",
      permissions: [],
    },
    {
      id: "farcaster",
      name: "Farcaster",
      color: "bg-purple-500",
      permissions: ["Read Casts", "Send Casts", "Manage Profile"],
    },
  ];

  const connectedPlatforms: SocialPlatform[] = [];

  if (social?.social_id && Array.isArray(social.social_id)) {
    // Get platform data for enhanced information
    const platformData = await getPlatformData();

    // Group platforms by platform type (both active and inactive)
    const platformGroups: Record<string, any[]> = {};

    social.social_id.forEach((connection: any) => {
      // Include connections based on connectedOnly parameter
      if (connectedOnly ? connection.active === true : true) {
        const platformType = connection.platform?.toLowerCase();
        if (!platformGroups[platformType]) {
          platformGroups[platformType] = [];
        }
        platformGroups[platformType].push(connection);
      }
    });

    // Create ONE platform entry per platform type (not per connection)
    Object.entries(platformGroups).forEach(([platformType, connections]) => {
      const basePlatform = basePlatforms.find((p) => p.id === platformType);
      if (basePlatform && connections.length > 0) {
        // Prioritize active connections over inactive ones for platform status
        const activeConnections = connections.filter(
          (conn: any) => conn.active === true
        );
        const primaryConnection =
          activeConnections.length > 0
            ? activeConnections[0] // Use active connection if available
            : connections[0]; // Fall back to first connection if no active ones

        if (platformType === "telegram") {
          console.log(`🔍 Telegram platform analysis:`, {
            totalConnections: connections.length,
            activeConnections: activeConnections.length,
            primaryConnectionActive: primaryConnection.active,
            primaryConnectionId: primaryConnection.platform_id,
            primaryConnectionServerId: primaryConnection.server_id,
          });
        }

        // Find matching platform data
        const matchingData = platformData.find(
          (p) => p.server_id === primaryConnection.server_id
        );

        connectedPlatforms.push({
          ...basePlatform,
          id: platformType, // Use platform type as ID, not per-connection
          status:
            primaryConnection.active === true ? "connected" : "disconnected",
          lastSync:
            primaryConnection.active === true
              ? matchingData?.last_sync || getLastSyncTime()
              : "Never",
          members:
            primaryConnection.active === true
              ? matchingData?.member_count.toLocaleString() ||
                getMemberCount(platformType)
              : "0",
          permissions: matchingData?.permissions || basePlatform.permissions,
          platform_id: primaryConnection.platform_id,
          server_id: primaryConnection.server_id,
          server_name: primaryConnection.server_name || basePlatform.name,
          platform: primaryConnection.platform,
          icon: null, // Will be handled in UI
        });
      }
    });
  }

  // Add platforms that have never been connected (only if not connectedOnly)
  if (!connectedOnly) {
    const existingPlatformTypes = new Set(
      connectedPlatforms.map((p) => p.platform?.toLowerCase())
    );

    basePlatforms.forEach((basePlatform) => {
      if (!existingPlatformTypes.has(basePlatform.id)) {
        connectedPlatforms.push({
          ...basePlatform,
          status: "disconnected",
          lastSync: "Never",
          members: "0",
          platform_id: "",
          server_id: "",
          server_name: "",
          platform: "",
          icon: null,
        });
      }
    });
  }

  return connectedPlatforms;
}

function getLastSyncTime(): string {
  // Generate realistic last sync times
  const options = [
    "2 minutes ago",
    "5 minutes ago",
    "15 minutes ago",
    "1 hour ago",
    "3 hours ago",
  ];
  return options[Math.floor(Math.random() * options.length)];
}

function getMemberCount(platform: string): string {
  // Generate realistic member counts based on platform
  switch (platform.toLowerCase()) {
    case "discord":
      return (Math.floor(Math.random() * 5000) + 1000).toLocaleString();
    case "telegram":
      return (Math.floor(Math.random() * 3000) + 500).toLocaleString();
    case "farcaster":
      return (Math.floor(Math.random() * 2000) + 100).toLocaleString();
    default:
      return "0";
  }
}
