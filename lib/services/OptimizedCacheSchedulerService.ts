import CacheRefreshSchedule from "@/app/database/models/CacheRefreshSchedule";
import Organization from "@/app/database/models/Organization";
import Social from "@/app/database/models/Social";
import dbConnect from "@/app/database";
import AnalyticsCacheService from "./AnalyticsCacheService";
import TokenEncoder from "@/app/api/moderation/token";
import { POST as analyticsPOST } from "@/app/api/analytics/parallel/route";
import { POST as dashboardPOST } from "@/app/api/dashboard/route";
import { NextRequest } from "next/server";

interface RefreshResult {
  org_id: string;
  success: boolean;
  error?: string;
  refreshed_at: Date;
  platforms_refreshed: string[];
  date_ranges_refreshed: string[];
}

export class CacheSchedulerService {
  private static isRunning = false;
  private static intervalId: NodeJS.Timeout | null = null;
  private static CHECK_INTERVAL = 5 * 60 * 1000; // Check every 5 minutes
  private static lastRefreshTime = new Map<string, number>(); // Track last refresh per org
  private static REFRESH_COOLDOWN = 30 * 60 * 1000; // 30 minute cooldown between refreshes

  /**
   * Start the scheduler service
   */
  static async start(): Promise<void> {
    if (this.isRunning) {
      console.log("Cache Scheduler: Already running");
      return;
    }

    console.log("Cache Scheduler: Starting service...");
    this.isRunning = true;

    // Run immediately on start
    await this.checkAndRefreshSchedules();

    // Set up interval to check every minute
    this.intervalId = setInterval(async () => {
      await this.checkAndRefreshSchedules();
    }, this.CHECK_INTERVAL);

    console.log("Cache Scheduler: Service started successfully");
  }

  /**
   * Stop the scheduler service
   */
  static stop(): void {
    if (this.intervalId) {
      clearInterval(this.intervalId);
      this.intervalId = null;
    }
    this.isRunning = false;
    console.log("Cache Scheduler: Service stopped");
  }

  /**
   * Check all schedules and refresh cache for those that are due
   */
  private static async checkAndRefreshSchedules(): Promise<RefreshResult[]> {
    try {
      await dbConnect();

      const now = new Date();

      // Find all enabled schedules that are due for refresh
      const dueSchedules = await CacheRefreshSchedule.find({
        enabled: true,
        next_refresh: { $lte: now },
      });

      if (dueSchedules.length === 0) {
        return [];
      }

      console.log(
        `Cache Scheduler: Found ${dueSchedules.length} schedules due for refresh`
      );

      const results: RefreshResult[] = [];

      // Process each schedule with rate limiting in parallel
      const refreshPromises = dueSchedules.map(async (schedule) => {
        const orgId = schedule.org_id;
        const lastRefresh = this.lastRefreshTime.get(orgId) || 0;
        const nowTime = now.getTime();
        const timeSinceLastRefresh = nowTime - lastRefresh;

        // Skip if refreshed recently (within cooldown period)
        if (timeSinceLastRefresh < this.REFRESH_COOLDOWN) {
          console.log(
            `Cache Scheduler: Skipping org ${orgId} - refreshed ${Math.round(
              timeSinceLastRefresh / 60000
            )} minutes ago`
          );
          return null; // Return null for skipped schedules
        }

        // Update last refresh time before starting
        this.lastRefreshTime.set(orgId, nowTime);

        const result = await this.refreshCacheForOrganization(schedule);
        return result;
      });

      // Wait for all refresh promises to settle
      const settledResults = await Promise.allSettled(refreshPromises);

      settledResults.forEach((settledResult) => {
        if (
          settledResult.status === "fulfilled" &&
          settledResult.value !== null
        ) {
          results.push(settledResult.value);
        } else if (settledResult.status === "rejected") {
          console.error(
            "Cache Scheduler: Error during parallel refresh:",
            settledResult.reason
          );
        }
      });

      return results;
    } catch (error) {
      console.error("Cache Scheduler: Error checking schedules:", error);
      return [];
    }
  }

