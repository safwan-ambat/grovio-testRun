/**
 * Cache key configuration for analytics data
 */

export enum Platform {
  DISCORD = "discord",
  TELEGRAM = "telegram",
  TWITTER = "twitter",
  FARCASTER = "farcaster",
  CROSS_PLATFORM = "cross-platform",
  ALL = "all",
}

export enum DateRange {
  LAST_1_DAY = "1d", // 24 hours
  LAST_7_DAYS = "7d", // 7 days (default)
  LAST_30_DAYS = "30d", // 30 days
  LAST_90_DAYS = "90d", // 90 days
  LAST_6_MONTHS = "last-6-months",
  LAST_YEAR = "last-year",
  CUSTOM = "custom",
  DEFAULT = "7d", // Default to 7 days
}

export enum AnalyticsEndpoint {
  FOUNDATION = "foundation",
  VOICE = "voice",
  COMMUNITY = "community",
  ACTIVATION = "activation",
  CONTENT = "content",
  RESPONSE = "response",
  SENTIMENT = "sentiment",
  SENTIMENT_ADVANCED = "sentiment_advanced",
  LLM = "llm",
  MODERATION = "moderation",
}

/**
 * TTL (Time To Live) configurations in seconds
 * NOTE: These are kept for backward compatibility but are no longer used by default.
 * Cache now persists infinitely until manually refreshed via refresh button.
 */
export const CacheTTL = {
  // Short-lived cache for real-time data
  REAL_TIME: 300, // 5 minutes

  // Medium-lived cache for frequently accessed data
  FREQUENT: 1800, // 30 minutes

  // Standard cache for regular analytics
  STANDARD: 3600, // 1 hour

  // Long-lived cache for historical data
  HISTORICAL: 7200, // 2 hours

  // Extended cache for rarely changing data
  EXTENDED: 21600, // 6 hours

  // Daily cache for aggregated data
  DAILY: 86400, // 24 hours
} as const;

/**
 * Cache TTL mapping for different analytics endpoints
 * NOTE: These values are kept for backward compatibility but are no longer used by default.
 * Cache now persists infinitely until manually refreshed via refresh button.
 */
export const EndpointCacheTTL: Record<AnalyticsEndpoint, number> = {
  [AnalyticsEndpoint.FOUNDATION]: CacheTTL.STANDARD,
  [AnalyticsEndpoint.VOICE]: CacheTTL.FREQUENT,
  [AnalyticsEndpoint.COMMUNITY]: CacheTTL.STANDARD,
  [AnalyticsEndpoint.ACTIVATION]: CacheTTL.FREQUENT,
  [AnalyticsEndpoint.CONTENT]: CacheTTL.STANDARD,
  [AnalyticsEndpoint.RESPONSE]: CacheTTL.FREQUENT,
  [AnalyticsEndpoint.SENTIMENT]: CacheTTL.EXTENDED, // AI-heavy, cache longer
  [AnalyticsEndpoint.SENTIMENT_ADVANCED]: CacheTTL.EXTENDED,
  [AnalyticsEndpoint.LLM]: CacheTTL.EXTENDED,
  [AnalyticsEndpoint.MODERATION]: CacheTTL.STANDARD,
};

/**
 * Cache TTL mapping for different date ranges - Optimized for user experience
 * NOTE: These values are kept for backward compatibility but are no longer used by default.
 * Cache now persists infinitely until manually refreshed via refresh button.
 */
export const DateRangeCacheTTL: Partial<Record<DateRange, number>> = {
  [DateRange.LAST_1_DAY]: CacheTTL.FREQUENT, // 24 hours - increased from REAL_TIME for better UX
  [DateRange.LAST_7_DAYS]: CacheTTL.STANDARD, // 7 days (default) - increased for better UX
  [DateRange.LAST_30_DAYS]: CacheTTL.HISTORICAL, // 30 days - increased from STANDARD
  [DateRange.LAST_90_DAYS]: CacheTTL.EXTENDED, // 90 days - increased from HISTORICAL
  [DateRange.LAST_6_MONTHS]: CacheTTL.DAILY,
  [DateRange.LAST_YEAR]: CacheTTL.DAILY,
  [DateRange.CUSTOM]: CacheTTL.STANDARD,
  // Note: DEFAULT has same value as LAST_7_DAYS ("7d"), so we use the LAST_7_DAYS entry
};

/**
 * Platform-specific cache configurations
 * NOTE: defaultTTL values are kept for backward compatibility but are no longer used by default.
 * Cache now persists infinitely until manually refreshed via refresh button.
 */
