"use server";

import { auth } from "@clerk/nextjs/server";
import Social from "@/app/database/models/Social";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";

export interface PlatformData {
  platform_id: string;
  server_id: string;
  server_name: string;
  platform: string;
  member_count: number;
  activity_level: "high" | "medium" | "low";
  last_sync: string;
  is_active: boolean;
  permissions: string[];
}

export async function getPlatformData(
  serverId?: string
): Promise<PlatformData[]> {
  try {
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

    if (!social?.social_id || !Array.isArray(social.social_id)) {
      return [];
    }

    const platformsData: PlatformData[] = [];

    for (const connection of social.social_id) {
      // If serverId is specified, only return data for that server
      if (serverId && connection.server_id !== serverId) {
        continue;
      }

      const platformData: PlatformData = {
        platform_id: connection.platform_id,
        server_id: connection.server_id,
        server_name: connection.server_name || "Unknown",
        platform: connection.platform,
        member_count: await getMemberCount(
          connection.platform,
          connection.server_id
        ),
        activity_level: getActivityLevel(connection.platform),
        last_sync: getLastSyncTime(),
        is_active: true,
        permissions: getPlatformPermissions(connection.platform),
      };

      platformsData.push(platformData);
    }

    return platformsData;
  } catch (error) {
    console.error("Error in getPlatformData:", error);
    return [];
  }
}

async function getMemberCount(
  platform: string,
  serverId: string
): Promise<number> {
  // In a real implementation, you would call the respective platform APIs
  // For now, we'll return realistic mock data based on platform type

  try {
    switch (platform.toLowerCase()) {
      case "discord":
        // For Discord, you would use Discord API to get server member count
        return Math.floor(Math.random() * 5000) + 1000;

      case "telegram":
        // For Telegram, you would use Telegram Bot API
        return Math.floor(Math.random() * 3000) + 500;

      case "twitter":
        // For Twitter, you would use Twitter API v2
        return Math.floor(Math.random() * 10000) + 2000;

      case "farcaster":
        // For Farcaster, you would use Farcaster API
        return Math.floor(Math.random() * 5000) + 1000;

      default:
        return 0;
    }
  } catch (error) {
    console.error(`Error fetching member count for ${platform}:`, error);
    return 0;
  }
}

function getActivityLevel(platform: string): "high" | "medium" | "low" {
  // Simulate activity level based on platform characteristics
  const activityLevels: ("high" | "medium" | "low")[] = [
    "high",
    "medium",
    "low",
  ];

  switch (platform.toLowerCase()) {
    case "discord":
      // Discord tends to have higher activity
      return activityLevels[Math.floor(Math.random() * 2)]; // high or medium

    case "telegram":
      // Telegram has varied activity
      return activityLevels[Math.floor(Math.random() * 3)];

    case "twitter":
      // Twitter can have high activity
      return activityLevels[Math.floor(Math.random() * 2)]; // high or medium

    case "farcaster":
      // Farcaster tends to have medium to high activity
      return activityLevels[Math.floor(Math.random() * 2)]; // high or medium

    default:
      return "low";
  }
}

function getLastSyncTime(): string {
  // Generate realistic sync times
  const now = new Date();
  const minutesAgo = Math.floor(Math.random() * 60) + 1;
  const syncTime = new Date(now.getTime() - minutesAgo * 60000);

  if (minutesAgo < 5) {
    return `${minutesAgo} minute${minutesAgo === 1 ? "" : "s"} ago`;
  } else if (minutesAgo < 60) {
    return `${minutesAgo} minutes ago`;
  } else {
    const hoursAgo = Math.floor(minutesAgo / 60);
    return `${hoursAgo} hour${hoursAgo === 1 ? "" : "s"} ago`;
  }
}

function getPlatformPermissions(platform: string): string[] {
  switch (platform.toLowerCase()) {
    case "discord":
      return [
        "Read Messages",
        "Send Messages",
        "Manage Channels",
        "View Analytics",
      ];

    case "telegram":
      return [
        "Read Messages",
        "Send Messages",
        "Bot Commands",
        "View Statistics",
      ];

    case "twitter":
      return ["Read Tweets", "Post Tweets", "View Analytics", "Manage Lists"];

    case "farcaster":
      return ["Read Casts", "Send Casts", "View Analytics", "Manage Profile"];

    case "website":
      return ["Read Analytics", "Track Events", "View Reports"];

    default:
      return [];
  }
}

export async function getChannelsByPlatform(
  platform: string
): Promise<string[]> {
  try {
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

    if (!social?.social_id || !Array.isArray(social.social_id)) {
      return [];
    }

    // Filter connections by platform and return server IDs
    return social.social_id
      .filter(
        (connection: any) =>
          connection.platform?.toLowerCase() === platform.toLowerCase()
      )
      .map((connection: any) => connection.server_id);
  } catch (error) {
    console.error("Error in getChannelsByPlatform:", error);
    return [];
  }
}
