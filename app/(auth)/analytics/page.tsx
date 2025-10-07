"use client";
"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { useAuth } from "@clerk/nextjs";

import { useStreamingAnalytics } from "@/hooks/useStreamingAnalytics";
import { getSocialDynamic, SocialPlatform } from "@/action/getSocialDynamic";
import { useBackgroundCache } from "@/hooks/useBackgroundCache";
import {
  getDateRangeFromString,
  getDaysFromDateRange,
  buildAnalyticsRequestBody,
  callAnalyticsAPI,
  getStoredPlatformData,
  updatePlatformDataStore,
  formatAnalyticsError,
} from "@/lib/utils/analyticsUtils";

// Import separated components
import { AnalyticsHeader } from "@/components/analytics-components/analyticsHeader";
import { PlatformAnalytics } from "@/components/analytics-components/platformAnalytics";
import { AnalyticsSkeletonLoader } from "@/components/analytics-components/skeleton";
import { transformApiResponse } from "@/components/analytics-components/analyticsDataTransformer";
import { TelegramAnalytics } from "@/components/analytics-components/telegramAnalytics";
import { TwitterAnalytics } from "@/components/analytics-components/twitterAnalytics";
import { FarcasterAnalytics } from "@/components/analytics-components/farcasterAnalytics";

const EmptyStateMessage = ({
  title,
  description,
}: {
  title: string;
  description: string;
}) => (
  <div className="text-center py-12">
    <div className="text-lg font-semibold text-muted-foreground mb-2">
      {title}
    </div>
    <p className="text-muted-foreground">{description}</p>
  </div>
);

const CrossPlatformAnalytics = ({ data }: any) => (
  <div className="space-y-8">
    <EmptyStateMessage
      title="Cross-Platform Analytics"
      description="Cross-platform analytics are not available yet. Please check back later."
    />
  </div>
);