export const PlatformCacheConfig = {
  [Platform.DISCORD]: {
    defaultTTL: CacheTTL.STANDARD,
    endpoints: Object.values(AnalyticsEndpoint) as AnalyticsEndpoint[],
    supportedDateRanges: Object.values(DateRange) as DateRange[],
  },
  [Platform.TELEGRAM]: {
    defaultTTL: CacheTTL.STANDARD,
    endpoints: [
      AnalyticsEndpoint.FOUNDATION,
      AnalyticsEndpoint.COMMUNITY,
      AnalyticsEndpoint.CONTENT,
      AnalyticsEndpoint.MODERATION,
    ] as AnalyticsEndpoint[],
    supportedDateRanges: Object.values(DateRange) as DateRange[],
  },
  [Platform.TWITTER]: {
    defaultTTL: CacheTTL.FREQUENT,
    endpoints: [
      AnalyticsEndpoint.FOUNDATION,
      AnalyticsEndpoint.CONTENT,
      AnalyticsEndpoint.SENTIMENT,
    ] as AnalyticsEndpoint[],
    supportedDateRanges: [
      DateRange.LAST_7_DAYS,
      DateRange.LAST_30_DAYS,
      DateRange.CUSTOM,
    ] as DateRange[],
  },
  [Platform.FARCASTER]: {
    defaultTTL: CacheTTL.STANDARD,
    endpoints: [
      AnalyticsEndpoint.FOUNDATION,
      AnalyticsEndpoint.CONTENT,
      AnalyticsEndpoint.SENTIMENT,
    ] as AnalyticsEndpoint[],
    supportedDateRanges: Object.values(DateRange) as DateRange[],
  },
  [Platform.CROSS_PLATFORM]: {
    defaultTTL: CacheTTL.HISTORICAL,
    endpoints: [
      AnalyticsEndpoint.FOUNDATION,
      AnalyticsEndpoint.COMMUNITY,
      AnalyticsEndpoint.CONTENT,
    ] as AnalyticsEndpoint[],
    supportedDateRanges: Object.values(DateRange) as DateRange[],
  },
  [Platform.ALL]: {
    defaultTTL: CacheTTL.STANDARD,
    endpoints: Object.values(AnalyticsEndpoint) as AnalyticsEndpoint[],
    supportedDateRanges: Object.values(DateRange) as DateRange[],
  },
};

/**
 * Helper function to map string timeframes to DateRange enums
 */
export function mapTimeframeToDateRange(timeframe: string): DateRange {
  switch (timeframe) {
    case "1d":
      return DateRange.LAST_1_DAY;
    case "7d":
      return DateRange.LAST_7_DAYS;
    case "30d":
      return DateRange.LAST_30_DAYS;
    case "90d":
      return DateRange.LAST_90_DAYS;
    case "6m":
    case "6months":
      return DateRange.LAST_6_MONTHS;
    case "1y":
    case "1year":
      return DateRange.LAST_YEAR;
    default:
      return DateRange.DEFAULT;
  }
}

/**
 * Helper function to get optimal TTL for a specific cache scenario
 * NOTE: This function is kept for backward compatibility but returns values that are no longer used by default.
 * Cache now persists infinitely until manually refreshed via refresh button.
 */
export function getOptimalTTL(
  platform: Platform,
  dateRange: DateRange,
  endpoint?: AnalyticsEndpoint
): number {
  // Priority order: endpoint-specific > date-range-specific > platform-default
  if (endpoint && EndpointCacheTTL[endpoint]) {
    return EndpointCacheTTL[endpoint];
  }

  const dateTTL = DateRangeCacheTTL[dateRange];
  if (dateTTL !== undefined) {
    return dateTTL;
  }

  return PlatformCacheConfig[platform]?.defaultTTL || CacheTTL.STANDARD;
}

/**
 * Helper function to validate if an endpoint is supported for a platform
 */
export function isEndpointSupportedForPlatform(
  platform: Platform,
  endpoint: AnalyticsEndpoint
): boolean {
  const config = PlatformCacheConfig[platform];
  return config?.endpoints.includes(endpoint) || false;
}

/**
 * Helper function to validate if a date range is supported for a platform
 */
export function isDateRangeSupportedForPlatform(
  platform: Platform,
  dateRange: DateRange
): boolean {
  const config = PlatformCacheConfig[platform];
  return config?.supportedDateRanges.includes(dateRange) || false;
}

/**
 * Get cache key prefix for different cache types
 */
export const CacheKeyPrefix = {
  ANALYTICS: "analytics",
  DASHBOARD: "dashboard",
  STREAMING: "streaming",
  PARALLEL: "parallel",
  SINGLE: "single",
} as const;

export type CacheKeyPrefixType =
  (typeof CacheKeyPrefix)[keyof typeof CacheKeyPrefix];
