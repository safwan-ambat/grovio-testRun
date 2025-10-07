import redis from "../redis";

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  platform?: string;
  dateRange?: string;
  orgId?: string;
  serverId?: string;
}

export interface AnalyticsData {
  [key: string]: any;
  timestamp?: string;
  platform?: string;
  dateRange?: string;
}

export class AnalyticsCacheService {
  private static readonly CACHE_PREFIX = "analytics";

  /**
   * Generate a cache key for analytics data
   */
  private static generateKey(options: CacheOptions): string {
    const {
      platform = "all",
      dateRange = "default",
      orgId,
      serverId,
    } = options;
    const parts = [
      AnalyticsCacheService.CACHE_PREFIX,
      platform,
      dateRange,
      orgId || "no-org",
      serverId || "no-server",
    ];
    return parts.join(":");
  }

  /**
   * Generate a pattern for cache key matching
   */
  private static generatePattern(options: Partial<CacheOptions>): string {
    const {
      platform = "*",
      dateRange = "*",
      orgId = "*",
      serverId = "*",
    } = options;
    return `${AnalyticsCacheService.CACHE_PREFIX}:${platform}:${dateRange}:${orgId}:${serverId}`;
  }

  /**
   * Set analytics data in cache (infinite TTL - persists until manually refreshed)
   */
  static async set(data: AnalyticsData, options: CacheOptions): Promise<void> {
    try {
      const key = this.generateKey(options);

      const cacheData = {
        ...data,
        timestamp: new Date().toISOString(),
        platform: options.platform,
        dateRange: options.dateRange,
        cachedAt: Date.now(),
      };

      await redis.set(key, JSON.stringify(cacheData));
      console.log(`Analytics data cached with key: ${key} (infinite TTL)`);
    } catch (error) {
      console.error("Error setting analytics cache:", error);
      throw error;
    }
  }

  /**
   * Get analytics data from cache
   */
  static async get(options: CacheOptions): Promise<AnalyticsData | null> {
    try {
      const key = this.generateKey(options);
      const cached = await redis.get(key);

      if (!cached) {
        console.log(`Cache miss for key: ${key}`);
        return null;
      }

      const data = JSON.parse(cached) as AnalyticsData;
      console.log(`Cache hit for key: ${key}`);
      return data;
    } catch (error) {
      console.error("Error getting analytics cache:", error);
      return null;
    }
  }

  /**
   * Check if cache exists and is valid
   */
  static async exists(options: CacheOptions): Promise<boolean> {
    try {
      const key = this.generateKey(options);
      const result = await redis.exists(key);
      return result === 1;
    } catch (error) {
      console.error("Error checking cache existence:", error);
      return false;
    }
  }

  /**
   * Get cache TTL (time to live)
   */
  static async getTTL(options: CacheOptions): Promise<number> {
    try {
      const key = this.generateKey(options);
      return await redis.ttl(key);
    } catch (error) {
      console.error("Error getting cache TTL:", error);
      return -1;
    }
  }

  /**
   * Delete specific cache entry
   */
  static async delete(options: CacheOptions): Promise<void> {
    try {
      const key = this.generateKey(options);
      await redis.del(key);
      console.log(`Cache deleted for key: ${key}`);
    } catch (error) {
      console.error("Error deleting cache:", error);
      throw error;
    }
  }

  /**
   * Delete multiple cache entries by pattern
   */
  static async deleteByPattern(
    options: Partial<CacheOptions>
  ): Promise<number> {
    try {
      const pattern = this.generatePattern(options);
      const keys = await redis.keys(pattern);

      if (keys.length === 0) {
        console.log(`No keys found for pattern: ${pattern}`);
        return 0;
      }

      const deleted = await redis.del(keys);
      console.log(
        `Deleted ${deleted} cache entries matching pattern: ${pattern}`
      );
      return deleted;
    } catch (error) {
      console.error("Error deleting cache by pattern:", error);
      throw error;
    }
  }

  /**
   * Invalidate all analytics cache for an organization
   */
  static async invalidateOrgCache(orgId: string): Promise<number> {
    return this.deleteByPattern({ orgId });
  }

  /**
   * Invalidate cache for a specific platform
   */
  static async invalidatePlatformCache(
    platform: string,
    orgId?: string
  ): Promise<number> {
    return this.deleteByPattern({ platform, orgId });
  }

  /**
   * Invalidate cache for a specific date range
   */
  static async invalidateDateRangeCache(
    dateRange: string,
    orgId?: string
  ): Promise<number> {
    return this.deleteByPattern({ dateRange, orgId });
  }

  /**
   * Get all cache keys matching a pattern
   */
  static async getKeys(options: Partial<CacheOptions> = {}): Promise<string[]> {
    try {
      const pattern = this.generatePattern(options);
      return await redis.keys(pattern);
    } catch (error) {
      console.error("Error getting cache keys:", error);
      return [];
    }
  }

  /**
   * Get cache statistics
   */
  static async getStats(): Promise<{
    totalKeys: number;
    keysByPlatform: { [platform: string]: number };
    keysByDateRange: { [dateRange: string]: number };
  }> {
    try {
      const allKeys = await this.getKeys();
      const stats = {
        totalKeys: allKeys.length,
        keysByPlatform: {} as { [platform: string]: number },
        keysByDateRange: {} as { [dateRange: string]: number },
      };

      allKeys.forEach((key) => {
        const parts = key.split(":");
        if (parts.length >= 4) {
          const platform = parts[1];
          const dateRange = parts[2];

          stats.keysByPlatform[platform] =
            (stats.keysByPlatform[platform] || 0) + 1;
          stats.keysByDateRange[dateRange] =
            (stats.keysByDateRange[dateRange] || 0) + 1;
        }
      });

      return stats;
    } catch (error) {
      console.error("Error getting cache stats:", error);
      return {
        totalKeys: 0,
        keysByPlatform: {},
        keysByDateRange: {},
      };
    }
  }

  /**
   * Clear all analytics cache
   */
  static async clearAll(): Promise<number> {
    return this.deleteByPattern({});
  }

  /**
   * Set multiple analytics data entries at once (infinite TTL - persists until manually refreshed)
   */
  static async setMultiple(
    entries: Array<{ data: AnalyticsData; options: CacheOptions }>
  ): Promise<void> {
    try {
      const pipeline = redis.multi();

      entries.forEach(({ data, options }) => {
        const key = this.generateKey(options);

        const cacheData = {
          ...data,
          timestamp: new Date().toISOString(),
          platform: options.platform,
          dateRange: options.dateRange,
          cachedAt: Date.now(),
        };

        pipeline.set(key, JSON.stringify(cacheData));
      });

      await pipeline.exec();
      console.log(`Cached ${entries.length} analytics entries (infinite TTL)`);
    } catch (error) {
      console.error("Error setting multiple cache entries:", error);
      throw error;
    }
  }

  /**
   * Get multiple analytics data entries at once
   */
  static async getMultiple(
    optionsArray: CacheOptions[]
  ): Promise<Array<{ options: CacheOptions; data: AnalyticsData | null }>> {
    try {
      const keys = optionsArray.map((options) => this.generateKey(options));
      const results = await redis.mGet(keys);

      return optionsArray.map((options, index) => ({
        options,
        data: results[index] ? JSON.parse(results[index]!) : null,
      }));
    } catch (error) {
      console.error("Error getting multiple cache entries:", error);
      return optionsArray.map((options) => ({ options, data: null }));
    }
  }
}

export default AnalyticsCacheService;
