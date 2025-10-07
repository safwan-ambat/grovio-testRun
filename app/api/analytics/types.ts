// Analytics API Types
export interface AnalyticsEndpointResponse {
  success: boolean;
  server_id: string;
  timeframe: {
    from: string;
    to: string;
    description: string;
    days: number;
  };
  analytics_type: string;
  analytics_data: any;
  calculation_time: number;
  total_metrics: number;
  version: string;
  error?: string;
  endpoint?: string;
}

export interface CombinedAnalyticsData {
  foundation: any;
  voice: any;
  community: any;
  activation: any;
  content: any;
  response: any;
  sentiment: any;
  sentiment_advanced: any;
  llm: any;
  moderation: any;
}

export interface AnalyticsApiResponse {
  success: boolean;
  data: CombinedAnalyticsData;
  server_id: string;
  total_metrics: number;
  successful_calls: number;
  total_calls: number;
  calculation_time: number;
  errors?: Array<{
    endpoint: string;
    error: string;
  }>;
  timestamp: string;
  performance_improvement: string;
}

export interface AnalyticsRequestBody {
  server_id?: string;
  timeframe_from?: string;
  timeframe_to?: string;
  include_ai_metrics?: boolean;
}

// Individual endpoint configurations
export const ANALYTICS_ENDPOINTS = {
  foundation: {
    path: "/dashboard/analytics/foundation",
    metrics: 10,
    estimatedTime: "4-5s",
    requiresAI: false,
  },
  voice: {
    path: "/dashboard/analytics/voice",
    metrics: 6,
    estimatedTime: "3-4s",
    requiresAI: false,
  },
  community: {
    path: "/dashboard/analytics/community",
    metrics: 4,
    estimatedTime: "2-3s",
    requiresAI: false,
  },
  activation: {
    path: "/dashboard/analytics/activation",
    metrics: 4,
    estimatedTime: "2-3s",
    requiresAI: false,
  },
  content: {
    path: "/dashboard/analytics/content",
    metrics: 8,
    estimatedTime: "4-5s",
    requiresAI: false,
  },
  response: {
    path: "/dashboard/analytics/response",
    metrics: 7,
    estimatedTime: "3-4s",
    requiresAI: false,
  },
  sentiment: {
    path: "/dashboard/analytics/sentiment",
    metrics: 3,
    estimatedTime: "10-15s",
    requiresAI: true,
  },
  sentiment_advanced: {
    path: "/dashboard/analytics/sentiment/advanced",
    metrics: 4,
    estimatedTime: "15-20s",
    requiresAI: true,
  },
  llm: {
    path: "/dashboard/analytics/llm",
    metrics: 2,
    estimatedTime: "10-15s",
    requiresAI: true,
  },
  moderation: {
    path: "/dashboard/analytics/moderation",
    metrics: 5,
    estimatedTime: "2-3s",
    requiresAI: false,
  },
} as const;
