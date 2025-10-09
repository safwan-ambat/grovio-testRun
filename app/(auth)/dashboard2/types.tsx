// types/dashboard.ts

export interface Alert {
    id: string;
    type: 'warning' | 'error' | 'info' | 'success';
    title: string;
    message: string;
    timestamp: Date;
  }
  
  export interface ContentPipeline {
    id: string;
    status: 'draft' | 'review' | 'scheduled' | 'published'|'failed';
    title: string;
    type: 'post' | 'announcement' | 'event' | 'poll';
    scheduledFor?: Date;
    channel?: string;
    progress?: number;
  }
  
  export interface Task {
    id: string;
    title: string;
    status: 'pending' | 'in-progress' | 'completed' | 'failed';
    priority: 'low' | 'medium' | 'high' | 'critical';
    assignee?: string;
    dueDate?: Date;
    automation?: boolean;
    progress?: number;
  }
  
  export interface LiveMetric {
    id: string;
    name: string;
    value: number;
    change: number; // percentage change
    trend: 'up' | 'down' | 'stable';
    unit?: string;
  }
  
  export interface SystemHealth {
    id: string;
    service: string;
    status: 'healthy' | 'degraded' | 'down';
    uptime: number; // percentage
    lastCheck: Date;
    responseTime?: number; // ms
  }
  
  export interface ExecutionLog {
    id: string;
    timestamp: Date;
    action: string;
    status: 'success' | 'error' | 'warning';
    duration: number; // ms
    details?: string;
    userId?: string;
  }
  
  export interface AIInsight {
    id: string;
    type: 'recommendation' | 'prediction' | 'anomaly' | 'optimization';
    title: string;
    description: string;
    confidence: number; // 0-100
    impact: 'low' | 'medium' | 'high';
    timestamp: Date;
  }
  
  export interface ChannelPerformance {
    id: string;
    channelName: string;
    channelType: 'discord' | 'slack' | 'telegram' | 'email';
    metrics: {
      messages: number;
      engagement: number;
      activeUsers: number;
      responseTime: number; // minutes
    };
    trend: {
      messages: number; // percentage
      engagement: number;
      activeUsers: number;
    };
  }
  
  export interface DashboardData {
    alerts: Alert[];
    contentPipeline: ContentPipeline[];
    tasks: Task[];
    liveMetrics: LiveMetric[];
    systemHealth: SystemHealth[];
    executionLogs: ExecutionLog[];
    aiInsights: AIInsight[];
    channelPerformance: ChannelPerformance[];
    lastUpdated: Date;
  }