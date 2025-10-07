"use client";

import type React from "react";
import { useCallback, useEffect, useState } from "react";
import {
  Users,
  Heart,
  MessageSquare,
  Target,
  Megaphone,
  Rocket,
  Gift,
  MessageCircle,
  Send,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  RefreshCw,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
// import { useDashboard } from "@/app/contexts/DashboardContext";
import { useRouter } from "next/navigation";
import { useAuth } from "@clerk/nextjs";
import {
  ActionType,
  ActionCommand,
  AlertAction,
  SuggestedAction,
  QuickAction,
} from "@/types/actions";
import { createActionContext, generateVioModeUrl } from "@/lib/actionUtils";
import { useVioNavigation } from "@/lib/vioNavigation";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { useGrovioContext } from "@/context/CreateContext";
import { getSocialDynamic, SocialPlatform } from "@/action/getSocialDynamic";
import { usePersistedState } from "@/hooks/usePersistedState";

// Import the extracted components
import { MetricCard } from "@/components/dashboard-components/metricCard";
import { AlertCard } from "@/components/dashboard-components/alertCard";
import { ActionCard } from "@/components/dashboard-components/actionCard";
import { ActivityItem } from "@/components/dashboard-components/activityItem";
import { QuickActionCard } from "@/components/dashboard-components/quikactionCard";
import { ChannelHealthCard } from "@/components/dashboard-components/channelHeathCard";
import { Carousel } from "@/components/dashboard-components/carousel";
import { SetActiveOrgOnMount } from "@/components/SetActiveOrgOnMount";
import { useCredit } from "@/app/CreditManager";

// Skeleton Components
const MetricCardSkeleton = () => (
  <Card className="h-full">
    <CardContent className="p-6">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-4 w-16" />
        </div>
        <div className="space-y-2">
          <Skeleton className="h-8 w-20" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-4 rounded" />
            <Skeleton className="h-4 w-12" />
          </div>
        </div>
        <Skeleton className="h-12 w-full rounded" />
      </div>
    </CardContent>
  </Card>
);

const AlertCardSkeleton = () => (
  <Card className="h-full">
    <CardContent className="p-4">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-24" />
          <Skeleton className="h-5 w-5 rounded" />
        </div>
        <Skeleton className="h-6 w-16" />
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-8 w-full rounded" />
        <Skeleton className="h-8 w-20 rounded" />
      </div>
    </CardContent>
  </Card>
);

const ActionCardSkeleton = () => (
  <Card className="h-full">
    <CardContent className="p-4">
      <div className="flex items-center gap-4">
        <Skeleton className="h-10 w-10 rounded-lg" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-full" />
          <div className="flex items-center gap-2">
            <Skeleton className="h-4 w-16" />
            <Skeleton className="h-5 w-12 rounded" />
          </div>
        </div>
        <Skeleton className="h-8 w-16 rounded" />
      </div>
    </CardContent>
  </Card>
);

const ActivityItemSkeleton = () => (
  <div className="flex items-center gap-3 p-3">
    <Skeleton className="h-8 w-8 rounded-lg" />
    <div className="flex-1 space-y-1">
      <Skeleton className="h-4 w-48" />
      <Skeleton className="h-3 w-24" />
    </div>
    <Skeleton className="h-6 w-6 rounded" />
  </div>
);

const QuickActionCardSkeleton = () => (
  <Card className="h-full cursor-pointer hover:shadow-md transition-shadow">
    <CardContent className="p-4 text-center space-y-3">
      <Skeleton className="h-10 w-10 rounded-lg mx-auto" />
      <div className="space-y-2">
        <Skeleton className="h-4 w-20 mx-auto" />
        <Skeleton className="h-3 w-full" />
      </div>
    </CardContent>
  </Card>
);

const ChannelHealthCardSkeleton = () => (
  <Card className="h-full">
    <CardContent className="p-4">
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-5 w-20" />
          <Skeleton className="h-4 w-4 rounded" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center space-y-1">
            <Skeleton className="h-6 w-12 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
          <div className="text-center space-y-1">
            <Skeleton className="h-6 w-12 mx-auto" />
            <Skeleton className="h-3 w-16 mx-auto" />
          </div>
          <div className="text-center space-y-1">
            <Skeleton className="h-6 w-8 mx-auto" />
            <Skeleton className="h-3 w-12 mx-auto" />
          </div>
        </div>
        <Skeleton className="h-8 w-full rounded" />
      </div>
    </CardContent>
  </Card>
);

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

const DashboardSkeletonLoader = () => (
  <div className="flex-1 mx-auto space-y-6 p-4 md:p-6 max-w-5xl justify-center">
    {/* Page Header Skeleton */}
    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-64" />
        <Skeleton className="h-9 w-48" />
      </div>
      <div className="flex items-center gap-4">
        <Skeleton className="h-4 w-32" />
        <Skeleton className="h-9 w-20" />
      </div>
    </div>

    {/* Growth Snapshot Skeleton */}
    <section className="space-y-4">
      <Skeleton className="h-7 w-40" />
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <MetricCardSkeleton key={i} />
        ))}
      </div>
    </section>

    {/* Critical Alerts Skeleton */}
    <section className="space-y-4">
      <Skeleton className="h-7 w-48" />
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <AlertCardSkeleton key={i} />
        ))}
      </div>
    </section>

    {/* Two Column Layout Skeleton */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Suggested Actions Skeleton */}
      <section className="space-y-4">
        <Skeleton className="h-7 w-40" />
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, i) => (
            <ActionCardSkeleton key={i} />
          ))}
        </div>
      </section>

      {/* Recent Activity Skeleton */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <Skeleton className="h-7 w-36" />
          <Skeleton className="h-8 w-8 rounded" />
        </div>
        <Card>
          <CardContent className="p-4">
            <div className="space-y-3">
              {Array.from({ length: 3 }).map((_, i) => (
                <ActivityItemSkeleton key={i} />
              ))}
            </div>
          </CardContent>
        </Card>
      </section>
    </div>

    {/* Quick Actions Skeleton */}
    <section className="space-y-4">
      <Skeleton className="h-7 w-32" />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <QuickActionCardSkeleton key={i} />
        ))}
      </div>
    </section>

    {/* Channel Health Skeleton */}
    <section className="space-y-4">
      <div className="flex items-center justify-between">
        <Skeleton className="h-7 w-36" />
        <Skeleton className="h-8 w-8 rounded" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 3 }).map((_, i) => (
          <ChannelHealthCardSkeleton key={i} />
        ))}
      </div>
    </section>
  </div>
);

