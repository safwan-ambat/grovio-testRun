// data/sampleDashboardData.ts
import type { DashboardData } from "@/app/(auth)/dashboard2/types";

export const sampleDashboardData: DashboardData = {
  alerts: [
    {
      id: 'alert-1',
      type: 'warning',
      title: 'Discord API rate limit approaching',
      message: '847/1000 requests used this hour',
      timestamp: new Date(),
    },
    {
      id: 'alert-2',
      type: 'info',
      title: 'Scheduled maintenance',
      message: 'System maintenance scheduled for tonight at 2 AM UTC',
      timestamp: new Date(Date.now() - 3600000),
    },
  ],

  contentPipeline: [
    {
      id: 'content-1',
      status: 'draft',
      title: 'Weekly Community Update',
      type: 'post',
      channel: '#announcements',
      progress: 45,
    },
    {
      id: 'content-2',
      status: 'review',
      title: 'New Feature Launch',
      type: 'announcement',
      scheduledFor: new Date(Date.now() + 86400000),
      channel: '#general',
      progress: 80,
    },
    {
      id: 'content-3',
      status: 'scheduled',
      title: 'Morning Announcement',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(10, 0, 0, 0)), // Today at 10 AM
      channel: '#announcements',
      progress: 100,
    },
    {
      id: 'content-4',
      status: 'published',
      title: 'Daily Welcome Message',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(8, 0, 0, 0)), // Today at 8 AM (already published)
      channel: '#general',
      progress: 100,
    },
    {
      id: 'content-5',
      status: 'published',
      title: 'Morning Stats Update',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(9, 0, 0, 0)), // Today at 9 AM (already published)
      channel: '#announcements',
      progress: 100,
    },
    {
      id: 'content-6',
      status: 'scheduled',
      title: 'Afternoon Community Check-in',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(14, 0, 0, 0)), // Today at 2 PM
      channel: '#general',
      progress: 100,
    },
    {
      id: 'content-7',
      status: 'scheduled',
      title: 'Evening Digest',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(18, 0, 0, 0)), // Today at 6 PM
      channel: '#announcements',
      progress: 100,
    },
    {
      id: 'content-8',
      status: 'scheduled',
      title: 'End of Day Summary',
      type: 'post',
      scheduledFor: new Date(new Date().setHours(20, 0, 0, 0)), // Today at 8 PM
      channel: '#general',
      progress: 100,
    },
  ],

  tasks: [
    {
      id: 'task-1',
      title: 'Review pending member applications',
      status: 'in-progress',
      priority: 'high',
      assignee: 'Admin Bot',
      dueDate: new Date(Date.now() + 43200000),
      automation: true,
      progress: 60,
    },
    {
      id: 'task-2',
      title: 'Update community guidelines',
      status: 'pending',
      priority: 'medium',
      assignee: 'Sarah Chen',
      dueDate: new Date(Date.now() + 86400000),
      automation: false,
      progress: 0,
    },
    {
      id: 'task-3',
      title: 'Process flagged messages',
      status: 'in-progress',
      priority: 'critical',
      assignee: 'Moderation Bot',
      dueDate: new Date(Date.now() + 3600000),
      automation: true,
      progress: 75,
    },
    {
      id: 'task-4',
      title: 'Weekly analytics report',
      status: 'completed',
      priority: 'low',
      assignee: 'Analytics Bot',
      automation: true,
      progress: 100,
    },
  ],

  liveMetrics: [
    {
      id: 'metric-1',
      name: 'Active Users',
      value: 1247,
      change: 12.5,
      trend: 'up',
    },
    {
      id: 'metric-2',
      name: 'Messages Today',
      value: 3891,
      change: -5.2,
      trend: 'down',
    },
    {
      id: 'metric-3',
      name: 'Response Time',
      value: 2.3,
      change: -15.8,
      trend: 'up',
      unit: 'min',
    },
    {
      id: 'metric-4',
      name: 'Automation Rate',
      value: 87,
      change: 3.1,
      trend: 'up',
      unit: '%',
    },
  ],

  systemHealth: [
    {
      id: 'health-1',
      service: 'Discord Bot',
      status: 'healthy',
      uptime: 99.9,
      lastCheck: new Date(),
      responseTime: 45,
    },
    {
      id: 'health-2',
      service: 'Database',
      status: 'healthy',
      uptime: 100,
      lastCheck: new Date(),
      responseTime: 12,
    },
    {
      id: 'health-3',
      service: 'API Gateway',
      status: 'degraded',
      uptime: 95.5,
      lastCheck: new Date(),
      responseTime: 230,
    },
    {
      id: 'health-4',
      service: 'Automation Engine',
      status: 'healthy',
      uptime: 99.7,
      lastCheck: new Date(),
      responseTime: 67,
    },
  ],

  executionLogs: [
    {
      id: 'log-1',
      timestamp: new Date(Date.now() - 120000),
      action: 'Auto-moderation: Message filtered',
      status: 'success',
      duration: 45,
      details: 'Spam message removed from Discord',
      userId: 'user-12345',
    },
    {
      id: 'log-2',
      timestamp: new Date(Date.now() - 300000),
      action: 'Scheduled post published',
      status: 'success',
      duration: 230,
      details: 'Weekly update posted to Twitter',
    },
    {
      id: 'log-3',
      timestamp: new Date(Date.now() - 480000),
      action: 'Member role assignment',
      status: 'error',
      duration: 1200,
      details: 'Failed to assign role on Discord',
      userId: 'user-67890',
    },
    {
      id: 'log-4',
      timestamp: new Date(Date.now() - 600000),
      action: 'Welcome message sent',
      status: 'success',
      duration: 67,
      details: 'New member onboarding on Telegram',
      userId: 'user-54321',
    },
    {
      id: 'log-5',
      timestamp: new Date(Date.now() - 900000),
      action: 'Analytics report generated',
      status: 'warning',
      duration: 3400,
      details: 'Report generated with incomplete data from Farcaster',
    },
    {
      id: 'log-6',
      timestamp: new Date(Date.now() - 1200000),
      action: 'Cross-post automation',
      status: 'success',
      duration: 156,
      details: 'Content shared across Twitter and Telegram',
    },
    {
      id: 'log-7',
      timestamp: new Date(Date.now() - 1500000),
      action: 'Community poll created',
      status: 'success',
      duration: 89,
      details: 'Poll posted on Discord',
    },
    {
      id: 'log-8',
      timestamp: new Date(Date.now() - 1800000),
      action: 'Engagement reminder sent',
      status: 'success',
      duration: 123,
      details: 'Reminder broadcast on Farcaster',
    },
  ],

  aiInsights: [
    {
      id: 'insight-1',
      type: 'recommendation',
      title: 'Optimal posting time detected',
      description: 'Your community is most active between 2-4 PM UTC. Consider scheduling important announcements during this window.',
      confidence: 87,
      impact: 'high',
      timestamp: new Date(Date.now() - 3600000),
    },
    {
      id: 'insight-2',
      type: 'anomaly',
      title: 'Unusual activity spike',
      description: 'Message volume increased by 340% in #general. This may indicate a trending topic or potential spam.',
      confidence: 92,
      impact: 'medium',
      timestamp: new Date(Date.now() - 7200000),
    },
    {
      id: 'insight-3',
      type: 'prediction',
      title: 'Member churn risk',
      description: '15 members showing reduced engagement patterns. Automated re-engagement campaign recommended.',
      confidence: 78,
      impact: 'medium',
      timestamp: new Date(Date.now() - 10800000),
    },
    {
      id: 'insight-4',
      type: 'optimization',
      title: 'Bot response efficiency',
      description: 'Auto-moderation can be improved by updating keyword filters. Estimated 23% efficiency gain.',
      confidence: 95,
      impact: 'high',
      timestamp: new Date(Date.now() - 14400000),
    },
  ],

  channelPerformance: [
    {
      id: 'channel-1',
      channelName: '#general',
      channelType: 'discord',
      metrics: {
        messages: 1247,
        engagement: 78,
        activeUsers: 342,
        responseTime: 2.3,
      },
      trend: {
        messages: 12.5,
        engagement: -3.2,
        activeUsers: 8.7,
      },
    },
    {
      id: 'channel-2',
      channelName: '#announcements',
      channelType: 'discord',
      metrics: {
        messages: 45,
        engagement: 92,
        activeUsers: 567,
        responseTime: 0.5,
      },
      trend: {
        messages: 5.3,
        engagement: 15.8,
        activeUsers: 12.1,
      },
    },
    {
      id: 'channel-3',
      channelName: '#support',
      channelType: 'discord',
      metrics: {
        messages: 892,
        engagement: 65,
        activeUsers: 123,
        responseTime: 4.7,
      },
      trend: {
        messages: -8.4,
        engagement: -12.3,
        activeUsers: -5.6,
      },
    },
    {
      id: 'channel-4',
      channelName: 'Team Slack',
      channelType: 'slack',
      metrics: {
        messages: 2341,
        engagement: 88,
        activeUsers: 45,
        responseTime: 1.2,
      },
      trend: {
        messages: 23.4,
        engagement: 7.9,
        activeUsers: 2.3,
      },
    },
  ],

  lastUpdated: new Date(),
};

// Helper function to simulate API call
export const fetchDashboardData = async (): Promise<DashboardData> => {
  // Simulate API delay
  await new Promise((resolve) => setTimeout(resolve, 500));
  
  // In production, replace this with actual API call:
  // const response = await fetch('/api/dashboard');
  // return response.json();
  
  return {
    ...sampleDashboardData,
    lastUpdated: new Date(),
  };
};