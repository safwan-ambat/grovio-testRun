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
  private static CHECK_INTERVAL = 60000; // Check every 1 minute
  private static refreshingOrgs = new Set<string>(); // Track orgs currently being refreshed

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
      try {
        console.log("🔄 Cache Scheduler: Running periodic check...");
        await this.checkAndRefreshSchedules();
      } catch (error) {
        console.error("Cache Scheduler: Error during periodic check:", error);
      }
    }, this.CHECK_INTERVAL);

    console.log(
      `Cache Scheduler: Service started successfully (checking every ${
        this.CHECK_INTERVAL / 1000
      } seconds)`
    );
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
      // Check for any schedules where next_refresh is in the past or now
      const dueSchedules = await CacheRefreshSchedule.find({
        enabled: true,
        next_refresh: { $lte: now },
      });

      // Also find all schedules to show what's available
      const allSchedules = await CacheRefreshSchedule.find({ enabled: true });

      // Log check details every time (for debugging)
      console.log(
        `🔍 Cache Scheduler: Checking schedules at ${now.toISOString()}`
      );
      console.log(`📋 Total enabled schedules: ${allSchedules.length}`);

      if (allSchedules.length > 0) {
        allSchedules.forEach((schedule) => {
          const timeUntil = schedule.next_refresh.getTime() - now.getTime();
          const minutesUntil = Math.round(timeUntil / (1000 * 60));
          console.log(
            `  📅 Org ${
              schedule.org_id
            }: next refresh in ${minutesUntil} minutes (${schedule.next_refresh.toISOString()})`
          );
        });
      }

      if (dueSchedules.length === 0) {
        return [];
      }

      console.log(
        `Cache Scheduler: Found ${dueSchedules.length} schedules due for refresh`
      );

      // Log details of each due schedule
      dueSchedules.forEach((schedule) => {
        console.log(
          `  - Org ${
            schedule.org_id
          }: scheduled for ${schedule.next_refresh.toISOString()}`
        );
      });

      const results: RefreshResult[] = [];

      // Process each schedule (but skip if already refreshing)
      for (const schedule of dueSchedules) {
        if (this.refreshingOrgs.has(schedule.org_id)) {
          console.log(
            `Cache Scheduler: Skipping ${schedule.org_id} - already refreshing`
          );
          continue;
        }

        // Mark as refreshing
        this.refreshingOrgs.add(schedule.org_id);

        try {
          const result = await this.refreshCacheForOrganization(schedule);
          results.push(result);
        } finally {
          // Always remove from refreshing set
          this.refreshingOrgs.delete(schedule.org_id);
        }
      }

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

      // Refresh cache for each platform and date range
      for (const platformData of social.social_id) {
        const platform = this.getPlatformFromId(platformData.platform_id);

        if (!schedule.platforms.includes(platform)) {
          continue; // Skip if platform not in schedule
        }

        const serverId = platformData.server_id;

        // First, clear existing cache for this platform
        console.log(
          `Cache Scheduler: Clearing cache for ${platform} - org ${schedule.org_id}`
        );
        try {
          await AnalyticsCacheService.invalidatePlatformCache(
            platform,
            organization.g_id
          );
        } catch (error) {
          console.error(
            `Cache Scheduler: Error clearing cache for ${platform}:`,
            error
          );
        }

        // Then refresh all date ranges for this platform
        for (const dateRange of schedule.date_ranges) {
          try {
            console.log(
              `Cache Scheduler: Refreshing ${platform}/${dateRange} for org ${schedule.org_id}`
            );

            // Call the refresh API for each combination
            await this.callRefreshAPI({
              token,
              serverId,
              platform,
              dateRange,
              orgGid: organization.g_id,
            });

            if (!result.platforms_refreshed.includes(platform)) {
              result.platforms_refreshed.push(platform);
            }
            if (!result.date_ranges_refreshed.includes(dateRange)) {
              result.date_ranges_refreshed.push(dateRange);
            }
          } catch (error) {
            console.error(
              `Cache Scheduler: Error refreshing ${platform}/${dateRange} for org ${schedule.org_id}:`,
              error
            );
            // Continue with other combinations even if one fails
          }
        }

        // Add a small delay between platforms to prevent overwhelming
        await new Promise((resolve) => setTimeout(resolve, 1000));
      }

      // Also refresh dashboard data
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
          include_ai_metrics: false, // Disable AI metrics for faster refresh
          background_warm: false, // Disable background warming to prevent loops
          org_gid: orgGid, // Use org_gid for internal lookup
        }),
      }
    );

    // Call the route handler directly with timeout
    const timeoutPromise = new Promise(
      (_, reject) =>
        setTimeout(() => reject(new Error("API call timeout")), 120000) // 2 minute timeout
    );

    const response = (await Promise.race([
      analyticsPOST(mockRequest),
      timeoutPromise,
    ])) as Response;

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`API call failed (${response.status}): ${errorText}`);
    }

    const result = await response.json();

    if (!result.success) {
      throw new Error(result.error || "API returned unsuccessful response");
    }

    console.log(
      `Cache Scheduler: ✅ Successfully refreshed ${platform}/${dateRange} for org ${orgGid} (${result.successful_calls}/${result.total_calls} endpoints)`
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

    // Calculate initial next_refresh time with proper timezone handling
    const [hours, minutes] = refresh_time.split(":").map(Number);
    const now = new Date();
    const nextRefresh = new Date();

    // Convert timezone-specific time to UTC
    const utcTime = this.convertToUTC(hours, minutes, timezone);
    nextRefresh.setUTCHours(utcTime.hours, utcTime.minutes, 0, 0);

    // Handle day overflow/underflow from timezone conversion
    if (utcTime.dayOffset !== 0) {
      nextRefresh.setUTCDate(nextRefresh.getUTCDate() + utcTime.dayOffset);
    }

    // If time has passed today, set for tomorrow
    if (nextRefresh <= now) {
      nextRefresh.setUTCDate(nextRefresh.getUTCDate() + 1);
    }

    console.log(
      `Cache Scheduler: Setting schedule for org ${org_id}:`,
      `\n  Local Time: ${refresh_time} ${timezone}`,
      `\n  UTC Time: ${String(utcTime.hours).padStart(2, "0")}:${String(
        utcTime.minutes
      ).padStart(2, "0")}`,
      `\n  Next refresh (UTC): ${nextRefresh.toISOString()}`,
      `\n  Current time (UTC): ${now.toISOString()}`,
      `\n  Day offset: ${utcTime.dayOffset}`
    );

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

  /**
   * Public method to check schedules (for manual triggers)
   */
  static async checkSchedules(): Promise<RefreshResult[]> {
    return await this.checkAndRefreshSchedules();
  }

  /**
   * Convert local timezone time to UTC
   */
  private static convertToUTC(
    hours: number,
    minutes: number,
    timezone: string
  ): { hours: number; minutes: number; dayOffset: number } {
    let utcHours = hours;
    let utcMinutes = minutes;
    let dayOffset = 0;

    // Timezone offset mappings (hours from UTC)
    const timezoneOffsets: { [key: string]: number } = {
      UTC: 0,
      "Asia/Kolkata": 5.5, // IST: UTC+5:30
      "America/New_York": -5, // EST: UTC-5 (winter) / EDT: UTC-4 (summer)
      "America/Chicago": -6, // CST: UTC-6 (winter) / CDT: UTC-5 (summer)
      "America/Denver": -7, // MST: UTC-7 (winter) / MDT: UTC-6 (summer)
      "America/Los_Angeles": -8, // PST: UTC-8 (winter) / PDT: UTC-7 (summer)
      "Europe/London": 0, // GMT: UTC+0 (winter) / BST: UTC+1 (summer)
      "Europe/Paris": 1, // CET: UTC+1 (winter) / CEST: UTC+2 (summer)
      "Europe/Berlin": 1, // CET: UTC+1 (winter) / CEST: UTC+2 (summer)
      "Asia/Tokyo": 9, // JST: UTC+9
      "Asia/Shanghai": 8, // CST: UTC+8
      "Australia/Sydney": 10, // AEST: UTC+10 (winter) / AEDT: UTC+11 (summer)
      "Asia/Dubai": 4, // GST: UTC+4
      "Asia/Singapore": 8, // SGT: UTC+8
    };

    const offset = timezoneOffsets[timezone];
    if (offset === undefined) {
      console.warn(`Unknown timezone: ${timezone}, defaulting to UTC`);
      return { hours: utcHours, minutes: utcMinutes, dayOffset: 0 };
    }

    // Convert offset to hours and minutes
    const offsetHours = Math.floor(Math.abs(offset));
    const offsetMinutes = Math.round((Math.abs(offset) - offsetHours) * 60);

    if (offset >= 0) {
      // Positive offset: subtract from local time to get UTC
      utcMinutes -= offsetMinutes;
      utcHours -= offsetHours;
    } else {
      // Negative offset: add to local time to get UTC
      utcMinutes += offsetMinutes;
      utcHours += offsetHours;
    }

    // Handle minute overflow/underflow
    if (utcMinutes < 0) {
      utcMinutes += 60;
      utcHours -= 1;
    } else if (utcMinutes >= 60) {
      utcMinutes -= 60;
      utcHours += 1;
    }

    // Handle hour overflow/underflow
    if (utcHours < 0) {
      utcHours += 24;
      dayOffset = -1;
    } else if (utcHours >= 24) {
      utcHours -= 24;
      dayOffset = 1;
    }

    return { hours: utcHours, minutes: utcMinutes, dayOffset };
  }
}

export default CacheSchedulerService;