  /**
   * Refresh cache for a specific organization
   */
  private static async refreshCacheForOrganization(
    schedule: any
  ): Promise<RefreshResult> {
    const result: RefreshResult = {
      org_id: schedule.org_id,
      success: false,
      refreshed_at: new Date(),
      platforms_refreshed: [],
      date_ranges_refreshed: [],
    };

    try {
      console.log(
        `Cache Scheduler: Refreshing cache for org ${schedule.org_id}`
      );

      // Get organization details
      const organization = await Organization.findOne({
        g_id: schedule.org_id,
      });

      if (!organization) {
        throw new Error("Organization not found");
      }

      // Get social connections
      const social = await Social.findOne({
        orgId: organization.g_id,
      });

      if (!social || !social.social_id || social.social_id.length === 0) {
        throw new Error("No social connections found");
      }

      // Generate token for API calls
      const encoder = new TokenEncoder(
        process.env.GID_SECRET_KEY || "default_secret_key_2024"
      );
      const token = encoder.encodeToken(organization.g_id, 3600, "g_id");

      // Refresh cache for each platform and date range with rate limiting
      const platformRefreshPromises = social.social_id.map(
        async (platformData: any) => {
          const platform = this.getPlatformFromId(platformData.platform_id);

          if (!schedule.platforms.includes(platform)) {
            return { platform, skipped: true }; // Indicate skipped platform
          }

          const serverId = platformData.server_id;

          console.log(
            `Cache Scheduler: Refreshing ${platform} for org ${schedule.org_id}`
          );

          const dateRangePromises = schedule.date_ranges.map(
            async (dateRange: string) => {
              try {
                await this.callRefreshAPI({
                  token,
                  serverId,
                  platform,
                  dateRange,
                  orgGid: organization.g_id,
                });
                return { dateRange, success: true };
              } catch (error) {
                console.error(
                  `Cache Scheduler: Error refreshing ${platform}/${dateRange} for org ${schedule.org_id}:`,
                  error
                );
                return {
                  dateRange,
                  success: false,
                  error:
                    error instanceof Error ? error.message : "Unknown error",
                };
              }
            }
          );

          const settledDateRanges = await Promise.allSettled(dateRangePromises);
          settledDateRanges.forEach((drResult) => {
            if (drResult.status === "fulfilled" && drResult.value?.success) {
              if (!result.platforms_refreshed.includes(platform)) {
                result.platforms_refreshed.push(platform);
              }
              if (
                !result.date_ranges_refreshed.includes(drResult.value.dateRange)
              ) {
                result.date_ranges_refreshed.push(drResult.value.dateRange);
              }
            }
          });

          return { platform, success: true };
        }
      );

      // Execute platform refreshes in parallel
      await Promise.allSettled(platformRefreshPromises);

      // Also refresh dashboard data (can be parallelized with platform refreshes if needed)
      await this.refreshDashboardCache({
        token,
        social,
        orgGid: organization.g_id,
      });

      result.success = true;

      // Mark schedule as complete
      await schedule.markRefreshComplete();

      console.log(
        `Cache Scheduler: Successfully refreshed cache for org ${schedule.org_id}`
      );
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : "Unknown error";
      result.error = errorMessage;

      // Mark schedule with error
      await schedule.markRefreshComplete(errorMessage);

      console.error(
        `Cache Scheduler: Failed to refresh cache for org ${schedule.org_id}:`,
        error
      );
    }

    return result;
  }

