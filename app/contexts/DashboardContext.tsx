"use client";

import React, {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { getSocial } from "@/action/getSocial";

interface DashboardData {
  success: boolean;
  server_id: string;
  timeframe: {
    from: string;
    to: string;
    description: string;
    days: number;
  };
  main_dashboard: {
    server_id: string;
    timeframe: {
      start_date: string;
      end_date: string;
      period_description: string;
    };
    growth_snapshot: {
      active_members: {
        value: string;
        raw_value: number;
        change: string;
        period: string;
        trend: "up" | "down";
      };
      growth_rate: {
        value: string;
        raw_value: number;
        change: string;
        period: string;
        trend: "up" | "down";
      };
      engagement: {
        value: string;
        raw_value: number;
        change: string;
        period: string;
        trend: "up" | "down";
      };
    };
    critical_alerts: {
      count: number;
      current_page: string;
      alerts: Array<{
        type: string;
        severity: "low" | "medium" | "high" | "critical";
        value: string;
        description: string;
        action: string;
        color: string;
        priority: number;
      }>;
    };
    suggested_actions: Array<{
      action: string;
      priority: string;
    }>;
    recent_activity: Array<{
      icon: string;
      title: string;
      time: string;
      type: string;
    }>;
    channel_health: Array<{
      platform: string;
      engagement: string;
      sentiment: string;
      new_joiners: string;
      health_score: number;
    }>;
    quick_actions: Array<{
      type: string;
      title: string;
      description: string;
    }>;
    last_updated: string;
    status: string;
    analysis_type: string;
    database_id: string;
    saved_to_database: boolean;
  };
  calculation_time: number;
  dashboard_type: string;
}

interface SocialData {
  _id: string;
  user_id: string;
  social_id: Array<{
    platform_id: string;
    server_id: string;
    server_name: string;
    platform: string;
  }>;
  __v?: number;
}

interface OnboardingStatus {
  exists: boolean;
  onboardingCompleted: boolean;
  gId?: string;
  username?: string;
  organizationName?: string;
}

interface DashboardContextType {
  dashboardData: DashboardData | null;
  socialData: SocialData | null;
  onboardingStatus: OnboardingStatus | null;
  isLoading: boolean;
  isSocialLoading: boolean;
  isOnboardingLoading: boolean;
  error: string | null;
  socialError: string | null;
  onboardingError: string | null;
  lastFetched: Date | null;
  socialLastFetched: Date | null;
  fetchDashboardData: (forceRefresh?: boolean) => Promise<void>;
  fetchSocialData: (forceRefresh?: boolean) => Promise<void>;
  clearDashboardData: () => void;
  selectedSocial: string;
  setSelectedSocial: (social: string) => void;
}

const DashboardContext = createContext<DashboardContextType | undefined>(
  undefined
);

export function DashboardProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(
    null
  );
  const [socialData, setSocialData] = useState<SocialData | null>(null);
  const [onboardingStatus, setOnboardingStatus] =
    useState<OnboardingStatus | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isSocialLoading, setIsSocialLoading] = useState(false);
  const [isOnboardingLoading, setIsOnboardingLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [socialError, setSocialError] = useState<string | null>(null);
  const [onboardingError, setOnboardingError] = useState<string | null>(null);
  const [lastFetched, setLastFetched] = useState<Date | null>(null);
  const [socialLastFetched, setSocialLastFetched] = useState<Date | null>(null);
  const [selectedSocial, setSelectedSocial] = useState<string>("");

  const fetchDashboardData = useCallback(
    async (forceRefresh = false) => {
      // Only fetch if forcing refresh or no cached data exists
      if (!forceRefresh && dashboardData && lastFetched) {
        console.log("Using cached dashboard data");
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch("/api/dashboard", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            server_id: selectedSocial,
            // server_id will be determined by the API based on user's saved servers if not provided
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          throw new Error(result.error || "Failed to fetch dashboard data");
        }

        setDashboardData(result.data);
        setLastFetched(new Date());
        console.log("Dashboard data fetched successfully");
      } catch (err) {
        console.error("Error fetching dashboard data:", err);
        setError(err instanceof Error ? err.message : "An error occurred");
      } finally {
        setIsLoading(false);
      }
    },
    [dashboardData, lastFetched, selectedSocial]
  );

  const fetchSocialData = useCallback(
    async (forceRefresh = false) => {
      // Only fetch if forcing refresh or no cached data exists
      if (!forceRefresh && socialData && socialLastFetched) {
        console.log("Using cached social data");
        return;
      }

      setIsSocialLoading(true);
      setSocialError(null);

      try {
        const result = await getSocial();

        if (result) {
          setSocialData(result);
          setSocialLastFetched(new Date());
          console.log("Social data fetched successfully:", result);
        } else {
          setSocialData(null);
          console.log("No social data found for user");
        }
      } catch (err) {
        console.error("Error fetching social data:", err);
        setSocialError(
          err instanceof Error ? err.message : "An error occurred"
        );
      } finally {
        setIsSocialLoading(false);
      }
    },
    [socialData, socialLastFetched]
  );

  const clearDashboardData = () => {
    setDashboardData(null);
    setLastFetched(null);
    setError(null);
  };

  // const checkOnboardingStatus = useCallback(async () => {
  //   setIsOnboardingLoading(true);
  //   setOnboardingError(null);

  //   try {
  //     const response = await fetch("/api/onboarding-status", {
  //       method: "GET",
  //       headers: {
  //         "Content-Type": "application/json",
  //       },
  //     });

  //     if (!response.ok) {
  //       throw new Error("Failed to check onboarding status");
  //     }

  //     const statusData = await response.json();
  //     console.log("Onboarding status checked:", statusData);

  //     setOnboardingStatus(statusData);

  // Remove redirect logic - OnboardingCheckWrapper handles this at the layout level
  //     console.log("Onboarding status from API:", {
  //       exists: statusData.exists,
  //       onboardingCompleted: statusData.onboardingCompleted,
  //     });
  //   } catch (err) {
  //     console.error("Error checking onboarding status:", err);
  //     setOnboardingError(
  //       err instanceof Error ? err.message : "An error occurred"
  //     );
  //   } finally {
  //     setIsOnboardingLoading(false);
  //   }
  // }, [router]);

  // const clearSocialData = () => {
  //   setSocialData(null);
  //   setSocialLastFetched(null);
  //   setSocialError(null);
  // };

  // Check onboarding status on mount
  // useEffect(() => {
  //   checkOnboardingStatus();
  // }, []);

  // Load dashboard data from localStorage on mount
  // useEffect(() => {
  //   const savedData = localStorage.getItem("dashboardData");
  //   const savedTimestamp = localStorage.getItem("dashboardDataTimestamp");

  //   if (savedData && savedTimestamp) {
  //     try {
  //       const parsedData = JSON.parse(savedData);
  //       const timestamp = new Date(savedTimestamp);
  //       setDashboardData(parsedData);
  //       setLastFetched(timestamp);
  //       console.log("Loaded dashboard data from localStorage");
  //       return; // Exit early if we have cached data
  //     } catch (err) {
  //       console.error("Error parsing saved dashboard data:", err);
  //       localStorage.removeItem("dashboardData");
  //       localStorage.removeItem("dashboardDataTimestamp");
  //     }
  //   }

  //   // If no cached data, fetch fresh data
  //   console.log("No cached dashboard data found, fetching fresh data");
  //   fetchDashboardData();
  // }, []);

  // Load social data from localStorage on mount
  // useEffect(() => {
  //   const savedSocialData = localStorage.getItem("socialData");
  //   const savedSocialTimestamp = localStorage.getItem("socialDataTimestamp");

  //   if (savedSocialData && savedSocialTimestamp) {
  //     try {
  //       const parsedSocialData = JSON.parse(savedSocialData);
  //       const socialTimestamp = new Date(savedSocialTimestamp);
  //       setSocialData(parsedSocialData);
  //       setSocialLastFetched(socialTimestamp);
  //       console.log("Loaded social data from localStorage");
  //       return; // Exit early if we have cached data
  //     } catch (err) {
  //       console.error("Error parsing saved social data:", err);
  //       localStorage.removeItem("socialData");
  //       localStorage.removeItem("socialDataTimestamp");
  //     }
  //   }

  //   // If no cached data, fetch fresh data
  //   console.log("No cached social data found, fetching fresh data");
  //   fetchSocialData();
  // }, []);

  // Save dashboard data to localStorage whenever it changes
  // useEffect(() => {
  //   if (dashboardData && lastFetched) {
  //     localStorage.setItem("dashboardData", JSON.stringify(dashboardData));
  //     localStorage.setItem("dashboardDataTimestamp", lastFetched.toISOString());
  //   }
  // }, [dashboardData, lastFetched]);

  // Save social data to localStorage whenever it changes
  // useEffect(() => {
  //   if (socialData && socialLastFetched) {
  //     localStorage.setItem("socialData", JSON.stringify(socialData));
  //     localStorage.setItem(
  //       "socialDataTimestamp",
  //       socialLastFetched.toISOString()
  //     );
  //   }
  // }, [socialData, socialLastFetched]);

  // Auto-select first server when social data is loaded
  // useEffect(() => {
  //   if (
  //     socialData &&
  //     socialData.social_id &&
  //     socialData.social_id.length > 0 &&
  //     !selectedSocial
  //   ) {
  //     const firstServer = socialData.social_id[0];
  //     setSelectedSocial(firstServer.server_id);
  //     console.log(
  //       "Auto-selected first server:",
  //       firstServer.server_name,
  //       "with ID:",
  //       firstServer.server_id
  //     );
  //   }
  // }, [socialData, selectedSocial]);

  return (
    <DashboardContext.Provider
      value={{
        dashboardData,
        socialData,
        onboardingStatus,
        isLoading,
        isSocialLoading,
        isOnboardingLoading,
        error,
        socialError,
        onboardingError,
        lastFetched,
        socialLastFetched,
        fetchDashboardData,
        fetchSocialData,
        // checkOnboardingStatus,
        clearDashboardData,
        // clearSocialData,
        selectedSocial,
        setSelectedSocial,
      }}
    >
      {children}
    </DashboardContext.Provider>
  );
}

export function useDashboard() {
  const context = useContext(DashboardContext);
  if (context === undefined) {
    throw new Error("useDashboard must be used within a DashboardProvider");
  }
  return context;
}
