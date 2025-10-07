import { useCallback, useRef } from "react";

// Available timeframes for background caching
const ALL_TIMEFRAMES = ["1d", "7d", "30d", "90d"];
const DEFAULT_TIMEFRAME = "7d"; // 7 days is shown immediately, others cached in background

interface BackgroundCacheOptions {
  serverId: string;
  currentPlatform: string;
  refreshFunction: (
    serverId: string,
    includeAI: boolean,
    timeframeFrom?: string,
    timeframeTo?: string,
    platform?: string,
    dateRange?: string
  ) => Promise<void>;
  fetchTelegramFunction: (
    serverId: string,
    timeframeFrom: string,
    timeframeTo: string,
    dateRange: string
  ) => Promise<void>;
  fetchTwitterFunction: (
    serverId: string,
    timeframeFrom: string,
    timeframeTo: string,
    dateRange: string
  ) => Promise<void>;
  fetchFarcasterFunction: (
    // Add this
    serverId: string,
    timeframeFrom: string,
    timeframeTo: string,
    dateRange: string
  ) => Promise<void>;
  getDateRangeFromString: (dateRange: string) => { from: string; to: string };
}

export const useBackgroundCache = () => {
  const cacheInProgress = useRef(new Set<string>());
  const cacheCompleted = useRef(new Set<string>());

  // Helper function to convert date range string to actual dates (same as in analytics page)
  const getDateRangeFromString = useCallback((dateRange: string) => {
    const now = new Date();
    const startDate = new Date(now);

    switch (dateRange) {
      case "1d":
        startDate.setHours(now.getHours() - 24, 0, 0, 0);
        break;
      case "7d":
        startDate.setDate(now.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
        break;
      case "30d":
        startDate.setDate(now.getDate() - 30);
        startDate.setHours(0, 0, 0, 0);
        break;
      case "90d":
        startDate.setDate(now.getDate() - 90);
        startDate.setHours(0, 0, 0, 0);
        break;
      default:
        startDate.setDate(now.getDate() - 7);
        startDate.setHours(0, 0, 0, 0);
    }

    return {
      from: startDate.toISOString(),
      to: now.toISOString(),
    };
  }, []);

  const startBackgroundCaching = useCallback(
    async (options: BackgroundCacheOptions) => {
      const {
        serverId,
        currentPlatform,
        refreshFunction,
        fetchTelegramFunction,
        fetchTwitterFunction,
        fetchFarcasterFunction,
      } = options;

      console.log("🔄 Background cache started with options:", {
        serverId,
        currentPlatform,
        hasRefreshFunction: !!refreshFunction,
        hasTelegramFunction: !!fetchTelegramFunction,
        hasTwitterFunction: !!fetchTwitterFunction,
        hasFarcasterFunction: !!fetchFarcasterFunction,
      });

      if (!serverId || !currentPlatform) {
        console.log("🔄 Background cache: Missing required parameters", {
          serverId,
          currentPlatform,
        });
        return;
      }

      const platformLower = currentPlatform.toLowerCase();
      console.log(`🚀 Starting background cache for ${platformLower} platform`);

      // Get timeframes to cache (all except default which should already be loading)
      const timeframesToCache = ALL_TIMEFRAMES.filter(
        (tf) => tf !== DEFAULT_TIMEFRAME
      );

      // Cache all timeframes in parallel for maximum speed
      const cachePromises = timeframesToCache.map(async (timeframe) => {
        const cacheKey = `${platformLower}-${timeframe}-${serverId}`;

        // Skip if already cached or in progress
        if (
          cacheCompleted.current.has(cacheKey) ||
          cacheInProgress.current.has(cacheKey)
        ) {
          return Promise.resolve();
        }

        // Mark as in progress
        cacheInProgress.current.add(cacheKey);

        try {
          console.log(`📦 Background caching: ${platformLower} - ${timeframe}`);

          if (platformLower === "telegram" && fetchTelegramFunction) {
            // Cache Telegram data - pass empty strings for timeframes when using default 7d
            // The new Telegram API will handle caching internally
            console.log(
              `📦 Background caching Telegram data for: ${timeframe}`
            );
            if (timeframe === "7d") {
              await fetchTelegramFunction(serverId, "", "", timeframe);
            } else {
              const dateRangeData = getDateRangeFromString(timeframe);
              await fetchTelegramFunction(
                serverId,
                dateRangeData.from,
                dateRangeData.to,
                timeframe
              );
            }
          } else if (platformLower === "twitter" && fetchTwitterFunction) {
            // Cache Twitter data - similar to Telegram but for Twitter
            console.log(`📦 Background caching Twitter data for: ${timeframe}`);
            if (timeframe === "7d") {
              await fetchTwitterFunction(serverId, "", "", timeframe);
            } else {
              const dateRangeData = getDateRangeFromString(timeframe);
              await fetchTwitterFunction(
                serverId,
                dateRangeData.from,
                dateRangeData.to,
                timeframe
              );
            }
          } else if (platformLower === "discord") {
            // Cache Discord data - uses parallel analytics API with caching
            console.log(`📦 Background caching Discord data for: ${timeframe}`);
            if (timeframe === "7d") {
              await refreshFunction(
                serverId,
                true, // Include AI metrics for comprehensive caching
                undefined,
                undefined,
                platformLower,
                timeframe
              );
            } else {
              const dateRangeData = getDateRangeFromString(timeframe);
              await refreshFunction(
                serverId,
                true, // Include AI metrics for comprehensive caching
                dateRangeData.from,
                dateRangeData.to,
                platformLower,
                timeframe
              );
            }
          } else if (platformLower === "farcaster" && fetchFarcasterFunction) {
            // Cache Farcaster data - similar to Telegram but for Farcaster
            console.log(
              `📦 Background caching Farcaster data for: ${timeframe}`
            );
            if (timeframe === "7d") {
              await fetchFarcasterFunction(serverId, "", "", timeframe);
            } else {
              const dateRangeData = getDateRangeFromString(timeframe);
              await fetchFarcasterFunction(
                serverId,
                dateRangeData.from,
                dateRangeData.to,
                timeframe
              );
            }
          }

          // Mark as completed
          cacheCompleted.current.add(cacheKey);
          cacheInProgress.current.delete(cacheKey);

          console.log(`✅ Background cached: ${platformLower} - ${timeframe}`);
        } catch (error) {
          console.error(`❌ Background cache failed for ${cacheKey}:`, error);
          cacheInProgress.current.delete(cacheKey);
        }
      });

      // Wait for all caching operations to complete in parallel
      await Promise.allSettled(cachePromises);

      console.log(`🎉 Background caching completed for ${platformLower}`);
    },
    [getDateRangeFromString]
  );

  const isCacheComplete = useCallback(
    (platform: string, timeframe: string, serverId: string) => {
      const cacheKey = `${platform.toLowerCase()}-${timeframe}-${serverId}`;
      return cacheCompleted.current.has(cacheKey);
    },
    []
  );

  const isCacheInProgress = useCallback(
    (platform: string, timeframe: string, serverId: string) => {
      const cacheKey = `${platform.toLowerCase()}-${timeframe}-${serverId}`;
      return cacheInProgress.current.has(cacheKey);
    },
    []
  );

  const getCacheStatus = useCallback(() => {
    return {
      completed: Array.from(cacheCompleted.current),
      inProgress: Array.from(cacheInProgress.current),
      totalTimeframes: ALL_TIMEFRAMES.length,
      completedCount: cacheCompleted.current.size,
      inProgressCount: cacheInProgress.current.size,
    };
  }, []);

  const clearCache = useCallback(() => {
    cacheInProgress.current.clear();
    cacheCompleted.current.clear();
    console.log("🧹 Background cache cleared");
  }, []);

  // Helper to get cache progress for a platform
  const getCacheProgress = useCallback((platform: string, serverId: string) => {
    const platformLower = platform.toLowerCase();
    const totalTimeframes = ALL_TIMEFRAMES.length - 1; // Exclude default 7d
    let completed = 0;
    let inProgress = 0;

    ALL_TIMEFRAMES.forEach((timeframe) => {
      if (timeframe === DEFAULT_TIMEFRAME) return; // Skip default
      const cacheKey = `${platformLower}-${timeframe}-${serverId}`;
      if (cacheCompleted.current.has(cacheKey)) {
        completed++;
      } else if (cacheInProgress.current.has(cacheKey)) {
        inProgress++;
      }
    });

    return {
      completed,
      inProgress,
      total: totalTimeframes,
      percentage: Math.round((completed / totalTimeframes) * 100),
      isComplete: completed === totalTimeframes,
      isInProgress: inProgress > 0,
    };
  }, []);

  return {
    startBackgroundCaching,
    isCacheComplete,
    isCacheInProgress,
    getCacheStatus,
    getCacheProgress,
    clearCache,
    ALL_TIMEFRAMES,
    DEFAULT_TIMEFRAME,
  };
};

export default useBackgroundCache;
