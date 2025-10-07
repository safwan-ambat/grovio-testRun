import dbConnect from "@/app/database";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";
import Organization from "@/app/database/models/Organization";

export interface TwitterMonitoringUser {
  username: string;
  twitterUserId: string;
  authorId: string;
  name: string;
  followersCount: number;
  followingCount: number;
  tweetCount: number;
  isActive: boolean;
  tweetRefreshRate: number;
  userDataRefreshRate: number;
  lastUpdate: Date;
  monitoringSince: Date;
}

export interface TwitterUserValidationResult {
  isValid: boolean;
  exists: boolean;
  userData?: any;
  error?: string;
  suggestions?: string[];
}

export class TwitterMonitoringService {
  private static readonly BOT_API_URLS = [
    process.env.NEXT_PUBLIC_TWITTER_BOT_URL ||
      "https://bots.grovio.ai/twitter_bot",
    process.env.TWITTER_BOT_FALLBACK_URL,
    "https://bots.grovio.ai/twitter_bot", // Deployed URL as fallback
  ].filter(Boolean);

  /**
   * Validate if a Twitter username exists and is accessible
   */
  static async validateTwitterUser(
    username: string,
    accessToken?: string
  ): Promise<TwitterUserValidationResult> {
    const cleanUsername = username.startsWith("@")
      ? username.slice(1)
      : username;

    // Validate username format
    if (!/^[A-Za-z0-9_]{1,15}$/.test(cleanUsername)) {
      return {
        isValid: false,
        exists: false,
        error: "Invalid username format",
        suggestions: [
          "Username must be 1-15 characters",
          "Only letters, numbers, and underscores allowed",
          "Remove any special characters except underscore",
        ],
      };
    }

    // Try direct Twitter API lookup if we have an access token
    if (accessToken) {
      try {
        const response = await fetch(
          `https://api.twitter.com/2/users/by/username/${cleanUsername}?user.fields=public_metrics,description,location,verified,verified_type`,
          {
            headers: {
              Authorization: `Bearer ${accessToken}`,
            },
          }
        );

        if (response.ok) {
          const data = await response.json();
          if (data.data) {
            return {
              isValid: true,
              exists: true,
              userData: {
                id: data.data.id,
                username: data.data.username,
                name: data.data.name,
                description: data.data.description,
                location: data.data.location,
                public_metrics: data.data.public_metrics,
                verified: data.data.verified,
                verified_type: data.data.verified_type,
              },
            };
          }
        } else if (response.status === 404) {
          return {
            isValid: true,
            exists: false,
            error: "User not found on Twitter",
            suggestions: [
              "Check if the username is spelled correctly",
              "Verify the account exists and is public",
              "The user might have changed their username",
            ],
          };
        }
      } catch (error) {
        console.error("Direct Twitter API validation failed:", error);
      }
    }

    // Fallback: Try bot APIs for validation
    for (const baseUrl of this.BOT_API_URLS) {
      try {
        const response = await fetch(`${baseUrl}/users/${cleanUsername}`, {
          method: "GET",
          headers: {
            "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.success && data.data) {
            return {
              isValid: true,
              exists: true,
              userData: data.data,
            };
          }
        }
      } catch (error) {
        console.error(`Bot API validation failed for ${baseUrl}:`, error);
        continue;
      }
    }

    return {
      isValid: true,
      exists: false,
      error: "Unable to validate user existence",
      suggestions: [
        "User might not exist or be private",
        "Check username spelling",
        "Try again later if this is a temporary issue",
      ],
    };
  }

  /**
   * Add a user to Twitter monitoring
   */
  static async addUserToMonitoring(
    userId: string,
    orgId: string,
    username: string,
    options: {
      tweetRefreshRate?: number;
      userDataRefreshRate?: number;
      forceAdd?: boolean;
      accessToken?: string;
    } = {}
  ): Promise<{
    success: boolean;
    data?: any;
    error?: string;
    suggestions?: string[];
  }> {
    try {
      await dbConnect();

      const {
        tweetRefreshRate = 30,
        userDataRefreshRate = 10080,
        forceAdd = false,
        accessToken,
      } = options;

      const cleanUsername = username.startsWith("@")
        ? username.slice(1)
        : username;

      // Get organization
      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return { success: false, error: "Organization not found" };
      }

      // Check if already monitoring
      const existing = await TwitterAuthData.findOne({
        orgId,
        organizationGId: organization.g_id,
        username: { $regex: new RegExp(`^${cleanUsername}$`, "i") },
        isActive: true,
      });

      if (existing && !forceAdd) {
        return {
          success: true,
          data: {
            username: existing.username,
            author_id: existing.authorId,
            already_monitoring: true,
            monitoring_since: existing.created_at,
          },
        };
      }

      // Validate user exists
      const validation = await this.validateTwitterUser(
        cleanUsername,
        accessToken
      );
      if (!validation.exists) {
        return {
          success: false,
          error: validation.error || "User not found",
          suggestions: validation.suggestions,
        };
      }

      // Try to register with bot APIs
      let botData: any = null;
      let lastError = "";

      for (const baseUrl of this.BOT_API_URLS) {
        try {
          const response = await fetch(`${baseUrl}/users`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
            },
            body: JSON.stringify({
              username: cleanUsername,
              tweet_refresh_rate_in_minutes: tweetRefreshRate,
              user_data_refresh_rate_in_minutes: userDataRefreshRate,
            }),
          });

          if (response.ok) {
            const responseData = await response.json();
            if (responseData.success && responseData.data?.author_id) {
              botData = responseData;
              break;
            }
            lastError = responseData.message || "Unknown error";
          } else {
            lastError = await response.text();
          }
        } catch (error: any) {
          lastError = error.message;
          continue;
        }
      }