  /**
   * Call the analytics refresh API
   */
  private static async callRefreshAPI(params: {
    token: string;
    serverId: string;
    platform: string;
    dateRange: string;
    orgGid: string;
  }): Promise<void> {
    const { token, serverId, platform, dateRange, orgGid } = params;

    // Create mock request for internal call
    const mockRequest = new NextRequest(
      new URL("/api/analytics/parallel", "http://localhost"),
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-internal-secret":
            process.env.INTERNAL_SCHEDULER_SECRET ||
            "internal_scheduler_secret_2024",
        },
        body: JSON.stringify({
          server_id: serverId,
          platform,
          date_range: dateRange,
          force_refresh: true,
          include_ai_metrics: true,
          org_gid: orgGid, // Use org_gid for internal lookup
        }),
      }
    );

    // Call the route handler directly
    const response = await analyticsPOST(mockRequest);

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API call failed: ${errorText}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "API returned unsuccessful response");
    }

    console.log(
      `Cache Scheduler: Refreshed ${platform}/${dateRange} for org ${orgGid}`
    );
  }

  /**
   * Refresh dashboard cache
   */
  private static async refreshDashboardCache(params: {
    token: string;
    social: any;
    orgGid: string;
  }): Promise<void> {
    const { token, social, orgGid } = params;

    // Refresh dashboard for each platform
    for (const platformData of social.social_id) {
      try {
        // Create mock request for dashboard
        const mockRequest = new NextRequest(
          new URL("/api/dashboard", "http://localhost"),
          {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              "x-internal-secret":
                process.env.INTERNAL_SCHEDULER_SECRET ||
                "internal_scheduler_secret_2024",
            },
            body: JSON.stringify({
              server_id: platformData.server_id,
              force_refresh: true,
              org_gid: orgGid,
            }),
          }
        );

        // Call dashboard route handler directly
        const response = await dashboardPOST(mockRequest);

        if (!response.ok) {
          console.error(
            `Cache Scheduler: Failed to refresh dashboard for ${platformData.platform_id}`
          );
        }
      } catch (error) {
        console.error(
          `Cache Scheduler: Error refreshing dashboard for ${platformData.platform_id}:`,
          error
        );
      }
    }
  }

  /**
   * Helper to determine platform from platform_id
   */
  private static getPlatformFromId(platformId: string): string {
    if (platformId.startsWith("D")) return "discord";
    if (platformId.startsWith("T")) return "telegram";
    if (platformId.startsWith("X") || platformId.startsWith("TW"))
      return "twitter";
    return "discord"; // Default
  }

  /**
   * Create or update a schedule for an organization
   */
  static async createOrUpdateSchedule(params: {
    org_id: string;
    external_org_id: string;
    refresh_time: string;
    timezone: string;
    enabled?: boolean;
    platforms?: string[];
    date_ranges?: string[];
  }): Promise<any> {
    await dbConnect();

    const {
      org_id,
      external_org_id,
      refresh_time,
      timezone,
      enabled = true,
      platforms = ["discord", "telegram", "twitter"],
      date_ranges = ["1d", "7d", "30d", "90d"],
    } = params;

    // Calculate initial next_refresh time
    const [hours, minutes] = refresh_time.split(":").map(Number);
    const nextRefresh = new Date();
    nextRefresh.setHours(hours, minutes, 0, 0);

    // If time has passed today, set for tomorrow
    if (nextRefresh <= new Date()) {
      nextRefresh.setDate(nextRefresh.getDate() + 1);
    }

    const schedule = await CacheRefreshSchedule.findOneAndUpdate(
      { org_id },
      {
        org_id,
        external_org_id,
        refresh_time,
        timezone,
        enabled,
        platforms,
        date_ranges,
        next_refresh: nextRefresh,
      },
      {
        new: true,
        upsert: true,
      }
    );

    console.log(
      `Cache Scheduler: Schedule ${
        schedule ? "updated" : "created"
      } for org ${org_id}`
    );
    return schedule;
  }

  /**
   * Get schedule for an organization
   */
  static async getSchedule(org_id: string): Promise<any> {
    await dbConnect();
    return await CacheRefreshSchedule.findOne({ org_id });
  }

  /**
   * Delete schedule for an organization
   */
  static async deleteSchedule(org_id: string): Promise<boolean> {
    await dbConnect();
    const result = await CacheRefreshSchedule.deleteOne({ org_id });
    return result.deletedCount > 0;
  }

  /**
   * Get all active schedules
   */
  static async getAllActiveSchedules(): Promise<any[]> {
    await dbConnect();
    return await CacheRefreshSchedule.find({ enabled: true }).sort({
      next_refresh: 1,
    });
  }

  /**
   * Manually trigger refresh for an organization
   */
  static async triggerManualRefresh(org_id: string): Promise<RefreshResult> {
    await dbConnect();

    const schedule = await CacheRefreshSchedule.findOne({ org_id });

    if (!schedule) {
      throw new Error("No schedule found for organization");
    }

    return await this.refreshCacheForOrganization(schedule);
  }
}

export default CacheSchedulerService;
