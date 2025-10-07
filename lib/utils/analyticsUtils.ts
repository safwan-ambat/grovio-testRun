// Utility functions for analytics date range and API calls

export interface DateRangeData {
  from: string;
  to: string;
}

/**
 * Convert date range string to actual date objects
 */
export const getDateRangeFromString = (dateRange: string): DateRangeData => {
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
      startDate.setDate(now.getDate() - 7); // Default to 7 days
      startDate.setHours(0, 0, 0, 0);
  }

  return {
    from: startDate
      .toISOString()
      .replace("Z", "")
      .replace(/\.\d{3}/, ""),
    to: now
      .toISOString()
      .replace("Z", "")
      .replace(/\.\d{3}/, ""),
  };
};

/**
 * Get days number from date range string
 */
export const getDaysFromDateRange = (dateRange: string): string => {
  switch (dateRange) {
    case "1d":
      return "1";
    case "7d":
      return "7";
    case "30d":
      return "30";
    case "90d":
      return "90";
    default:
      return "7";
  }
};

/**
 * Build request body for analytics API calls
 */
export const buildAnalyticsRequestBody = (params: {
  serverId?: string;
  dateRange?: string;
  timeframeFrom?: string;
  timeframeTo?: string;
  platform?: string;
  includeAI?: boolean;
  forceRefresh?: boolean;
  identifier?: string;
}) => {
  const {
    serverId,
    dateRange,
    timeframeFrom,
    timeframeTo,
    platform,
    includeAI = true,
    forceRefresh = false,
    identifier,
  } = params;

  const requestBody: any = {};

  // Add server/identifier based on API type
  if (serverId) requestBody.server_id = serverId;
  if (identifier) requestBody.identifier = identifier;

  // Add date range parameters
  if (dateRange) {
    requestBody.date_range = dateRange;
  } else if (timeframeFrom && timeframeTo) {
    requestBody.timeframe_from = timeframeFrom;
    requestBody.timeframe_to = timeframeTo;
  }

  // Add platform if specified
  if (platform) requestBody.platform = platform;

  // Add AI metrics flag
  if (includeAI) requestBody.include_ai_metrics = true;

  // Add force refresh flag
  if (forceRefresh) requestBody.force_refresh = true;

  return requestBody;
};

/**
 * Generic analytics API call function
 */
export const callAnalyticsAPI = async (
  endpoint: string,
  requestBody: any
): Promise<any> => {
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(requestBody),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`HTTP error! status: ${response.status} - ${errorText}`);
  }

  return response.json();
};

/**
 * Check if stored data exists for a platform and date range
 */
export const getStoredPlatformData = (
  store: Record<string, Record<string, any>>,
  platform: string,
  dateRange: string
): any | null => {
  return store[platform]?.[dateRange] || null;
};

/**
 * Update platform data store
 */
export const updatePlatformDataStore = (
  currentStore: Record<string, Record<string, any>>,
  platform: string,
  dateRange: string,
  data: any
): Record<string, Record<string, any>> => {
  return {
    ...currentStore,
    [platform]: {
      ...currentStore[platform],
      [dateRange]: data,
    },
  };
};

/**
 * Format error message consistently
 */
export const formatAnalyticsError = (
  error: unknown,
  platform: string
): string => {
  if (error instanceof Error) {
    return error.message;
  }
  return `Failed to load ${platform} analytics`;
};