      // If bot APIs failed but we have validation data, create monitoring entry
      if (!botData && validation.userData) {
        botData = {
          success: true,
          data: {
            username: validation.userData.username || cleanUsername,
            author_id: validation.userData.id,
            name: validation.userData.name,
            description: validation.userData.description,
            location: validation.userData.location,
            followers_count:
              validation.userData.public_metrics?.followers_count || 0,
            following_count:
              validation.userData.public_metrics?.following_count || 0,
            status_count: validation.userData.public_metrics?.tweet_count || 0,
            verified: validation.userData.verified || false,
            tweet_refresh_rate_in_minutes: tweetRefreshRate,
            user_data_refresh_rate_in_minutes: userDataRefreshRate,
          },
        };
      }

      if (!botData) {
        return {
          success: false,
          error: "Failed to register user with monitoring system",
          suggestions: [
            "User might be private or restricted",
            "Bot API might be temporarily unavailable",
            "Try again later",
          ],
        };
      }

      // Store monitoring data
      const monitoringData = {
        userId,
        orgId,
        organizationGId: organization.g_id,
        twitterUserId: botData.data.author_id,
        username: botData.data.username,
        name: botData.data.name || cleanUsername,
        followersCount: botData.data.followers_count || 0,
        followingCount: botData.data.following_count || 0,
        tweetCount: botData.data.status_count || 0,
        botApiResponse: botData,
        authorId: botData.data.author_id,
        isActive: true,
        lastTokenRefresh: new Date(),
        accessToken: accessToken || "monitoring_token_placeholder",
        tokenType: "monitoring",
      };

      if (existing) {
        await TwitterAuthData.findByIdAndUpdate(existing._id, monitoringData, {
          new: true,
        });
      } else {
        const newMonitoring = new TwitterAuthData(monitoringData);
        await newMonitoring.save();
      }