export default function AnalyticsPage() {
  const { orgId, isLoaded: authLoaded } = useAuth();
  const [dateRange, setDateRange] = useState("7d"); // Default to 7 days
  const [connectedPlatforms, setConnectedPlatforms] = useState<
    SocialPlatform[]
  >([]);
  const [isLoadingPlatforms, setIsLoadingPlatforms] = useState(true);

  // dashboard
  const [selectedSocial, setSelectedSocial] = useState<string>("");
  const [currentPlatform, setCurrentPlatform] = useState<string>("");

  // Background caching
  const {
    startBackgroundCaching,
    isCacheComplete,
    getCacheStatus,
    getCacheProgress,
    DEFAULT_TIMEFRAME,
  } = useBackgroundCache();

  // Remove telegramAnalyticsRef since TelegramAnalytics no longer has internal fetching
  const {
    data: streamingData,
    isLoading,
    errors,
    totalMetrics,
    calculationTime,
    performanceImprovement,
    fetchAnalytics,
    refresh,
    getSectionData,
    isSectionReady,
    needsInitialFetch,
  } = useStreamingAnalytics(currentPlatform, dateRange);

  // Use selected server from context
  const serverId = selectedSocial;

  // Load Telegram analytics from localStorage when platform changes
  const [telegramData, setTelegramData] = useState<any>(null);
  const [isLoadingTelegram, setIsLoadingTelegram] = useState(false);
  const [telegramError, setTelegramError] = useState<string | null>(null);

  // Twitter analytics state
  const [twitterData, setTwitterData] = useState<any>(null);
  const [isLoadingTwitter, setIsLoadingTwitter] = useState(false);
  const [twitterError, setTwitterError] = useState<string | null>(null);

  // Farcaster analytics state
  const [farcasterData, setFarcasterData] = useState<any>(null);
  const [isLoadingFarcaster, setIsLoadingFarcaster] = useState(false);
  const [farcasterError, setFarcasterError] = useState<string | null>(null);

  const [platformDataStore, setPlatformDataStore] = useState<
    Record<string, Record<string, any>>
  >({});

  // Track initial load state for all platforms
  const [platformLoadStates, setPlatformLoadStates] = useState<
    Record<string, boolean>
  >({});
  const [backgroundCacheStarted, setBackgroundCacheStarted] = useState(false);
  const [isRefreshingAll, setIsRefreshingAll] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  // Prewarm control to avoid duplicate kicks
  const [prewarmStarted, setPrewarmStarted] = useState(false);
  // Track batch warm per platform/server to avoid duplicate kicks
  const batchWarmRef = useRef(new Set<string>());

  // Separate function for Telegram analytics - now uses cached API endpoint
  const fetchTelegramAnalytics = useCallback(
    async (
      chatId: string,
      timeframeFrom: string,
      timeframeTo: string,
      dateRange: string,
      force: boolean = false
    ) => {
      // First check local store (unless force refresh)
      const platformKey = "telegram";
      if (!force) {
        const storedData = getStoredPlatformData(
          platformDataStore,
          platformKey,
          dateRange
        );
        if (storedData) {
          setTelegramData(storedData);
          setTelegramError(null);
          setIsLoadingTelegram(false);
          return;
        }
      }

      try {
        setIsLoadingTelegram(true);
        setTelegramError(null);

        const requestBody = buildAnalyticsRequestBody({
          serverId: chatId,
          dateRange,
          timeframeFrom,
          timeframeTo,
          forceRefresh: force,
        });

        // Change server_id to chat_id for Telegram API
        if (requestBody.server_id) {
          requestBody.chat_id = requestBody.server_id;
          delete requestBody.server_id;
        }

        const response = await fetch("/api/analytics/telegram", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(
            `HTTP error! status: ${response.status} - ${errorText.substring(
              0,
              200
            )}`
          );
        }

        // Check content type before parsing JSON
        const contentType = response.headers.get("content-type");
        if (!contentType || !contentType.includes("application/json")) {
          const responseText = await response.text();
          throw new Error(
            `Expected JSON response but got: ${contentType || "unknown"}`
          );
        }

        let result;
        try {
          result = await response.json();
        } catch (jsonError) {
          throw new Error(
            `Invalid JSON response: ${
              jsonError instanceof Error
                ? jsonError.message
                : "Unknown JSON parse error"
            }`
          );
        }

        if (result.success && result.data) {
          // Enhanced data validation for Telegram
          const isValidTelegramData = (data: any): boolean => {
            if (!data || typeof data !== "object") return false;

            // Check if we have at least some meaningful data
            const hasDirectData =
              data.direct &&
              typeof data.direct === "object" &&
              Object.keys(data.direct).length > 0;
            const hasAiData =
              data.ai &&
              typeof data.ai === "object" &&
              Object.keys(data.ai).length > 0;
            const hasCommunityData =
              data.communityHealth &&
              typeof data.communityHealth === "object" &&
              Object.keys(data.communityHealth).length > 0;
            const hasChatsData =
              data.chats &&
              typeof data.chats === "object" &&
              Object.keys(data.chats).length > 0;
            const hasHealthData =
              data.health &&
              typeof data.health === "object" &&
              Object.keys(data.health).length > 0;

            // Also check for analytics data structure
            const hasAnalyticsData =
              data.analytics &&
              typeof data.analytics === "object" &&
              Object.keys(data.analytics).length > 0;

            return (
              hasDirectData ||
              hasAiData ||
              hasCommunityData ||
              hasChatsData ||
              hasHealthData ||
              hasAnalyticsData
            );
          };

          if (isValidTelegramData(result.data)) {
            setTelegramData(result.data);
            setPlatformDataStore((prev) =>
              updatePlatformDataStore(prev, platformKey, dateRange, result.data)
            );

            // Mark Telegram platform as loaded for 7d
            if (dateRange === "7d") {
              setPlatformLoadStates((prev) => ({
                ...prev,
                telegram: true,
              }));
            }
          } else {
            // If data is empty or invalid, retry once if not already forced
            if (!force) {
              console.warn(
                "Telegram data appears invalid, retrying with force refresh..."
              );
              await fetchTelegramAnalytics(
                chatId,
                timeframeFrom,
                timeframeTo,
                dateRange,
                true
              );
              return;
            } else {
              throw new Error(
                "Received empty or invalid data from Telegram API after retry"
              );
            }
          }
        } else {
          throw new Error(
            result.error || "Failed to fetch Telegram analytics data"
          );
        }
      } catch (err) {
        setTelegramData(null);
        setTelegramError(formatAnalyticsError(err, "Telegram"));
      } finally {
        setIsLoadingTelegram(false);
      }
    },
    [dateRange, setPlatformLoadStates, platformDataStore]
  );

  // Farcaster analytics fetch function
  const fetchFarcasterAnalytics = useCallback(
    async (
      accountId: string,
      timeframeFrom: string,
      timeframeTo: string,
      dateRange: string,
      force: boolean = false
    ) => {
      // Check if authentication is loaded
      if (!authLoaded || !orgId) {
        console.log(
          "Authentication not loaded yet, skipping Farcaster analytics fetch"
        );
        return;
      }

      // First check local store (unless force refresh)
      const platformKey = "farcaster";
      if (!force) {
        const storedData = platformDataStore[platformKey]?.[dateRange];
        if (storedData) {
          setFarcasterData(storedData);
          setFarcasterError(null);
          setIsLoadingFarcaster(false);
          return;
        }
      }

      try {
        setIsLoadingFarcaster(true);
        setFarcasterError(null);

        // Prepare request body for the new Farcaster analytics API
        const requestBody: any = {
          identifier: accountId,
          date_range: dateRange,
          force_refresh: force,
        };

        // Prefer normalized date_range; include timeframe only when date_range isn't provided
        if (!dateRange) {
          if (timeframeFrom) {
            requestBody.timeframe_from = timeframeFrom;
          }
          if (timeframeTo) {
            requestBody.timeframe_to = timeframeTo;
          }
        }

        // Call the Farcaster analytics API (respect cache unless explicitly forced)
        const response = await fetch("/api/analytics/farcaster", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Farcaster API error: ${errorText}`);
        }

        const apiResponse = await response.json();
        console.log("Successfully fetched Farcaster analytics data from API");

        // Use transformed data from API
        setFarcasterData(apiResponse.data);

        // Update store
        setPlatformDataStore((prev) => ({
          ...prev,
          [platformKey]: {
            ...prev[platformKey],
            [dateRange]: apiResponse.data,
          },
        }));

        // Mark Farcaster platform as loaded for 7d
        if (dateRange === "7d") {
          console.log(
            "📋 farcaster platform 7d load completed - marking as loaded"
          );
          setPlatformLoadStates((prev) => ({
            ...prev,
            farcaster: true,
          }));
        }
      } catch (err) {
        console.error("Error fetching Farcaster analytics:", err);
        setFarcasterData(null);
        setFarcasterError(
          err instanceof Error
            ? err.message
            : "Failed to load Farcaster analytics"
        );
      } finally {
        setIsLoadingFarcaster(false);
      }
    },
    [authLoaded, orgId, dateRange, setPlatformLoadStates, platformDataStore]
  );

  // Twitter analytics fetch function
  const fetchTwitterAnalytics = useCallback(
    async (
      accountId: string,
      timeframeFrom: string,
      timeframeTo: string,
      dateRange: string,
      force: boolean = false
    ) => {
      // Check if authentication is loaded
      if (!authLoaded || !orgId) {
        console.log(
          "Authentication not loaded yet, skipping Twitter analytics fetch"
        );
        return;
      }

      // First check local store (unless force refresh)
      const platformKey = "twitter";
      if (!force) {
        const storedData = platformDataStore[platformKey]?.[dateRange];
        if (storedData) {
          setTwitterData(storedData);
          setTwitterError(null);
          setIsLoadingTwitter(false);
          return;
        }
      }

      try {
        setIsLoadingTwitter(true);
        setTwitterError(null);

        // Prepare request body for the new Twitter analytics API
        const requestBody: any = {
          identifier: accountId,
          date_range: dateRange,
          force_refresh: force,
        };

        // Prefer normalized date_range; include timeframe only when date_range isn't provided
        if (!dateRange) {
          if (timeframeFrom) {
            requestBody.timeframe_from = timeframeFrom;
          }
          if (timeframeTo) {
            requestBody.timeframe_to = timeframeTo;
          }
        }

        // Call the new cached Twitter analytics API
        const response = await fetch("/api/analytics/twitter", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          const errorText = await response.text();
          throw new Error(`Twitter API error: ${errorText}`);
        }

        const apiResponse = await response.json();

        // Use transformed data from API
        setTwitterData(apiResponse.data);

        // Update store
        setPlatformDataStore((prev) => ({
          ...prev,
          [platformKey]: {
            ...prev[platformKey],
            [dateRange]: apiResponse.data,
          },
        }));

        // Mark Twitter platform as loaded for 7d
        if (dateRange === "7d") {
          setPlatformLoadStates((prev) => ({
            ...prev,
            twitter: true,
          }));
        }
      } catch (err) {
        setTwitterData(null);
        setTwitterError(
          err instanceof Error
            ? err.message
            : "Failed to load Twitter analytics"
        );
      } finally {
        setIsLoadingTwitter(false);
      }
    },
    [authLoaded, orgId, dateRange, setPlatformLoadStates, platformDataStore]
  );

  const handleExport = () => {
    // Export functionality
  };

  // Silent background fetchers that warm Redis cache without touching UI state
  const silentFetchDiscord = useCallback(
    async (
      server_id: string,
      timeframeFrom?: string,
      timeframeTo?: string,
      platform: string = "discord",
      date_range: string = "7d"
    ) => {
      try {
        const body: any = {
          server_id,
          include_ai_metrics: true,
          platform,
          date_range,
        };
        if (timeframeFrom) body.timeframe_from = timeframeFrom;
        if (timeframeTo) body.timeframe_to = timeframeTo;

        await fetch("/api/analytics/parallel", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (e) {
        // Silent cache warm failed
      }
    },
    []
  );

  const silentFetchTelegram = useCallback(
    async (
      server_id: string,
      timeframeFrom: string,
      timeframeTo: string,
      date_range: string
    ) => {
      try {
        const body: any = { chat_id: server_id, date_range };
        if (timeframeFrom) body.timeframe_from = timeframeFrom;
        if (timeframeTo) body.timeframe_to = timeframeTo;
        await fetch("/api/analytics/telegram", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch (e) {
        // Silent cache warm failed
      }
    },
    []
  );

  const silentFetchTwitter = useCallback(
    async (
      server_id: string,
      timeframeFrom: string,
      timeframeTo: string,
      date_range: string
    ) => {
      try {
        // For now, just simulate the API call since we're using sample data
        // This would be replaced with actual API call when Twitter integration is ready
      } catch (e) {
        // Silent cache warm failed
      }
    },
    []
  );

  const silentFetchFarcaster = useCallback(
    async (
      server_id: string,
      timeframeFrom: string,
      timeframeTo: string,
      date_range: string
    ) => {
      try {
        const requestBody: any = {
          identifier: server_id,
          date_range: date_range,
        };

        const response = await fetch("/api/analytics/farcaster", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();
        return data;
      } catch (e) {
        // Silent cache warm failed
        throw e;
      }
    },
    []
  );

  // Reset platform data when platform changes
  useEffect(() => {
    const platformLower = currentPlatform.toLowerCase();
    if (platformLower === "telegram") {
      setTelegramData(null);
      setTwitterData(null);
      setFarcasterData(null);
    } else if (platformLower === "twitter") {
      setTwitterData(null);
      setTelegramData(null);
      setFarcasterData(null);
    } else if (platformLower === "farcaster") {
      setFarcasterData(null);
      setTelegramData(null);
      setTwitterData(null);
    } else {
      setTelegramData(null);
      setTwitterData(null);
      setFarcasterData(null);
    }
  }, [currentPlatform, dateRange]);

  useEffect(() => {
    if (
      !authLoaded ||
      !orgId ||
      !currentPlatform ||
      currentPlatform.toLowerCase() !== "telegram" ||
      !serverId
    ) {
      return;
    }

    const stored = platformDataStore.telegram?.[dateRange];
    if (stored) {
      setTelegramData(stored);
      setIsLoadingTelegram(false);
      setTelegramError(null);
      return;
    }

    if (dateRange === "7d") {
      fetchTelegramAnalytics(serverId, "", "", dateRange);
    } else {
      const dateRangeData = getDateRangeFromString(dateRange);
      fetchTelegramAnalytics(
        serverId,
        dateRangeData.from,
        dateRangeData.to,
        dateRange
      );
    }
  }, [
    authLoaded,
    orgId,
    currentPlatform,
    serverId,
    dateRange,
    platformDataStore.telegram,
    fetchTelegramAnalytics,
  ]);

  useEffect(() => {
    if (
      !authLoaded ||
      !orgId ||
      !currentPlatform ||
      currentPlatform.toLowerCase() !== "twitter" ||
      !serverId
    ) {
      return;
    }

    const stored = platformDataStore.twitter?.[dateRange];
    if (stored) {
      setTwitterData(stored);
      setIsLoadingTwitter(false);
      setTwitterError(null);
      return;
    }

    if (dateRange === "7d") {
      fetchTwitterAnalytics(serverId, "", "", dateRange);
    } else {
      const dateRangeData = getDateRangeFromString(dateRange);
      fetchTwitterAnalytics(
        serverId,
        dateRangeData.from,
        dateRangeData.to,
        dateRange
      );
    }
  }, [
    authLoaded,
    orgId,
    currentPlatform,
    serverId,
    dateRange,
    platformDataStore.twitter,
    fetchTwitterAnalytics,
  ]);

  useEffect(() => {
    if (
      !authLoaded ||
      !orgId ||
      !currentPlatform ||
      currentPlatform.toLowerCase() !== "farcaster" ||
      !serverId
    ) {
      return;
    }

    const stored = platformDataStore.farcaster?.[dateRange];
    if (stored) {
      setFarcasterData(stored);
      setIsLoadingFarcaster(false);
      setFarcasterError(null);
      return;
    }

    if (dateRange === "7d") {
      fetchFarcasterAnalytics(serverId, "", "", dateRange);
    } else {
      const dateRangeData = getDateRangeFromString(dateRange);
      fetchFarcasterAnalytics(
        serverId,
        dateRangeData.from,
        dateRangeData.to,
        dateRange
      );
    }
  }, [
    authLoaded,
    orgId,
    currentPlatform,
    serverId,
    dateRange,
    platformDataStore.farcaster,
    fetchFarcasterAnalytics,
  ]);

  useEffect(() => {
    if (
      !authLoaded ||
      !orgId ||
      !currentPlatform ||
      currentPlatform.toLowerCase() !== "discord" ||
      !serverId
    ) {
      return;
    }

    if (dateRange === "7d") {
      refresh(serverId, true, undefined, undefined, currentPlatform, dateRange);
    } else {
      const dateRangeData = getDateRangeFromString(dateRange);
      refresh(
        serverId,
        true,
        dateRangeData.from,
        dateRangeData.to,
        currentPlatform,
        dateRange
      );
    }
  }, [authLoaded, orgId, currentPlatform, serverId, dateRange, refresh]);

  // Separate effect to monitor Discord data loading completion and store data
  useEffect(() => {
    const isDefaultTimeframe = dateRange === DEFAULT_TIMEFRAME;
    const platformLower = currentPlatform.toLowerCase();

    console.log("🔍 Discord loading check:", {
      isDefaultTimeframe,
      platformLower,
      hasFoundationData: !!streamingData.foundation,
      alreadyMarkedAsLoaded: platformLoadStates[platformLower],
      streamingDataKeys: Object.keys(streamingData),
    });

    // Mark Discord platform as loaded for 7d when data is successfully fetched
    if (
      isDefaultTimeframe &&
      platformLower === "discord" &&
      streamingData.foundation &&
      !platformLoadStates[platformLower] // Only update if not already marked as loaded
    ) {
      console.log(
        `📋 ${platformLower} platform 7d load completed - marking as loaded`
      );
      console.log(
        "Current platform load states before update:",
        platformLoadStates
      );
      setPlatformLoadStates((prev) => {
        const newState = {
          ...prev,
          [platformLower]: true,
        };
        console.log("Updated platform load states:", newState);
        return newState;
      });
    }

    // When data is ready, store it
    if (streamingData.foundation && Object.keys(streamingData).length > 0) {
      const platformKey = "discord";
      setPlatformDataStore((prev) => ({
        ...prev,
        [platformKey]: {
          ...prev[platformKey],
          [dateRange]: streamingData,
        },
      }));
    }
  }, [
    streamingData,
    currentPlatform,
    dateRange,
    DEFAULT_TIMEFRAME,
    platformLoadStates,
  ]);

  // Helper function to check if all connected platforms have completed 7d loading
  const areAllPlatformsLoaded = useCallback(() => {
    if (connectedPlatforms.length === 0) return false;

    return connectedPlatforms.every((platform) => {
      const platformKey = platform.platform.toLowerCase();
      // Only gate on platforms we actually support warming
      if (
        platformKey !== "discord" &&
        platformKey !== "telegram" &&
        platformKey !== "twitter" &&
        platformKey !== "farcaster"
      ) {
        return true;
      }
      return platformLoadStates[platformKey] === true;
    });
  }, [connectedPlatforms, platformLoadStates]);

  // Background caching effect - starts after ALL platforms complete their 7d loads
  useEffect(() => {
    console.log("🔍 Background cache effect triggered!");
    console.log("🔍 Background cache effect check:", {
      backgroundCacheStarted,
      connectedPlatformsLength: connectedPlatforms.length,
      platformLoadStates,
      connectedPlatforms: connectedPlatforms.map((p) => ({
        name: p.name,
        platform: p.platform,
        loaded: platformLoadStates[p.platform.toLowerCase()],
      })),
    });

    // Only run this effect if we haven't started background caching yet
    if (backgroundCacheStarted || connectedPlatforms.length === 0) {
      console.log("🔍 Background cache skipped:", {
        reason: backgroundCacheStarted ? "already started" : "no platforms",
      });
      return;
    }

    // Check if all platforms are loaded
    const allLoaded = areAllPlatformsLoaded();
    console.log("🔍 All platforms loaded check:", {
      allLoaded,
      platformLoadStates,
      connectedPlatforms: connectedPlatforms.map((p) =>
        p.platform.toLowerCase()
      ),
    });

    // Start anyway after a safety timeout (prewarm may be slow for some platforms)
    if (!allLoaded) {
      console.log("🔍 Background cache waiting for platforms to load");
      setTimeout(() => {
        const loadedNow = areAllPlatformsLoaded();
        if (!backgroundCacheStarted && loadedNow) {
          console.log(
            "⏱️ Safety start: all platforms now loaded, starting background cache"
          );
          setBackgroundCacheStarted(true);
          connectedPlatforms.forEach((platform) => {
            const platformKey = platform.platform.toLowerCase();
            console.log(`🚀 Safety start background cache for ${platformKey}`);
            const refreshAdapter = async (
              serverId: string,
              _includeAI: boolean,
              timeframeFrom?: string,
              timeframeTo?: string,
              plat?: string,
              dateRange?: string
            ) => {
              if (platformKey === "discord") {
                await silentFetchDiscord(
                  serverId,
                  timeframeFrom,
                  timeframeTo,
                  plat || platformKey,
                  dateRange || "7d"
                );
              }
            };
            const telegramAdapter = async (
              serverId: string,
              timeframeFrom: string,
              timeframeTo: string,
              dateRange: string
            ) => {
              await silentFetchTelegram(
                serverId,
                timeframeFrom,
                timeframeTo,
                dateRange
              );
            };
            const twitterAdapter = async (
              serverId: string,
              timeframeFrom: string,
              timeframeTo: string,
              dateRange: string
            ) => {
              await silentFetchTwitter(
                serverId,
                timeframeFrom,
                timeframeTo,
                dateRange
              );
            };
            const farcasterAdapter = async (
              serverId: string,
              timeframeFrom: string,
              timeframeTo: string,
              dateRange: string
            ) => {
              await silentFetchFarcaster(
                serverId,
                timeframeFrom,
                timeframeTo,
                dateRange
              );
            };
            startBackgroundCaching({
              serverId: platform.server_id,
              currentPlatform: platformKey,
              refreshFunction: refreshAdapter,
              fetchTelegramFunction: telegramAdapter,
              fetchTwitterFunction: twitterAdapter,
              fetchFarcasterFunction: farcasterAdapter,
              getDateRangeFromString,
            });
          });
        }
      }, 1500);
      return;
    }

    console.log(
      "🔄 All platforms 7d loaded! Starting background cache for all timeframes..."
    );
    setBackgroundCacheStarted(true);

    // Start background caching for all connected platforms immediately
    const timeoutId = setTimeout(() => {
      connectedPlatforms.forEach((platform) => {
        const platformKey = platform.platform.toLowerCase();

        // Adapter to match expected signature
        const refreshAdapter = async (
          serverId: string,
          _includeAI: boolean,
          timeframeFrom?: string,
          timeframeTo?: string,
          plat?: string,
          dateRange?: string
        ) => {
          if (platformKey === "discord") {
            await silentFetchDiscord(
              serverId,
              timeframeFrom,
              timeframeTo,
              plat || platformKey,
              dateRange || "7d"
            );
          }
        };

        const telegramAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchTelegram(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        const twitterAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchTwitter(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        const farcasterAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchFarcaster(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        startBackgroundCaching({
          serverId: platform.server_id,
          currentPlatform: platformKey,
          refreshFunction: refreshAdapter,
          fetchTelegramFunction: telegramAdapter,
          fetchTwitterFunction: twitterAdapter,
          fetchFarcasterFunction: farcasterAdapter,
          getDateRangeFromString,
        });
      });
    }, 100); // Reduced to 100ms for faster start

    // Cleanup timeout on unmount
    return () => clearTimeout(timeoutId);
  }, [
    areAllPlatformsLoaded,
    backgroundCacheStarted,
    connectedPlatforms,
    platformLoadStates,
    startBackgroundCaching,
    refresh,
    fetchTelegramAnalytics,
    fetchTwitterAnalytics,
    fetchFarcasterAnalytics,
  ]);

  // Reset platform load states when connected platforms change
  useEffect(() => {
    if (connectedPlatforms.length > 0) {
      // Reset load states for all platforms
      const initialStates: Record<string, boolean> = {};
      connectedPlatforms.forEach((platform) => {
        initialStates[platform.platform.toLowerCase()] = false;
      });
      setPlatformLoadStates(initialStates);
      setBackgroundCacheStarted(false);
      setPrewarmStarted(false);
    }
  }, [connectedPlatforms]);

  // Prewarm 7d cache for ALL connected platforms independently of active tab
  useEffect(() => {
    if (prewarmStarted || connectedPlatforms.length === 0) return;
    setPrewarmStarted(true);

    const prewarmPromises = connectedPlatforms.map(async (p) => {
      const platformKey = p.platform.toLowerCase();

      // Skip if already marked as loaded
      if (platformLoadStates[platformKey] === true) {
        return;
      }

      try {
        if (platformKey === "telegram") {
          // Hit Telegram cached API without touching UI state
          const res = await fetch("/api/analytics/telegram", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: p.server_id, date_range: "7d" }),
          });
          if (!res.ok)
            throw new Error(`Telegram prewarm failed: ${res.status}`);
          setPlatformLoadStates((prev) => ({ ...prev, telegram: true }));
        } else if (platformKey === "discord") {
          // Hit Parallel analytics directly to warm Redis cache
          const res = await fetch("/api/analytics/parallel", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              server_id: p.server_id,
              include_ai_metrics: true,
              date_range: "7d",
              platform: "discord",
            }),
          });
          if (!res.ok) throw new Error(`Discord prewarm failed: ${res.status}`);
          setPlatformLoadStates((prev) => ({ ...prev, discord: true }));
        } else if (platformKey === "twitter") {
          // For Twitter, just simulate the prewarm since we're using sample data
          await new Promise((resolve) => setTimeout(resolve, 500));
          setPlatformLoadStates((prev) => ({ ...prev, twitter: true }));
        } else if (platformKey === "farcaster") {
          // For Farcaster, just simulate the prewarm since we're using sample data
          await new Promise((resolve) => setTimeout(resolve, 500));
          setPlatformLoadStates((prev) => ({ ...prev, farcaster: true }));
        }

        // Start background caching for this platform immediately
        const refreshAdapter = async (
          serverId: string,
          _includeAI: boolean,
          timeframeFrom?: string,
          timeframeTo?: string,
          plat?: string,
          dateRange?: string
        ) => {
          if (platformKey === "discord") {
            await silentFetchDiscord(
              serverId,
              timeframeFrom,
              timeframeTo,
              plat || platformKey,
              dateRange || "7d"
            );
          }
        };

        const telegramAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchTelegram(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        const twitterAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchTwitter(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        const farcasterAdapter = async (
          serverId: string,
          timeframeFrom: string,
          timeframeTo: string,
          dateRange: string
        ) => {
          await silentFetchFarcaster(
            serverId,
            timeframeFrom,
            timeframeTo,
            dateRange
          );
        };

        startBackgroundCaching({
          serverId: p.server_id,
          currentPlatform: platformKey,
          refreshFunction: refreshAdapter,
          fetchTelegramFunction: telegramAdapter,
          fetchTwitterFunction: twitterAdapter,
          fetchFarcasterFunction: farcasterAdapter,
          getDateRangeFromString,
        });
      } catch (err) {
        // Prewarm error silently handled
      }
    });

    Promise.allSettled(prewarmPromises);
  }, [connectedPlatforms, platformLoadStates, prewarmStarted]);

  // Fetch connected platforms
  useEffect(() => {
    if (!authLoaded || !orgId) return;

    const fetchPlatforms = async () => {
      try {
        setIsLoadingPlatforms(true);
        const platforms = await getSocialDynamic(true);

        setConnectedPlatforms(platforms);

        // Set the first platform as default if available
        if (platforms.length > 0) {
          setCurrentPlatform(platforms[0].platform.toLowerCase());
          setSelectedSocial(platforms[0].server_id);
        }
      } catch (error) {
        // Error fetching platforms
      } finally {
        setIsLoadingPlatforms(false);
      }
    };

    fetchPlatforms();
  }, [authLoaded, orgId]);

  // Handle platform tab change
  const handlePlatformChange = (platform: string) => {
    setCurrentPlatform(platform);
    const selectedPlatform = connectedPlatforms.find(
      (p) => p.platform.toLowerCase() === platform
    );
    if (selectedPlatform) {
      setSelectedSocial(selectedPlatform.server_id);
    }
  };

  // Handle date range change - now with Redis caching
  const handleDateRangeChange = (newDateRange: string) => {
    // Prevent glitches by clearing current data immediately and setting loading states
    const platformLower = currentPlatform.toLowerCase();

    if (platformLower === "telegram") {
      setTelegramData(null);
      setIsLoadingTelegram(true);
      setTelegramError(null);
    } else if (platformLower === "twitter") {
      setTwitterData(null);
      setIsLoadingTwitter(true);
      setTwitterError(null);
    } else if (platformLower === "farcaster") {
      setFarcasterData(null);
      setIsLoadingFarcaster(true);
      setFarcasterError(null);
    }

    // Update date range state - this will trigger the useEffect to refetch
    setDateRange(newDateRange);
  };

  // Immediately warm ALL timeframes for the active platform/server in background
  useEffect(() => {
    if (!currentPlatform || !serverId) return;
    const key = `${currentPlatform.toLowerCase()}:${serverId}`;
    if (batchWarmRef.current.has(key)) return;
    batchWarmRef.current.add(key);

    const timeframes = ["1d", "7d", "30d", "90d"];
    const platformsPayload =
      currentPlatform.toLowerCase() === "telegram"
        ? [{ platform: "telegram", chat_id: serverId }]
        : currentPlatform.toLowerCase() === "twitter"
        ? [{ platform: "twitter", account_id: serverId }]
        : currentPlatform.toLowerCase() === "farcaster"
        ? [{ platform: "farcaster", account_id: serverId }]
        : [{ platform: "discord", server_id: serverId }];

    fetch("/api/analytics/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ platforms: platformsPayload, timeframes }),
    })
      .then(() => {
        console.log("✅ Batch warm triggered for", key);
      })
      .catch((e) => {
        console.error("Batch warm failed for", key, e);
        // allow retry on next render if failed
        batchWarmRef.current.delete(key);
      });
  }, [currentPlatform, serverId]);

  // Since we're only fetching connected platforms, no need to filter
  const connectedOnly = connectedPlatforms;

  // On refresh, always fetch from API and clear all cached data for ALL platforms and timeframes
  const handleRefresh = async () => {
    if (isRefreshingAll) return; // Prevent multiple simultaneous refreshes

    setIsRefreshingAll(true);
    const refreshStart = Date.now();

    try {
      // Clear all platform data store to force fresh fetches
      setPlatformDataStore({});

      // Reset current display data to show loading state immediately
      setTelegramData(null);
      setTelegramError(null);
      setTwitterData(null);
      setTwitterError(null);
      setFarcasterData(null);
      setFarcasterError(null);

      // Reset background cache state and platform load states to restart caching process
      setBackgroundCacheStarted(false);
      const resetStates: Record<string, boolean> = {};
      connectedPlatforms.forEach((platform) => {
        resetStates[platform.platform.toLowerCase()] = false;
      });
      setPlatformLoadStates(resetStates);

      // Define all timeframes to refresh
      const allTimeframes = ["1d", "7d", "30d", "90d"];

      // Find platforms
      const discord = connectedPlatforms.find(
        (p) => p.platform.toLowerCase() === "discord"
      );
      const telegram = connectedPlatforms.find(
        (p) => p.platform.toLowerCase() === "telegram"
      );
      const twitter = connectedPlatforms.find(
        (p) => p.platform.toLowerCase() === "twitter"
      );
      const farcaster = connectedPlatforms.find(
        (p) => p.platform.toLowerCase() === "farcaster"
      );

      // Process platforms sequentially to avoid data conflicts and race conditions
      const refreshPromises: Promise<void>[] = [];

      // Refresh Discord
      if (discord?.server_id) {
        const discordPromise = (async () => {
          for (const timeframe of allTimeframes) {
            try {
              if (timeframe === "7d") {
                await refresh(
                  discord.server_id,
                  true,
                  undefined,
                  undefined,
                  "discord",
                  timeframe,
                  true // force
                );
              } else {
                const dr = getDateRangeFromString(timeframe);
                await refresh(
                  discord.server_id,
                  true,
                  dr.from,
                  dr.to,
                  "discord",
                  timeframe,
                  true // force
                );
              }
            } catch (error) {
              console.warn(`Discord refresh failed for ${timeframe}:`, error);
            }
          }
        })();
        refreshPromises.push(discordPromise);
      }

      // Refresh Telegram
      if (telegram?.server_id) {
        const telegramPromise = (async () => {
          for (const timeframe of allTimeframes) {
            try {
              if (timeframe === "7d") {
                await fetchTelegramAnalytics(
                  telegram.server_id,
                  "",
                  "",
                  timeframe,
                  true
                );
              } else {
                const dr = getDateRangeFromString(timeframe);
                await fetchTelegramAnalytics(
                  telegram.server_id,
                  dr.from,
                  dr.to,
                  timeframe,
                  true
                );
              }
            } catch (error) {
              console.warn(`Telegram refresh failed for ${timeframe}:`, error);
            }
          }
        })();
        refreshPromises.push(telegramPromise);
      }

      // Refresh Twitter
      if (twitter?.server_id) {
        const twitterPromise = (async () => {
          for (const timeframe of allTimeframes) {
            try {
              if (timeframe === "7d") {
                await fetchTwitterAnalytics(
                  twitter.server_id,
                  "",
                  "",
                  timeframe,
                  true
                );
              } else {
                const dr = getDateRangeFromString(timeframe);
                await fetchTwitterAnalytics(
                  twitter.server_id,
                  dr.from,
                  dr.to,
                  timeframe,
                  true
                );
              }
            } catch (error) {
              console.warn(`Twitter refresh failed for ${timeframe}:`, error);
            }
          }
        })();
        refreshPromises.push(twitterPromise);
      }

      // Refresh Farcaster
      if (farcaster?.server_id) {
        const farcasterPromise = (async () => {
          for (const timeframe of allTimeframes) {
            try {
              if (timeframe === "7d") {
                await fetchFarcasterAnalytics(
                  farcaster.server_id,
                  "",
                  "",
                  timeframe,
                  true
                );
              } else {
                const dr = getDateRangeFromString(timeframe);
                await fetchFarcasterAnalytics(
                  farcaster.server_id,
                  dr.from,
                  dr.to,
                  timeframe,
                  true
                );
              }
            } catch (error) {
              console.warn(`Farcaster refresh failed for ${timeframe}:`, error);
            }
          }
        })();
        refreshPromises.push(farcasterPromise);
      }

      // Wait for all platform refreshes to complete
      await Promise.allSettled(refreshPromises);

      const elapsedSec = ((Date.now() - refreshStart) / 1000).toFixed(1);

      try {
        toast.success("Refresh complete", {
          description: `All platforms and timeframes updated in ${elapsedSec}s`,
        });
      } catch (_) {
        // no-op if toast not available in this context
      }

      // Load current view data after refresh completes
      await loadCurrentViewData();
    } catch (error) {
      console.error("Refresh error:", error);
      try {
        toast.error("Refresh failed", {
          description:
            "Some data may not have been updated properly. Please try again.",
        });
      } catch (_) {
        // no-op if toast not available
      }
    } finally {
      setIsRefreshingAll(false);
      setLastUpdated(new Date().toLocaleString());
    }
  };

  // Separate function to load current view data after refresh
  const loadCurrentViewData = async () => {
    if (!currentPlatform || !dateRange || !serverId) return;

    const platformLower = currentPlatform.toLowerCase();

    try {
      // Clear any existing error states before loading
      if (platformLower === "telegram") {
        setTelegramError(null);
        setIsLoadingTelegram(true);
      } else if (platformLower === "twitter") {
        setTwitterError(null);
        setIsLoadingTwitter(true);
      } else if (platformLower === "farcaster") {
        setFarcasterError(null);
        setIsLoadingFarcaster(true);
      }

      // Add a small delay to prevent race conditions with cache updates
      await new Promise((resolve) => setTimeout(resolve, 500));

      if (platformLower === "telegram") {
        if (dateRange === "7d") {
          await fetchTelegramAnalytics(serverId, "", "", dateRange, false);
        } else {
          const dr = getDateRangeFromString(dateRange);
          await fetchTelegramAnalytics(
            serverId,
            dr.from,
            dr.to,
            dateRange,
            false
          );
        }
      } else if (platformLower === "discord") {
        if (dateRange === "7d") {
          await refresh(
            serverId,
            true,
            undefined,
            undefined,
            platformLower,
            dateRange,
            false
          );
        } else {
          const dr = getDateRangeFromString(dateRange);
          await refresh(
            serverId,
            true,
            dr.from,
            dr.to,
            platformLower,
            dateRange,
            false
          );
        }
      } else if (platformLower === "twitter") {
        if (dateRange === "7d") {
          await fetchTwitterAnalytics(serverId, "", "", dateRange, false);
        } else {
          const dr = getDateRangeFromString(dateRange);
          await fetchTwitterAnalytics(
            serverId,
            dr.from,
            dr.to,
            dateRange,
            false
          );
        }
      } else if (platformLower === "farcaster") {
        if (dateRange === "7d") {
          await fetchFarcasterAnalytics(serverId, "", "", dateRange, false);
        } else {
          const dr = getDateRangeFromString(dateRange);
          await fetchFarcasterAnalytics(
            serverId,
            dr.from,
            dr.to,
            dateRange,
            false
          );
        }
      }
    } catch (error) {
      console.error("Error loading current view data:", error);
      // Handle loading errors appropriately for each platform
      if (platformLower === "telegram") {
        setTelegramError("Failed to load data for current timeframe");
        setIsLoadingTelegram(false);
      } else if (platformLower === "twitter") {
        setTwitterError("Failed to load data for current timeframe");
        setIsLoadingTwitter(false);
      } else if (platformLower === "farcaster") {
        setFarcasterError("Failed to load data for current timeframe");
        setIsLoadingFarcaster(false);
      }
    }
  };

  const transformedData =
    Object.keys(streamingData).length > 0
      ? transformApiResponse({
          foundation: streamingData.foundation || {},
          community: streamingData.community || {},
          content: streamingData.content || {},
          sentiment: streamingData.sentiment || {},
          response: streamingData.response || {},
          sentiment_advanced: streamingData.sentiment_advanced || {},
          activation: streamingData.activation || {},
          voice: streamingData.voice || {},
          moderation: streamingData.moderation || {},
          llm: streamingData.llm || {},
        })
      : null;

  // Use transformed data if available
  const engagementData = transformedData?.engagementData || {};
  const communityHealthData = transformedData?.communityHealthData || {};
  const contentPerformanceData = transformedData?.contentPerformanceData || {};
  const sentimentData = transformedData?.sentimentData || {};
  const trendingTopics = transformedData?.trendingTopics || {};
  const moderationData = transformedData?.moderationData || {};
  const llmSuggestions = (transformedData as any)?.llmSuggestions || {};

  const platformData = {
    engagementData,
    communityHealthData,
    contentPerformanceData,
    sentimentData,
    trendingTopics,
    llmSuggestions,
    moderationData,
    responseTime: {},
    peakTimes: {},
    enhancedEngagement: {},
  };

  // Show loading when checking onboarding status
  if (isLoadingPlatforms) {
    return (
      <TooltipProvider>
        <div className="flex-1 pt-4 md:pt-6 pb-10 mx-auto w-full max-w-5xl min-w-0">
          <div className="text-center py-12">
            <div className="text-lg font-semibold text-muted-foreground mb-2">
              Loading platforms...
            </div>
          </div>
        </div>
      </TooltipProvider>
    );
  }

  return (
    <TooltipProvider>
      <div className="flex-1 pt-4 md:pt-6 pb-10 mx-auto w-full max-w-5xl min-w-0">
        {/* Header */}
        <AnalyticsHeader
          dateRange={dateRange}
          setDateRange={handleDateRangeChange}
          onRefresh={handleRefresh}
          onExport={handleExport}
          isLoading={
            isRefreshingAll ||
            isLoading ||
            isLoadingTelegram ||
            isLoadingTwitter ||
            isLoadingFarcaster
          }
          lastUpdated={lastUpdated}
        />

        {/* Analytics Tabs */}
        {isLoadingPlatforms ? (
          <div className="text-center py-12">
            <div className="text-lg font-semibold text-muted-foreground mb-2">
              Loading platforms...
            </div>
          </div>
        ) : connectedOnly.length === 0 ? (
          <EmptyStateMessage
            title="No Connected Platforms"
            description="Please connect to platforms in Settings to view analytics."
          />
        ) : (
          <Tabs
            value={currentPlatform}
            onValueChange={handlePlatformChange}
            className=""
          >
            <TabsList className="flex mb-[32px] w-full min-h-[20px] bg-[#191A1A] backdrop-blur-sm border border-slate-700/50 rounded-xl p-1 shadow-lg gap-1">
              {connectedOnly.map((platform) => (
                <TabsTrigger
                  key={platform.id}
                  value={platform.platform.toLowerCase()}
                  className="flex items-center justify-center h-full w-full rounded-md px-4 text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/10 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-slate-300 hover:text-white hover:bg-slate-700/20"
                >
                  {platform.name}
                </TabsTrigger>
              ))}
              {connectedOnly.length > 1 && (
                <TabsTrigger
                  value="cross-platform"
                  className="flex items-center justify-center h-full w-full rounded-md px-4 text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/10 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-slate-300 hover:text-white hover:bg-slate-700/20"
                >
                  Cross-Platform
                </TabsTrigger>
              )}
            </TabsList>

            {connectedOnly.map((platform) => (
              <TabsContent
                key={platform.id}
                value={platform.platform.toLowerCase()}
                className="space-y-6 min-h-96"
              >
                {isLoadingPlatforms ? (
                  <AnalyticsSkeletonLoader />
                ) : platform.platform.toLowerCase() === "telegram" ? (
                  isLoadingTelegram ? (
                    <AnalyticsSkeletonLoader />
                  ) : telegramError ? (
                    <div className="text-center py-12">
                      <div className="text-lg font-semibold text-muted-foreground mb-2">
                        Error Loading Analytics
                      </div>
                      <p className="text-muted-foreground mb-4">
                        {telegramError}
                      </p>
                      <Button
                        onClick={() => {
                          setTelegramError(null);
                          fetchTelegramAnalytics(serverId, "", "", dateRange);
                        }}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <TelegramAnalytics
                      data={telegramData}
                      dateRange={dateRange}
                    />
                  )
                ) : platform.platform.toLowerCase() === "twitter" ? (
                  isLoadingTwitter ? (
                    <AnalyticsSkeletonLoader />
                  ) : twitterError ? (
                    <div className="text-center py-12">
                      <div className="text-lg font-semibold text-muted-foreground mb-2">
                        Error Loading Analytics
                      </div>
                      <p className="text-muted-foreground mb-4">
                        {twitterError}
                      </p>
                      <Button
                        onClick={() => {
                          setTwitterError(null);
                          fetchTwitterAnalytics(serverId, "", "", dateRange);
                        }}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <TwitterAnalytics
                      data={twitterData}
                      dateRange={dateRange}
                    />
                  )
                ) : platform.platform.toLowerCase() === "farcaster" ? (
                  isLoadingFarcaster ? (
                    <AnalyticsSkeletonLoader />
                  ) : farcasterError ? (
                    <div className="text-center py-12">
                      <div className="text-lg font-semibold text-muted-foreground mb-2">
                        Error Loading Analytics
                      </div>
                      <p className="text-muted-foreground mb-4">
                        {farcasterError}
                      </p>
                      <Button
                        onClick={() => {
                          setFarcasterError(null);
                          fetchFarcasterAnalytics(serverId, "", "", dateRange);
                        }}
                      >
                        Retry
                      </Button>
                    </div>
                  ) : (
                    <FarcasterAnalytics
                      data={farcasterData}
                      dateRange={dateRange}
                    />
                  )
                ) : platform.platform.toLowerCase() === "discord" ? (
                  isLoading || Object.keys(streamingData).length === 0 ? (
                    <AnalyticsSkeletonLoader />
                  ) : (
                    <PlatformAnalytics
                      platform="discord"
                      data={platformData}
                      dateRange={dateRange}
                    />
                  )
                ) : (
                  <EmptyStateMessage
                    title={`${platform.name} Analytics`}
                    description={`${platform.name} analytics are not available yet. Please check back later.`}
                  />
                )}
              </TabsContent>
            ))}

            {connectedOnly.length > 1 && (
              <TabsContent
                value="cross-platform"
                className="space-y-6 min-h-96"
              >
                <CrossPlatformAnalytics data={{}} />
              </TabsContent>
            )}
          </Tabs>
        )}
      </div>
    </TooltipProvider>
  );
}
