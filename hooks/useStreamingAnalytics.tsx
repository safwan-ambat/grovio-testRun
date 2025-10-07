import { useState, useEffect, useCallback } from "react";

interface StreamingData {
  foundation?: any;
  voice?: any;
  community?: any;
  activation?: any;
  content?: any;
  response?: any;
  sentiment?: any;
  sentiment_advanced?: any;
  llm?: any;
  moderation?: any;
}

interface StreamingState {
  data: StreamingData;
  loading: {
    foundation: boolean;
    voice: boolean;
    community: boolean;
    activation: boolean;
    content: boolean;
    response: boolean;
    sentiment: boolean;
    sentiment_advanced: boolean;
    llm: boolean;
    moderation: boolean;
  };
  errors: Record<string, string>;
  isLoading: boolean;
  totalMetrics: number;
  calculationTime: number;
  performanceImprovement: string;
  lastFetched: Date | null;
  needsInitialFetch: boolean;
}

const initialLoadingState = {
  foundation: false,
  voice: false,
  community: false,
  activation: false,
  content: false,
  response: false,
  sentiment: false,
  sentiment_advanced: false,
  llm: false,
  moderation: false,
};

// Removed localStorage key generation - now using server-side Redis caching

export const useStreamingAnalytics = (
  platform?: string,
  dateRange?: string
) => {
  const [state, setState] = useState<StreamingState>({
    data: {},
    loading: initialLoadingState,
    errors: {},
    isLoading: false,
    totalMetrics: 0,
    calculationTime: 0,
    performanceImprovement: "",
    lastFetched: null,
    needsInitialFetch: true, // Indicates data needs to be fetched
  });

  const fetchAnalytics = useCallback(
    async (
      serverId?: string,
      includeAI = false,
      timeframeFrom?: string,
      timeframeTo?: string,
      fetchPlatform?: string,
      fetchDateRange?: string
    ) => {
      // Reset state and start loading
      setState((prev) => ({
        ...prev,
        data: {},
        loading: initialLoadingState,
        errors: {},
        isLoading: true,
        totalMetrics: 0,
        calculationTime: 0,
        performanceImprovement: "",
      }));

      // Set loading states for endpoints we expect to call
      const expectedEndpoints = [
        "foundation",
        "voice",
        "community",
        "activation",
        "content",
        "response",
        "moderation",
        "sentiment",
        "sentiment_advanced",
        "llm",
      ];
      // Always include AI endpoints regardless of includeAI flag

      setState((prev) => ({
        ...prev,
        loading: {
          ...prev.loading,
          ...Object.fromEntries(expectedEndpoints.map((ep) => [ep, true])),
        },
      }));

      try {
        const requestBody: any = {
          server_id: serverId,
          include_ai_metrics: true, // Always include AI metrics
        };

        // Prefer normalized date_range for cache key consistency
        if (fetchDateRange) {
          requestBody.date_range = fetchDateRange;
        } else {
          // Only include explicit timeframe when no date_range provided
          if (timeframeFrom) {
            requestBody.timeframe_from = timeframeFrom;
          }
          if (timeframeTo) {
            requestBody.timeframe_to = timeframeTo;
          }
        }

        // Add platform parameter for caching
        if (fetchPlatform) {
          requestBody.platform = fetchPlatform;
        }

        const response = await fetch("/api/analytics/parallel", {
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



        if (result.success) {
          // Update state with all successful results
          const newData: StreamingData = {};
          const newLoading = { ...initialLoadingState };
          const newErrors: Record<string, string> = {};

          // Process successful results
          // Check if data has the nested structure (fresh fetch) or flat structure (cached)
          if (result.data) {
            Object.entries(result.data).forEach(
              ([key, value]: [string, any]) => {
                // Handle both cached (flat) and fresh (nested) data structures
                if (value && typeof value === "object") {
                  // If value has a 'data' property, use it (fresh fetch)
                  // Otherwise, use the value directly (cached)
                  newData[key as keyof StreamingData] =
                    value.data !== undefined ? value.data : value;
                  newLoading[key as keyof typeof newLoading] = false;
                }
              }
            );
          }

          // Process errors
          if (result.errors) {
            result.errors.forEach((error: any) => {
              const endpointKey = Object.keys(initialLoadingState).find((key) =>
                error.endpoint.includes(key)
              );
              if (endpointKey) {
                newErrors[endpointKey] = error.error;
                newLoading[endpointKey as keyof typeof newLoading] = false;
              }
            });
          }

          const fetchTime = new Date();



          setState((prev) => ({
            ...prev,
            data: newData,
            loading: newLoading,
            errors: newErrors,
            isLoading: false,
            totalMetrics: result.total_metrics || 0,
            calculationTime: result.calculation_time || 0,
            performanceImprovement: result.performance_improvement || "",
            lastFetched: fetchTime,
            needsInitialFetch: false, // Data has been fetched
          }));

          // Data is now cached server-side with Redis - no localStorage needed


        } else {
          throw new Error(result.error || "Failed to fetch analytics data");
        }
      } catch (error) {
        // Set all loading states to false and add general error
        setState((prev) => ({
          ...prev,
          loading: initialLoadingState,
          errors: {
            general: error instanceof Error ? error.message : "Unknown error",
          },
          isLoading: false,
        }));
      }
    },
    [] // No dependencies needed
  );

  // Only fetch when refresh is called
  const refresh = useCallback(
    async (
      serverId?: string,
      includeAI = false,
      timeframeFrom?: string,
      timeframeTo?: string,
      refreshPlatform?: string,
      refreshDateRange?: string,
      force?: boolean
    ) => {
      if (!refreshPlatform || !refreshDateRange) return;



      // Clear cached data before refresh
      // Data is now cached server-side with Redis - no localStorage cleanup needed

      // Reset state and start loading
      setState((prev) => ({
        ...prev,
        data: {},
        loading: initialLoadingState,
        errors: {},
        isLoading: true,
        totalMetrics: 0,
        calculationTime: 0,
        performanceImprovement: "",
        needsInitialFetch: false,
      }));
      // Set loading states for endpoints we expect to call
      const expectedEndpoints = [
        "foundation",
        "voice",
        "community",
        "activation",
        "content",
        "response",
        "moderation",
        "sentiment",
        "sentiment_advanced",
        "llm",
      ];
      // Always include AI endpoints regardless of includeAI flag

      setState((prev) => ({
        ...prev,
        loading: {
          ...prev.loading,
          ...Object.fromEntries(expectedEndpoints.map((ep) => [ep, true])),
        },
      }));

      try {
        const requestBody: any = {
          server_id: serverId,
          include_ai_metrics: true, // Always include AI metrics
        };

        // Prefer normalized date_range for cache key consistency
        if (refreshDateRange) {
          requestBody.date_range = refreshDateRange;
        } else {
          // Only include explicit timeframe when no date_range provided
          if (timeframeFrom) {
            requestBody.timeframe_from = timeframeFrom;
          }
          if (timeframeTo) {
            requestBody.timeframe_to = timeframeTo;
          }
        }

        // Add platform parameter for caching
        if (refreshPlatform) {
          requestBody.platform = refreshPlatform;
        }

        // Add force refresh parameter to bypass cache
        if (force) {
          requestBody.force_refresh = true;
        }



        const response = await fetch("/api/analytics/parallel", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(requestBody),
        });

        if (!response.ok) {
          throw new Error(`HTTP error! status: ${response.status}`);
        }

        const result = await response.json();



        if (result.success) {
          // Update state with all successful results
          const newData: StreamingData = {};
          const newLoading = { ...initialLoadingState };
          const newErrors: Record<string, string> = {};

          // Process successful results
          // Check if data has the nested structure (fresh fetch) or flat structure (cached)
          if (result.data) {
            Object.entries(result.data).forEach(
              ([key, value]: [string, any]) => {
                // Handle both cached (flat) and fresh (nested) data structures
                if (value && typeof value === "object") {
                  // If value has a 'data' property, use it (fresh fetch)
                  // Otherwise, use the value directly (cached)
                  newData[key as keyof StreamingData] =
                    value.data !== undefined ? value.data : value;
                  newLoading[key as keyof typeof newLoading] = false;
                }
              }
            );
          }

          // Process errors
          if (result.errors) {
            result.errors.forEach((error: any) => {
              const endpointKey = Object.keys(initialLoadingState).find((key) =>
                error.endpoint.includes(key)
              );
              if (endpointKey) {
                newErrors[endpointKey] = error.error;
                newLoading[endpointKey as keyof typeof newLoading] = false;
              }
            });
          }

          const fetchTime = new Date();



          setState((prev) => ({
            ...prev,
            data: newData,
            loading: newLoading,
            errors: newErrors,
            isLoading: false,
            totalMetrics: result.total_metrics || 0,
            calculationTime: result.calculation_time || 0,
            performanceImprovement: result.performance_improvement || "",
            lastFetched: fetchTime,
            needsInitialFetch: false, // Data has been fetched
          }));

          // Data is now cached server-side with Redis - no localStorage needed


        } else {
          throw new Error(result.error || "Failed to fetch analytics data");
        }
      } catch (error) {
        // Set all loading states to false and add general error
        setState((prev) => ({
          ...prev,
          loading: initialLoadingState,
          errors: {
            general: error instanceof Error ? error.message : "Unknown error",
          },
          isLoading: false,
        }));
      }
    },
    []
  );

  // Helper function to check if a specific section is ready
  const isSectionReady = useCallback(
    (section: keyof StreamingData) => {
      return (
        !state.loading[section] &&
        (state.data[section] || state.errors[section])
      );
    },
    [state.loading, state.data, state.errors]
  );

  // Helper function to get section data
  const getSectionData = useCallback(
    (section: keyof StreamingData) => {
      return {
        data: state.data[section],
        loading: state.loading[section],
        error: state.errors[section],
        ready: isSectionReady(section),
      };
    },
    [state.data, state.loading, state.errors, isSectionReady]
  );

  // Platform/DateRange change effect - data is now cached server-side
  useEffect(() => {
    if (!platform || !dateRange) return;

    // Reset state for new platform/dateRange - data will be fetched from server cache
    setState((prev) => ({
      ...prev,
      data: {},
      lastFetched: null,
      needsInitialFetch: true, // Indicate that data needs to be fetched
      loading: initialLoadingState,
      errors: {},
      isLoading: false,
    }));
  }, [platform, dateRange]);

  // Data is now cached server-side with Redis - no localStorage needed

  // Auto-trigger fetch when needed
  useEffect(() => {
    if (platform && dateRange && state.needsInitialFetch) {
      // Don't auto-fetch here - let the parent component control when to fetch
      // This just resets the needsInitialFetch flag after platform/dateRange change
    }
  }, [platform, dateRange, state.needsInitialFetch]);

  return {
    ...state,
    fetchAnalytics,
    refresh,
    isSectionReady,
    getSectionData,
  };
};