      return {
        success: true,
        data: {
          username: botData.data.username,
          author_id: botData.data.author_id,
          name: botData.data.name,
          followers_count: botData.data.followers_count || 0,
          tweet_refresh_rate_in_minutes: tweetRefreshRate,
          monitoring_started: new Date(),
        },
      };
    } catch (error: any) {
      console.error("Error adding user to monitoring:", error);
      return {
        success: false,
        error: "Internal server error",
      };
    }
  }

  /**
   * Get all monitored users for an organization
   */
  static async getMonitoredUsers(
    orgId: string
  ): Promise<TwitterMonitoringUser[]> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return [];
      }

      const monitoredUsers = await TwitterAuthData.find({
        orgId,
        organizationGId: organization.g_id,
        isActive: true,
      })
        .select({
          username: 1,
          name: 1,
          twitterUserId: 1,
          authorId: 1,
          followersCount: 1,
          followingCount: 1,
          tweetCount: 1,
          isActive: 1,
          created_at: 1,
          updated_at: 1,
          botApiResponse: 1,
        })
        .sort({ created_at: -1 });

      return monitoredUsers.map((user) => ({
        username: user.username,
        twitterUserId: user.twitterUserId,
        authorId: user.authorId,
        name: user.name,
        followersCount: user.followersCount || 0,
        followingCount: user.followingCount || 0,
        tweetCount: user.tweetCount || 0,
        isActive: user.isActive,
        tweetRefreshRate:
          user.botApiResponse?.data?.tweet_refresh_rate_in_minutes || 30,
        userDataRefreshRate:
          user.botApiResponse?.data?.user_data_refresh_rate_in_minutes || 10080,
        lastUpdate: user.updated_at,
        monitoringSince: user.created_at,
      }));
    } catch (error) {
      console.error("Error getting monitored users:", error);
      return [];
    }
  }

  /**
   * Remove user from monitoring
   */
  static async removeUserFromMonitoring(
    orgId: string,
    username: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return { success: false, error: "Organization not found" };
      }

      const cleanUsername = username.startsWith("@")
        ? username.slice(1)
        : username;

      const result = await TwitterAuthData.findOneAndUpdate(
        {
          orgId,
          organizationGId: organization.g_id,
          username: { $regex: new RegExp(`^${cleanUsername}$`, "i") },
        },
        { isActive: false },
        { new: true }
      );

      if (!result) {
        return { success: false, error: "User not found in monitoring" };
      }

      // Also try to remove from bot APIs
      for (const baseUrl of this.BOT_API_URLS) {
        try {
          await fetch(`${baseUrl}/users/${cleanUsername}`, {
            method: "DELETE",
            headers: {
              "X-API-Key": process.env.TWITTER_BOT_API_KEY || "",
            },
          });
        } catch (error) {
          // Continue even if bot API removal fails
          console.log(`Failed to remove from bot API ${baseUrl}:`, error);
        }
      }

      return { success: true };
    } catch (error: any) {
      console.error("Error removing user from monitoring:", error);
      return { success: false, error: "Internal server error" };
    }
  }

  /**
   * Update monitoring settings for a user
   */
  static async updateMonitoringSettings(
    orgId: string,
    username: string,
    settings: {
      tweetRefreshRate?: number;
      userDataRefreshRate?: number;
      isActive?: boolean;
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return { success: false, error: "Organization not found" };
      }

      const cleanUsername = username.startsWith("@")
        ? username.slice(1)
        : username;

      const updateData: any = { updated_at: new Date() };

      if (settings.isActive !== undefined) {
        updateData.isActive = settings.isActive;
      }

      if (settings.tweetRefreshRate || settings.userDataRefreshRate) {
        // Update bot API response data
        const user = await TwitterAuthData.findOne({
          orgId,
          organizationGId: organization.g_id,
          username: { $regex: new RegExp(`^${cleanUsername}$`, "i") },
        });

        if (user && user.botApiResponse?.data) {
          if (settings.tweetRefreshRate) {
            user.botApiResponse.data.tweet_refresh_rate_in_minutes =
              settings.tweetRefreshRate;
          }
          if (settings.userDataRefreshRate) {
            user.botApiResponse.data.user_data_refresh_rate_in_minutes =
              settings.userDataRefreshRate;
          }
          updateData.botApiResponse = user.botApiResponse;
        }
      }

      const result = await TwitterAuthData.findOneAndUpdate(
        {
          orgId,
          organizationGId: organization.g_id,
          username: { $regex: new RegExp(`^${cleanUsername}$`, "i") },
        },
        updateData,
        { new: true }
      );

      if (!result) {
        return { success: false, error: "User not found in monitoring" };
      }

      return { success: true };
    } catch (error: any) {
      console.error("Error updating monitoring settings:", error);
      return { success: false, error: "Internal server error" };
    }
  }

  /**
   * Get monitoring statistics
   */
  static async getMonitoringStats(orgId: string): Promise<{
    totalUsers: number;
    activeUsers: number;
    totalFollowers: number;
    averageTweetRefreshRate: number;
  }> {
    try {
      await dbConnect();

      const organization = await Organization.findOne({ externalOrgId: orgId });
      if (!organization) {
        return {
          totalUsers: 0,
          activeUsers: 0,
          totalFollowers: 0,
          averageTweetRefreshRate: 0,
        };
      }

      const users = await TwitterAuthData.find({
        orgId,
        organizationGId: organization.g_id,
      });

      const activeUsers = users.filter((user) => user.isActive);
      const totalFollowers = activeUsers.reduce(
        (sum, user) => sum + (user.followersCount || 0),
        0
      );
      const refreshRates = activeUsers
        .map((user) => user.botApiResponse?.data?.tweet_refresh_rate_in_minutes)
        .filter((rate) => typeof rate === "number");
      const averageTweetRefreshRate =
        refreshRates.length > 0
          ? refreshRates.reduce((sum, rate) => sum + rate, 0) /
            refreshRates.length
          : 0;

      return {
        totalUsers: users.length,
        activeUsers: activeUsers.length,
        totalFollowers,
        averageTweetRefreshRate:
          Math.round(averageTweetRefreshRate * 100) / 100,
      };
    } catch (error) {
      console.error("Error getting monitoring stats:", error);
      return {
        totalUsers: 0,
        activeUsers: 0,
        totalFollowers: 0,
        averageTweetRefreshRate: 0,
      };
    }
  }
}