// Map of icon types to components
const iconMap: { [key: string]: React.ComponentType<any> } = {
  "📈": Target,
  "💬": MessageSquare,
  "👥": Users,
  "🏥": Heart,
  default: MessageCircle,
};

// Map of quick action types to icons (removed - now handled internally)
const quickActionIconMap: { [key: string]: React.ComponentType<any> } = {
  announce: Megaphone,
  campaign: Rocket,
  reward: Gift,
  poll_ama: MessageCircle,
  reactivate: Send,
};

// Quick action color mapping (removed - now handled internally)
const quickActionColors: { [key: string]: string } = {
  announce: "bg-blue-500",
  campaign: "bg-green-500",
  reward: "bg-purple-500",
  poll_ama: "bg-orange-500",
  reactivate: "bg-pink-500",
};

// Removed localStorage key generation - now using server-side Redis caching

export default function DashboardPage() {
  const { social: socialData, isLoading: isSocialLoading } = useGrovioContext();
  const [dashboardData, setDashboardData] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [selectedSocial, setSelectedSocial] = useState<string | null>(null);
  const [connectedPlatforms, setConnectedPlatforms] = useState<
    SocialPlatform[]
  >([]);
  const [isLoadingPlatforms, setIsLoadingPlatforms] = useState(true);
  const [currentPlatform, setCurrentPlatform] = useState<string>("");

  const router = useRouter();
  // Clerk auth state to ensure orgId is ready
  const { orgId, isLoaded: authLoaded } = useAuth();

  // Use the new VIO navigation hook
  const { navigateToVioMode } = useVioNavigation();

  const [selectedAlert, setSelectedAlert] = useState<any>(null);
  const [selectedAction, setSelectedAction] = useState<any>(null);
  const [selectedQuickAction, setSelectedQuickAction] = useState<any>(null);
  const [isActivityExpanded, setIsActivityExpanded] = useState(false);
  const [isChannelExpanded, setIsChannelExpanded] = useState(true);
  const [isNavigating, setIsNavigating] = useState(false);

  // Fetch connected platforms
  useEffect(() => {
    const fetchPlatforms = async () => {
      try {
        setIsLoadingPlatforms(true);
        const platforms = await getSocialDynamic(true); // Only get connected platforms
        setConnectedPlatforms(platforms);

        // Set the first platform as default if available
        if (platforms.length > 0) {
          setCurrentPlatform(platforms[0].platform.toLowerCase());
          setSelectedSocial(platforms[0].server_id);
        }
      } catch (error) {
        console.error("Error fetching platforms:", error);
      } finally {
        setIsLoadingPlatforms(false);
      }
    };

    fetchPlatforms();
  }, []);

  // Use only real platforms from social; do not inject test Farcaster entries

  // Fetch dashboard data for a platform - now cached server-side
  const fetchDashboardData = useCallback(
    async (serverId?: string, platformTypeOverride?: string) => {
      try {
        setIsLoading(true);
        const targetServerId = serverId || selectedSocial;
        const platformInfo = connectedPlatforms.find(
          (p) => p.server_id === targetServerId
        );
        const platformType =
          platformTypeOverride || platformInfo?.platform?.toLowerCase();
        let apiEndpoint: string;
        let requestBody: any;

        if (platformType === "telegram") {
          apiEndpoint = "/api/dashboard/telegram";
          requestBody = {
            chat_id: targetServerId,
            server_id: targetServerId,
          };
        } else if (platformType === "twitter") {
          apiEndpoint = "/api/dashboard/twitter";
          requestBody = {
            identifier: targetServerId,
          };
        } else if (platformType === "farcaster") {
          apiEndpoint = "/api/dashboard/farcaster";
          requestBody = {
            // Farcaster uses fid as identifier
            fid: targetServerId,
            identifier: targetServerId,
          };
        } else {
          apiEndpoint = "/api/dashboard";
          requestBody = {
            server_id: targetServerId,
          };
        }

        const response = await fetch(apiEndpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(requestBody),
        });
        const result = await response.json();
        if (!response.ok || !result.success) {
          throw new Error(result.error || "Failed to fetch dashboard data");
        }
        setDashboardData(result.data);
        setLastFetched(new Date());
      } catch (err) {
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    },
    [selectedSocial, connectedPlatforms]
  );
  // On platform switch, fetch data (now cached server-side)
  useEffect(() => {
    if (!currentPlatform) return;

    // Data is now cached server-side with Redis - fetch directly
    if (selectedSocial) {
      fetchDashboardData(selectedSocial, currentPlatform);
    }
    // eslint-disable-next-line
  }, [currentPlatform, selectedSocial]);

  // On refresh button, always fetch from API
  const handleRefresh = () => {
    if (selectedSocial && currentPlatform) {
      fetchDashboardData(selectedSocial, currentPlatform);
    }
  };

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

  // Generic action handler for all dashboard actions using the new VIO navigation utility
  const handleActionClick = async (actionData: any, actionType: ActionType) => {
    try {
      setIsNavigating(true);

      // Create action context based on type
      let typedAction: AlertAction | SuggestedAction | QuickAction;

      switch (actionType) {
        case ActionType.ALERT_RESOLVE:
          typedAction = {
            ...actionData,
            type: ActionType.ALERT_RESOLVE,
            command: ActionCommand.RESOLVE,
            severity: actionData.severity || "high",
            metric: actionData.metric || "",
            details: actionData.details || actionData.description,
          } as AlertAction;
          break;
        case ActionType.SUGGESTED_ACTION:
          typedAction = {
            ...actionData,
            type: ActionType.SUGGESTED_ACTION,
            command: ActionCommand.EXECUTE,
            priority: actionData.priority || "medium",
            expectedImpact: actionData.metric || "",
            category: "suggested_action",
          } as SuggestedAction;
          break;
        case ActionType.QUICK_ACTION:
          typedAction = {
            ...actionData,
            type: ActionType.QUICK_ACTION,
            command: ActionCommand.LAUNCH,
            icon: actionData.icon || "default",
            color: actionData.color || "bg-gray-500",
          } as QuickAction;
          break;
        default:
          throw new Error(`Unsupported action type: ${actionType}`);
      }

      // Use the new VIO navigation utility
      await navigateToVioMode({
        prompt: `${typedAction.title}: ${typedAction.description}`,
        title: typedAction.title,
        description: typedAction.description,
        icon:
          typedAction.type === ActionType.QUICK_ACTION
            ? (typedAction as QuickAction).icon
            : "default",
        color:
          typedAction.type === ActionType.QUICK_ACTION
            ? (typedAction as QuickAction).color
            : "bg-blue-500",
        source: "dashboard",
        userContext: {
          selectedServer: selectedSocial || undefined,
          currentPage: "dashboard",
        },
      });

      // Close any open modals
      setSelectedAlert(null);
      setSelectedAction(null);
      setSelectedQuickAction(null);
    } catch (error) {
      console.error("Error handling action:", error);
      // Could add toast notification here
    } finally {
      setIsNavigating(false);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority.toLowerCase()) {
      case "urgent":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "high":
        return "bg-orange-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      case "medium":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  // Generate sparkline data
  const generateSparklineData = (value: number, trend: string) => {
    const points = 12;
    const data = [];

    // Ensure we have a valid number, default to 50 if invalid
    const numValue =
      typeof value === "number" && !isNaN(value) && isFinite(value)
        ? value
        : 50;
    const baseValue = Math.max(numValue, 1); // Ensure minimum value of 1
    const trendMultiplier = trend === "up" ? 1.05 : 0.95;

    for (let i = 0; i < points; i++) {
      const randomVariation = 0.9 + Math.random() * 0.2;
      const trendEffect = Math.pow(trendMultiplier, i / points);
      const calculatedValue = baseValue * randomVariation * trendEffect;

      // Ensure the calculated value is valid
      if (isFinite(calculatedValue) && !isNaN(calculatedValue)) {
        data.push(calculatedValue);
      } else {
        data.push(baseValue); // Fallback to base value
      }
    }

    return data;
  };

  console.log(socialData);
  // Show skeleton loader when checking onboarding, loading dashboard data, or no data
  if (isLoading || !dashboardData) {
    return (
      <TooltipProvider>
        <DashboardSkeletonLoader />
      </TooltipProvider>
    );
  }

  const { main_dashboard } = dashboardData;

  // Transform API data to match the component structure with error handling
  let healthMetrics: any[] = [];
  let criticalAlerts: any[] = [];
  let suggestedActions: any[] = [];
  let recentActivity: any[] = [];
  let quickActions: any[] = [];
  let channelHealth: any[] = [];

  try {
    if (
      currentPlatform === "twitter" &&
      main_dashboard?.growth_snapshot?.followers &&
      main_dashboard?.growth_snapshot?.following
    ) {
      healthMetrics = [
        {
          title: "Followers",
          value: main_dashboard?.growth_snapshot?.followers?.value || "0",
          delta: main_dashboard?.growth_snapshot?.followers?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.followers?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.followers?.raw_value || 0,
            main_dashboard?.growth_snapshot?.followers?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.followers?.period || "7d",
        },
        {
          title: "Following",
          value: main_dashboard?.growth_snapshot?.following?.value || "0",
          delta: main_dashboard?.growth_snapshot?.following?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.following?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.following?.raw_value || 0,
            main_dashboard?.growth_snapshot?.following?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.following?.period || "7d",
        },
        {
          title: "Engagement",
          value: main_dashboard?.growth_snapshot?.engagement?.value || "0",
          delta: main_dashboard?.growth_snapshot?.engagement?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.engagement?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.engagement?.raw_value || 0,
            main_dashboard?.growth_snapshot?.engagement?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.engagement?.period || "7d",
        },
      ];
    } else if (
      currentPlatform === "farcaster"
      // Removed the strict requirement for 'casts' since you're using Twitter data
    ) {
      healthMetrics = [
        {
          title: "Followers",
          value: main_dashboard?.growth_snapshot?.followers?.value || "0",
          delta: main_dashboard?.growth_snapshot?.followers?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.followers?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.followers?.raw_value || 0,
            main_dashboard?.growth_snapshot?.followers?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.followers?.period || "7d",
        },
        {
          title: "Following",
          value: main_dashboard?.growth_snapshot?.following?.value || "0",
          delta: main_dashboard?.growth_snapshot?.following?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.following?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.following?.raw_value || 0,
            main_dashboard?.growth_snapshot?.following?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.following?.period || "7d",
        },
        {
          title: "engagement",
          // Use engagement data as a fallback for casts since you're using Twitter API
          value:
            main_dashboard?.growth_snapshot?.engagement?.value ||
            main_dashboard?.growth_snapshot?.casts?.value ||
            "0",
          delta:
            main_dashboard?.growth_snapshot?.engagement?.change ||
            main_dashboard?.growth_snapshot?.casts?.change ||
            "0%",
          trend:
            main_dashboard?.growth_snapshot?.engagement?.trend ||
            main_dashboard?.growth_snapshot?.casts?.trend ||
            "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.engagement?.raw_value ||
              main_dashboard?.growth_snapshot?.casts?.raw_value ||
              0,
            main_dashboard?.growth_snapshot?.engagement?.trend ||
              main_dashboard?.growth_snapshot?.casts?.trend ||
              "up"
          ),
          period:
            main_dashboard?.growth_snapshot?.engagement?.period ||
            main_dashboard?.growth_snapshot?.casts?.period ||
            "7d",
        },
      ];
    } else {
      healthMetrics = [
        {
          title: "Active Members",
          value: main_dashboard?.growth_snapshot?.active_members?.value || "0",
          delta:
            main_dashboard?.growth_snapshot?.active_members?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.active_members?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.active_members?.raw_value || 0,
            main_dashboard?.growth_snapshot?.active_members?.trend || "up"
          ),
          period:
            main_dashboard?.growth_snapshot?.active_members?.period || "7d",
        },
        {
          title: "Growth Rate",
          value: main_dashboard?.growth_snapshot?.growth_rate?.value || "0%",
          delta: main_dashboard?.growth_snapshot?.growth_rate?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.growth_rate?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.growth_rate?.raw_value || 0,
            main_dashboard?.growth_snapshot?.growth_rate?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.growth_rate?.period || "7d",
        },
        {
          title: "Engagement",
          value: main_dashboard?.growth_snapshot?.engagement?.value || "0%",
          delta: main_dashboard?.growth_snapshot?.engagement?.change || "0%",
          trend: main_dashboard?.growth_snapshot?.engagement?.trend || "up",
          sparklineData: generateSparklineData(
            main_dashboard?.growth_snapshot?.engagement?.raw_value || 0,
            main_dashboard?.growth_snapshot?.engagement?.trend || "up"
          ),
          period: main_dashboard?.growth_snapshot?.engagement?.period || "7d",
        },
      ];
    }

    criticalAlerts = Array.isArray(main_dashboard?.critical_alerts?.alerts)
      ? main_dashboard.critical_alerts.alerts.map(
          (alert: any, index: number) => ({
            id: index.toString(),
            title: alert?.type || "Unknown Alert",
            metric: alert?.value || "0",
            severity: alert?.severity || "medium",
            description: alert?.description || "",
            sparklineData: generateSparklineData(
              50,
              alert?.value?.includes("↓") ? "down" : "up"
            ),
            details: alert?.description || "",
            action: alert?.action || "",
          })
        )
      : [];

    suggestedActions = Array.isArray(main_dashboard?.suggested_actions)
      ? main_dashboard.suggested_actions.map((action: any, index: number) => ({
          id: index.toString(),
          title: action?.action || "Unknown Action",
          description:
            action?.description ||
            `Execute this ${action?.priority} priority action`,
          metric: "", // No metric provided in new format
          icon: MessageCircle, // Default icon since no type mapping available
          priority: action?.priority || "medium",
        }))
      : [];

    recentActivity = Array.isArray(main_dashboard?.recent_activity)
      ? main_dashboard.recent_activity.map((activity: any, index: number) => ({
          id: index.toString(),
          icon: iconMap?.[activity?.icon] || iconMap?.default || MessageCircle,
          description: activity?.detail || activity?.type || "Unknown Activity",
          timestamp: activity?.period || "",
          actionType: "view" as const,
        }))
      : [];

    // Updated quick actions - removed icon and color props
    quickActions = Array.isArray(main_dashboard?.quick_actions)
      ? main_dashboard.quick_actions.map((action: any) => ({
          id: action?.type || "unknown",
          title: action?.title || "Unknown Action",
          description: action?.description || "",
        }))
      : [];

    channelHealth = Array.isArray(main_dashboard?.channel_health)
      ? main_dashboard.channel_health.map((channel: any, index: number) => ({
          name: channel?.platform || "Unknown Platform",
          engagement: channel?.engagement || "0%",
          sentiment: channel?.sentiment || "neutral",
          newJoiners: channel?.new_joiners || "0",
          trend:
            (channel?.health_score || 0) > 50
              ? ("up" as const)
              : ("down" as const),
          sparklineData: generateSparklineData(
            channel?.health_score || 0,
            (channel?.health_score || 0) > 50 ? "up" : "down"
          ),
        }))
      : [];
  } catch (error) {
    console.error("Error transforming dashboard data:", error);
    // Use empty arrays as fallback
    healthMetrics = [];
    criticalAlerts = [];
    suggestedActions = [];
    recentActivity = [];
    quickActions = [];
    channelHealth = [];
  }

  return (
    <ErrorBoundary>
      <SetActiveOrgOnMount />
      <TooltipProvider>
        <div className="flex-1 mx-auto space-y-0 md:pt-6 max-w-5xl justify-center">
          {/* Show loading state */}
          {(isLoading || isLoadingPlatforms) && (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                <p className="text-muted-foreground">
                  Loading dashboard data...
                </p>
              </div>
            </div>
          )}

          {/* Show error state */}
          {error && !isLoading && !isLoadingPlatforms && (
            <div className="flex items-center justify-center min-h-[400px]">
              <div className="text-center">
                <AlertCircle className="h-8 w-8 text-red-500 mx-auto mb-4" />
                <p className="text-red-500 mb-4">{error}</p>
                <Button onClick={handleRefresh} variant="outline">
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Retry
                </Button>
              </div>
            </div>
          )}

          {/* Show empty state when no platforms connected */}
          {!isLoading &&
            !isLoadingPlatforms &&
            connectedPlatforms.length === 0 &&
            !error && (
              <div className="flex items-center justify-center min-h-[400px]">
                <div className="text-center">
                  <MessageCircle className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="text-lg font-semibold mb-2">
                    No Connected Platforms
                  </h3>
                  <p className="text-muted-foreground mb-6">
                    Connect your Discord server or other platforms to start
                    monitoring your community.
                  </p>
                  <Button
                    onClick={() => router.push("/settings")}
                    variant="default"
                  >
                    Connect Platform
                  </Button>
                </div>
              </div>
            )}

          {/* Main dashboard content - only show when not loading and have data */}
          {!isLoading &&
            !isLoadingPlatforms &&
            !error &&
            connectedPlatforms.length > 0 && (
              <>
                {/* Page Header */}
                <div className="pb-[40px] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="">
                    {/* <h1 className="text-3xl font-satoshi tracking-tight">Dashboard</h1> */}
                    <p className="text-muted-foreground">
                      Monitor your community growth and engagement
                    </p>
                    {/* <div className="flex items-center gap-2">
                    {socialData && (
                      <Select
                        value={selectedSocial || ""}
                        onValueChange={(value) => setSelectedSocial(value)}
                      >
                        <SelectTrigger className="w-[200px]">
                          <SelectValue placeholder="Select server" />
                        </SelectTrigger>
                        <SelectContent>
                          {socialData?.social_id?.map(
                            (
                              social: { server_id: string; server_name: string },
                              index: number
                            ) => (
                              <SelectItem
                                key={`${social.server_id}-${index}`}
                                value={social.server_id}
                              >
                                {social.platform === 'discord' ? 'Discord Server' : social.platform === 'telegram' ? 'Telegram Group' : 'Server'}
                              </SelectItem>
                            )
                          )}
                        </SelectContent>
                      </Select>
                    )}
                  </div> */}
                  </div>
                  <div className="flex items-center gap-4">
                    {lastFetched && (
                      <span className="text-sm text-muted-foreground">
                        Last updated: {lastFetched.toLocaleTimeString()}
                      </span>
                    )}
                    {/* Refresh button: fetches fresh dashboard data (cached server-side) */}
                    <Button
                      variant="outline"
                      onClick={handleRefresh}
                      disabled={isLoading}
                      className="gap-2"
                      title="Fetch the latest dashboard data from the server"
                    >
                      <RefreshCw
                        className={`h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                      />
                      Refresh
                    </Button>
                  </div>
                </div>

                {/* Dashboard Tabs */}
                <Tabs
                  value={currentPlatform}
                  onValueChange={handlePlatformChange}
                  className=""
                >
                  <TabsList className="flex mb-[32px] w-full min-h-[20px] bg-[#191A1A] backdrop-blur-sm border border-slate-700/50 rounded-xl p-1 shadow-lg gap-1">
                    {connectedPlatforms.map((platform) => (
                      <TabsTrigger
                        key={platform.id}
                        value={platform.platform.toLowerCase()}
                        className="flex items-center justify-center h-full w-full rounded-md px-4 text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/10 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-slate-300 hover:text-white hover:bg-slate-700/20"
                      >
                        {platform.name}
                      </TabsTrigger>
                    ))}
                  </TabsList>

                  {connectedPlatforms.map((platform) => (
                    <TabsContent
                      key={platform.id}
                      value={platform.platform.toLowerCase()}
                      className="space-y-6 min-h-96"
                    >
                      {isLoading || !dashboardData ? (
                        <DashboardSkeletonLoader />
                      ) : (
                        <>
                          {/* Growth Health Snapshot */}
                          <section className="pb-[40px] pt-[0px]">
                            <h2 className="pb-[24px]">Growth Snapshot</h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-[16px]">
                              {healthMetrics.map((metric, index) => (
                                <MetricCard
                                  key={index}
                                  title={metric.title}
                                  value={metric.value}
                                  delta={metric.delta}
                                  trend={metric.trend}
                                  sparklineData={metric.sparklineData}
                                  period={metric.period}
                                />
                              ))}
                            </div>
                          </section>

                          {/* Critical Alerts */}
                          {criticalAlerts.length > 0 && (
                            <section className="pb-[40px] pt-[0px]">
                              <h2 className="pb-[24px]">
                                Critical Alerts (
                                {main_dashboard?.critical_alerts?.count || 0})
                              </h2>
                              <Carousel
                                itemsPerView={{
                                  mobile: 1,
                                  tablet: 2,
                                  desktop: 3,
                                }}
                              >
                                {criticalAlerts.map((alert) => (
                                  <AlertCard
                                    key={alert.id}
                                    alert={alert}
                                    onClick={() => setSelectedAlert(alert)}
                                  />
                                ))}
                              </Carousel>
                            </section>
                          )}

                          {/* Two Column Layout */}
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                            {/* Suggested Actions */}
                            <section className="pb-[40px] pt-[0px]">
                              <h2 className="pb-[24px]">Suggested Actions</h2>
                              <div className="space-y-[16px]">
                                {suggestedActions.map((action) => (
                                  <ActionCard
                                    key={action.id}
                                    action={action}
                                    onClick={() => setSelectedAction(action)}
                                  />
                                ))}
                              </div>
                            </section>

                            {/* Recent Activity Timeline */}
                            <section className="pb-[40px] pt-[0px]">
                              <Collapsible
                                open={isActivityExpanded}
                                onOpenChange={setIsActivityExpanded}
                              >
                                <div className="flex items-top justify-between">
                                  <h2 className="pb-[24px]">Recent Activity</h2>
                                  <CollapsibleTrigger asChild>
                                    <Button variant="ghost" size="sm">
                                      {isActivityExpanded ? (
                                        <ChevronUp className="h-4 w-4" />
                                      ) : (
                                        <ChevronDown className="h-4 w-4" />
                                      )}
                                    </Button>
                                  </CollapsibleTrigger>
                                </div>
                                <Card>
                                  <CardContent className="p-4">
                                    <div className="space-y-3">
                                      {recentActivity
                                        .slice(
                                          0,
                                          isActivityExpanded
                                            ? recentActivity.length
                                            : 3
                                        )
                                        .map((activity) => (
                                          <ActivityItem
                                            key={activity.id}
                                            activity={activity}
                                          />
                                        ))}
                                    </div>
                                    <CollapsibleContent>
                                      <div className="mt-4 pt-4 border-t">
                                        <p className="text-xs text-muted-foreground text-center">
                                          {isActivityExpanded
                                            ? "Showing all activities"
                                            : `+${
                                                recentActivity.length - 3
                                              } more activities`}
                                        </p>
                                      </div>
                                    </CollapsibleContent>
                                  </CardContent>
                                </Card>
                              </Collapsible>
                            </section>
                          </div>

                          {/* Quick Action Shortcuts */}
                          <section className="pb-[40px] pt-[0px]">
                            <h2 className="pb-[24px]">Quick Actions</h2>
                            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-[16px]">
                              {quickActions.map((action) => (
                                <QuickActionCard
                                  key={action.id}
                                  action={action}
                                  onClick={() => setSelectedQuickAction(action)}
                                />
                              ))}
                            </div>
                          </section>

                          {/* Channel Health */}
                          <Collapsible
                            open={isChannelExpanded}
                            onOpenChange={setIsChannelExpanded}
                          >
                            <section className="pb-[40px] pt-[0px]">
                              <div className="flex items-center justify-between">
                                <h2 className="pb-[24px]">Channel Health</h2>
                                <CollapsibleTrigger asChild>
                                  <Button variant="ghost" size="sm">
                                    {isChannelExpanded ? (
                                      <ChevronUp className="h-4 w-4" />
                                    ) : (
                                      <ChevronDown className="h-4 w-4" />
                                    )}
                                  </Button>
                                </CollapsibleTrigger>
                              </div>
                              <CollapsibleContent>
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                                  {channelHealth.map((channel, index) => (
                                    <ChannelHealthCard
                                      key={index}
                                      channel={channel}
                                    />
                                  ))}
                                </div>
                              </CollapsibleContent>
                            </section>
                          </Collapsible>
                        </>
                      )}
                    </TabsContent>
                  ))}
                </Tabs>
              </>
            )}

          {/* Modals */}
          <Dialog
            open={!!selectedAlert}
            onOpenChange={() => setSelectedAlert(null)}
          >
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle>{selectedAlert?.title}</DialogTitle>
                <DialogDescription>
                  {selectedAlert?.description}
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">
                    Metric Change
                  </h4>
                  <div className="text-3xl font-bold">
                    {selectedAlert?.metric}
                  </div>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">
                    Details
                  </h4>
                  <p className="text-sm leading-relaxed">
                    {selectedAlert?.details}
                  </p>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelectedAlert(null)}
                >
                  Close
                </Button>
                <Button
                  onClick={() =>
                    handleActionClick(selectedAlert, ActionType.ALERT_RESOLVE)
                  }
                  disabled={isNavigating}
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Navigating...
                    </>
                  ) : (
                    selectedAlert?.action || "Resolve Alert"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog
            open={!!selectedAction}
            onOpenChange={() => setSelectedAction(null)}
          >
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  {selectedAction && selectedAction.icon && (
                    <selectedAction.icon className="h-5 w-5" />
                  )}
                  {selectedAction?.title}
                </DialogTitle>
                <DialogDescription>
                  {selectedAction?.description}
                </DialogDescription>
              </DialogHeader>
              <div className="py-4 space-y-4">
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">
                    Expected Impact
                  </h4>
                  <p className="text-sm font-medium text-green-600">
                    {selectedAction?.metric}
                  </p>
                </div>
                <div>
                  <h4 className="font-medium text-sm text-muted-foreground mb-2">
                    Priority Level
                  </h4>
                  <Badge
                    className={
                      selectedAction
                        ? getPriorityColor(selectedAction.priority)
                        : ""
                    }
                  >
                    {selectedAction?.priority}
                  </Badge>
                </div>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelectedAction(null)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() =>
                    handleActionClick(
                      selectedAction,
                      ActionType.SUGGESTED_ACTION
                    )
                  }
                  disabled={isNavigating}
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Navigating...
                    </>
                  ) : (
                    "Execute Action"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          <Dialog
            open={!!selectedQuickAction}
            onOpenChange={() => setSelectedQuickAction(null)}
          >
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-3">
                  {selectedQuickAction?.title}
                </DialogTitle>
                <DialogDescription>
                  {selectedQuickAction?.description}
                </DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  This will launch the{" "}
                  {selectedQuickAction?.title.toLowerCase()} workflow. Are you
                  ready to proceed?
                </p>
              </div>
              <DialogFooter className="gap-2">
                <Button
                  variant="outline"
                  onClick={() => setSelectedQuickAction(null)}
                >
                  Cancel
                </Button>
                <Button
                  onClick={() =>
                    handleActionClick(
                      selectedQuickAction,
                      ActionType.QUICK_ACTION
                    )
                  }
                  disabled={isNavigating}
                >
                  {isNavigating ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Navigating...
                    </>
                  ) : (
                    "Launch Now"
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </TooltipProvider>
    </ErrorBoundary>
  );
}
