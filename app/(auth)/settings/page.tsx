"use client";

import { useState, useEffect } from "react";
import {
  Settings,
  Building2,
  Users,
  Bell,
  Zap,
  Shield,
  Save,
  X,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Download,
  AlertTriangle,
  CheckCircle,
  Globe,
  Mail,
  Smartphone,
  Key,
  LogOut,
  UserPlus,
  MoreHorizontal,
  MessageSquare,
  MessageCircle,
  Hash,
  RefreshCw,
  Copy,
  Loader2,
} from "lucide-react";
import { getSocialDynamic, SocialPlatform } from "@/action/getSocialDynamic";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@clerk/nextjs";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { Toaster } from "@/components/ui/toaster";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { connectTelegramToSocial } from "@/action/connectTelegram";
import { CacheScheduleSettings } from "@/components/settings/CacheScheduleSettings";
import { WorkerScheduleToggle } from "@/components/settings/WorkerScheduleToggle";
import { Loader2 as LoaderSpinner } from "lucide-react";

// TypeScript interface for Neynar sign-in response
interface NeynarSignInData {
  signer_uuid: string;
  fid: number;
  username?: string;
  display_name?: string;
  pfp_url?: string;
  custody_address?: string;
  verified_addresses?: {
    eth_addresses?: string[];
    sol_addresses?: string[];
  };
  verified_accounts?: Array<{
    platform: string;
    username: string;
  }>;
  follower_count?: number;
  following_count?: number;
  bio?: {
    text?: string;
  };
  profile?: {
    bio?: {
      text?: string;
    };
  };
}

declare global {
  interface Window {
    onSignInSuccess: (data: NeynarSignInData) => void;
    NeynarSignIn: {
      init: () => void;
    };
  }
}

// Platform icon mapping
const platformIcons = {
  discord: MessageSquare,
  telegram: Zap,
  twitter: Hash,
  farcaster: MessageCircle,
  website: Globe,
};

const teamMembers = [
  {
    id: "1",
    name: "Alex Johnson",
    email: "alex@company.com",
    role: "admin",
    status: "active",
    avatar: "/placeholder.svg?height=40&width=40",
    lastActive: "Online now",
    joinDate: "Jan 2024",
  },
  {
    id: "2",
    name: "Sarah Chen",
    email: "sarah@company.com",
    role: "manager",
    status: "active",
    avatar: "/placeholder.svg?height=40&width=40",
    lastActive: "2 hours ago",
    joinDate: "Feb 2024",
  },
  {
    id: "3",
    name: "Mike Rodriguez",
    email: "mike@company.com",
    role: "viewer",
    status: "inactive",
    avatar: "/placeholder.svg?height=40&width=40",
    lastActive: "3 days ago",
    joinDate: "Mar 2024",
  },
];

const activeSessions = [
  {
    id: "1",
    device: "MacBook Pro",
    location: "San Francisco, CA",
    browser: "Chrome",
    lastActive: "Current session",
    ip: "192.168.1.1",
  },
  {
    id: "2",
    device: "iPhone 15",
    location: "San Francisco, CA",
    browser: "Safari",
    lastActive: "2 hours ago",
    ip: "192.168.1.2",
  },
];

export default function SettingsPage() {
  const { orgId, isLoaded: authLoaded } = useAuth();
  const { toast } = useToast();
  // Organization & Platforms state
  const [projectName, setProjectName] = useState("");
  const [projectDescription, setProjectDescription] = useState("");
  const [isEditingProject, setIsEditingProject] = useState(false);
  const [isSavingProject, setIsSavingProject] = useState(false);
  const [initialProjectName, setInitialProjectName] = useState("");
  const [initialProjectDescription, setInitialProjectDescription] =
    useState("");
  const [platforms, setPlatforms] = useState<SocialPlatform[]>([]);
  const [isLoadingPlatforms, setIsLoadingPlatforms] = useState(true);

  // Fetch platforms data
  useEffect(() => {
    if (!authLoaded || !orgId) return;

    const fetchPlatforms = async () => {
      try {
        setIsLoadingPlatforms(true);
        const socialPlatforms = await getSocialDynamic(false); // Show both connected and disconnected platforms
        setPlatforms(socialPlatforms);
        console.log("🔄 Initial platforms loaded:", socialPlatforms);
      } catch (error) {
        console.error("Error fetching social platforms:", error);
      } finally {
        setIsLoadingPlatforms(false);
      }
    };

    fetchPlatforms();
  }, [authLoaded, orgId]);

  // Fetch brand summary to populate project name and description
  useEffect(() => {
    if (!authLoaded || !orgId) return;

    const fetchBrandSummary = async () => {
      try {
        const response = await fetch(
          `/api/memory/brand_summary?organization_id=${orgId}`
        );
        const result = await response.json();
        if (result?.success && result?.data) {
          const brandData = result.data;
          if (brandData?.organization_name) {
            setProjectName(brandData.organization_name);
            setInitialProjectName(brandData.organization_name);
          }
          const rawSummary = brandData?.summary || "";
          if (rawSummary) {
            setProjectDescription(rawSummary);
            setInitialProjectDescription(rawSummary);
          }
        }
      } catch (error) {
        console.error("Error fetching brand summary for settings page:", error);
      }
    };

    fetchBrandSummary();
  }, [authLoaded, orgId]);

  // Debug platforms state changes
  useEffect(() => {
    const telegramPlatform = platforms.find((p) =>
      p.id.toLowerCase().includes("telegram")
    );
    if (telegramPlatform) {
      console.log("⚡ Platforms state updated - Telegram status:", {
        id: telegramPlatform.id,
        status: telegramPlatform.status,
        server_id: telegramPlatform.server_id,
      });
    }
  }, [platforms]);

  // Handle Discord reconnection callback
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const discordReconnected = urlParams.get("discord_reconnected");
    const discordConnected = urlParams.get("discord_connected");
    const twitterConnected = urlParams.get("connected");
    const twitterUsername = urlParams.get("username");
    const serverName = urlParams.get("server_name");

    if (discordReconnected === "true") {
      toast({
        title: "Discord Reconnected!",
        description: `Successfully reconnected to ${
          serverName || "Discord server"
        }`,
      });

      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, "", newUrl);

      // Refresh platforms list
      setTimeout(async () => {
        try {
          const updatedPlatforms = await getSocialDynamic(false);
          setPlatforms(updatedPlatforms);
        } catch (error) {
          console.error(
            "Error refreshing platforms after reconnection:",
            error
          );
        }
      }, 1000);
    } else if (discordConnected === "true") {
      toast({
        title: "Discord Connected!",
        description: `Successfully connected to ${
          serverName || "Discord server"
        }`,
      });

      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, "", newUrl);

      // Refresh platforms list
      setTimeout(async () => {
        try {
          const updatedPlatforms = await getSocialDynamic(false);
          setPlatforms(updatedPlatforms);
        } catch (error) {
          console.error("Error refreshing platforms after connection:", error);
        }
      }, 1000);
    } else if (twitterConnected === "twitter" && twitterUsername) {
      // Handle Twitter OAuth callback success
      toast({
        title: "Twitter Connected!",
        description: `Successfully connected as @${twitterUsername}`,
      });

      // Clean up URL parameters
      const newUrl = window.location.pathname;
      window.history.replaceState({}, "", newUrl);

      // Refresh platforms list
      setTimeout(async () => {
        try {
          const updatedPlatforms = await getSocialDynamic(false);
          setPlatforms(updatedPlatforms);
        } catch (error) {
          console.error(
            "Error refreshing platforms after Twitter connection:",
            error
          );
        }
      }, 1000);
    }
  }, [toast]);

  // Team Management state
  const [team, setTeam] = useState(teamMembers);
  const [isInviteModalOpen, setIsInviteModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState("viewer");

  // Notifications state
  const [notifications, setNotifications] = useState({
    campaignSuccess: { email: true, inApp: true },
    sentimentAlerts: { email: true, inApp: true },
    newInsights: { email: false, inApp: true },
    weeklyReports: { email: true, inApp: false },
    securityAlerts: { email: true, inApp: true },
    teamActivity: { email: false, inApp: true },
  });

  // Automation state
  const [automationEnabled, setAutomationEnabled] = useState(true);
  const [automationAggressiveness, setAutomationAggressiveness] = useState([
    65,
  ]);
  const [insightFrequency, setInsightFrequency] = useState("daily");
  const [autoActions, setAutoActions] = useState({
    autoRespond: false,
    autoModerate: true,
    autoAnalyze: true,
    autoReport: true,
  });

  // Security state
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showPasswords, setShowPasswords] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Telegram connection state
  const [telegramModalOpen, setTelegramModalOpen] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false);

  // Farcaster connection state
  const [farcasterModalOpen, setFarcasterModalOpen] = useState(false);
  const [farcasterSignInData, setFarcasterSignInData] = useState<any>(null);
  const [isFarcasterLoading, setIsFarcasterLoading] = useState(false);
  const [isFarcasterDisconnect, setIsFarcasterDisconnect] = useState(false);

  // Twitter connection state - no longer needed as using OAuth flow
  // const [twitterModalOpen, setTwitterModalOpen] = useState(false);
  // const [twitterUsername, setTwitterUsername] = useState("");
  // const [isSubmittingTwitter, setIsSubmittingTwitter] = useState(false);

  // Setup Neynar sign-in callback and load script
  useEffect(() => {
    console.log("🚀 Setting up Neynar in settings page...");

    // Define the global callback function
    window.onSignInSuccess = async (data: NeynarSignInData) => {
      console.log("🎉 Neynar sign-in success callback triggered:", data);
      await handleFarcasterConnection(data);
    };

    // Check if script is already loaded
    const existingScript = document.querySelector(
      'script[src*="neynarxyz.github.io/siwn"]'
    );
    if (existingScript) {
      console.log("📝 Neynar script already exists, skipping load");
      // Still check if NeynarSignIn is available
      setTimeout(() => {
        console.log(
          "🔍 NeynarSignIn available (existing script):",
          !!window.NeynarSignIn
        );
        console.log(
          "🔍 NeynarSignIn.init function (existing script):",
          typeof window.NeynarSignIn?.init
        );
      }, 100);
      return;
    }

    // Load the Neynar SIWN script
    const script = document.createElement("script");
    script.src = "https://neynarxyz.github.io/siwn/raw/1.2.0/index.js";
    script.async = true;

    document.head.appendChild(script);
    console.log("📝 Neynar script added to document head");

    return () => {
      // Cleanup
      if (document.head.contains(script)) {
        document.head.removeChild(script);
        console.log("🧹 Neynar script removed from document head");
      }
    };
  }, []);

  // Platform management functions
  const handlePlatformToggle = async (platformId: string) => {
    const platform = platforms.find((p) => p.id === platformId);
    if (!platform) return;

    const action = platform.status === "connected" ? "disconnect" : "connect";

    // Handle Telegram connection specially - open OTP modal
    if (platformId.toLowerCase().includes("telegram") && action === "connect") {
      setTelegramModalOpen(true);
      return;
    }

    // Handle Twitter connect: redirect to OAuth flow (same as onboarding)
    if (platformId.toLowerCase().includes("twitter") && action === "connect") {
      const returnTo = encodeURIComponent(
        window.location.pathname + window.location.search
      );
      window.location.href = `/auth/twitter/start?returnTo=${returnTo}`;
      return;
    }

    // Handle Twitter disconnect: use dedicated disconnect API
    if (
      platformId.toLowerCase().includes("twitter") &&
      action === "disconnect"
    ) {
      try {
        // Optimistically update UI
        setPlatforms(
          platforms.map((p: SocialPlatform) =>
            p.id === platformId
              ? {
                  ...p,
                  status: "disconnected",
                  lastSync: "Never",
                }
              : p
          )
        );

        const response = await fetch("/api/social/twitter/disconnect", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            serverId: platform.server_id,
            username: platform.server_name,
          }),
        });

        const result = await response.json();

        if (!response.ok || !result.success) {
          // Revert optimistic update
          setPlatforms(
            platforms.map((p: SocialPlatform) =>
              p.id === platformId
                ? {
                    ...p,
                    status: platform.status,
                    lastSync: platform.lastSync,
                  }
                : p
            )
          );

          console.error("Error disconnecting Twitter:", result.error);
          toast({
            title: "Error",
            description: `Failed to disconnect Twitter: ${result.error}`,
            variant: "destructive",
          });
          return;
        }

        console.log("Twitter disconnected successfully:", result);
        toast({
          title: "Success",
          description: `Twitter account @${
            result.data?.username || platform.server_name
          } disconnected successfully!`,
        });

        // Refresh platforms list to ensure consistency
        setTimeout(async () => {
          try {
            const updatedPlatforms = await getSocialDynamic(false);
            setPlatforms(updatedPlatforms);
          } catch (error) {
            console.error(
              "Error refreshing platforms after Twitter disconnect:",
              error
            );
          }
        }, 1000);

        return;
      } catch (error) {
        // Revert optimistic update on network error
        setPlatforms(
          platforms.map((p: SocialPlatform) =>
            p.id === platformId
              ? {
                  ...p,
                  status: platform.status,
                  lastSync: platform.lastSync,
                }
              : p
          )
        );

        console.error("Network error disconnecting Twitter:", error);
        toast({
          title: "Network Error",
          description: "Network error disconnecting Twitter. Please try again.",
          variant: "destructive",
        });
        return;
      }
    }

    // Handle Farcaster connect: open Neynar modal
    if (
      platformId.toLowerCase().includes("farcaster") &&
      action === "connect"
    ) {
      setIsFarcasterDisconnect(false);
      setFarcasterModalOpen(true);
      return;
    }

    // Handle Farcaster disconnect: also open Neynar modal (do not block backend toggle)
    if (
      platformId.toLowerCase().includes("farcaster") &&
      action === "disconnect"
    ) {
      setIsFarcasterDisconnect(true);
      setFarcasterModalOpen(true);
      // Intentionally do not return; proceed to call backend to set active=false
    }

    try {
      // Optimistically update UI
      setPlatforms(
        platforms.map((p: SocialPlatform) =>
          p.id === platformId
            ? {
                ...p,
                status: action === "connect" ? "connected" : "disconnected",
                lastSync: action === "connect" ? "Just now" : "Never",
              }
            : p
        )
      );

      const response = await fetch("/api/platform/toggle", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          platformId: platform.id,
          serverId: platform.server_id,
          action: action,
          removeBot: action === "disconnect" ? true : false, // Always remove bot when disconnecting
        }),
      });

      const result = await response.json();

      if (!response.ok || !result.success) {
        setPlatforms(
          platforms.map((p: SocialPlatform) =>
            p.id === platformId
              ? {
                  ...p,
                  status: platform.status, // Revert to original status
                  lastSync: platform.lastSync,
                }
              : p
          )
        );

        console.error("Error toggling platform:", result.error);
        toast({
          title: "Error",
          description: `Failed to ${action} platform: ${result.error}`,
          variant: "destructive",
        });
        return;
      }

      // If Farcaster is being disconnected, also disable refresh rates in Grovio_Farcaster
      if (
        platformId.toLowerCase().includes("farcaster") &&
        action === "disconnect"
      ) {
        try {
          const fidNum = Number(platform.server_id);
          if (!Number.isNaN(fidNum)) {
            const disableRes = await fetch("/api/farcaster/disable", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ fid: fidNum }),
            });
            if (!disableRes.ok) {
              const txt = await disableRes.text();
              console.error("Failed to disable Farcaster refresh rates:", txt);
            }
          } else {
            console.warn(
              "Farcaster disconnect: Invalid fid in server_id:",
              platform.server_id
            );
          }
        } catch (e) {
          console.error("Error calling Farcaster disable API:", e);
        }
      }

      console.log(`Platform ${action}ed successfully:`, result);

      // Check if this is a Discord reconnection that needs OAuth redirect
      if (result.action === "redirect_to_oauth" && result.authUrl) {
        console.log("Redirecting to Discord OAuth for reconnection...");
        window.location.href = result.authUrl;
        return; // Don't show toast or refresh, user is being redirected
      }

      // Show success toast for regular actions
      toast({
        title: "Success",
        description: `Platform ${action}ed successfully!`,
      });

      // Optionally refresh the platforms list to ensure consistency
      setTimeout(async () => {
        try {
          const updatedPlatforms = await getSocialDynamic(false);
          setPlatforms(updatedPlatforms);
        } catch (error) {
          console.error("Error refreshing platforms:", error);
        }
      }, 1000);
    } catch (error) {
      // Revert optimistic update on network error
      setPlatforms(
        platforms.map((p: SocialPlatform) =>
          p.id === platformId
            ? {
                ...p,
                status: platform.status, // Revert to original status
                lastSync: platform.lastSync,
              }
            : p
        )
      );

      console.error("Network error toggling platform:", error);
      toast({
        title: "Network Error",
        description: `Network error ${action}ing platform. Please try again.`,
        variant: "destructive",
      });
    }
  };

  // Telegram connection functions
  const handleTelegramOtpSubmit = async () => {
    if (!otpValue.trim()) {
      toast({
        title: "OTP Required",
        description: "Please enter the OTP to continue.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmittingOtp(true);

    try {
      if (!orgId) {
        toast({
          title: "Organization not found",
          description: "Please create an organization to continue.",
          variant: "destructive",
        });
        setIsSubmittingOtp(false);
        return;
      }

      const res = await connectTelegramToSocial(orgId, otpValue);
      console.log("Telegram connection response:", res);

      toast({
        title: "Telegram Connected!",
        description: "Your Telegram channel has been successfully connected.",
      });

      // Close modal and reset state
      setTelegramModalOpen(false);
      setOtpValue("");

      // Refresh platforms list with multiple attempts to ensure UI updates
      const refreshPlatforms = async (attempt = 1) => {
        try {
          console.log(`🔄 Refreshing platforms (attempt ${attempt})...`);
          const updatedPlatforms = await getSocialDynamic(false);

          // Log all platforms for debugging
          console.log(
            "📊 All platforms after refresh:",
            updatedPlatforms.map((p) => ({
              id: p.id,
              status: p.status,
              server_id: p.server_id,
              platform: p.platform,
            }))
          );

          // Check if Telegram is now connected
          const telegramPlatform = updatedPlatforms.find((p) =>
            p.id.toLowerCase().includes("telegram")
          );
          if (telegramPlatform) {
            console.log(`📱 Telegram platform (attempt ${attempt}):`, {
              id: telegramPlatform.id,
              status: telegramPlatform.status,
              server_id: telegramPlatform.server_id,
              isConnected: telegramPlatform.status === "connected",
            });

            // Force state update even if it appears the same
            setPlatforms([...updatedPlatforms]);

            // If Telegram is connected, we can stop trying
            if (telegramPlatform.status === "connected") {
              console.log(
                "✅ Telegram successfully connected, stopping refresh attempts"
              );
              return true;
            }
          } else {
            console.log("❌ No Telegram platform found in refresh");
          }

          setPlatforms(updatedPlatforms);
          return false;
        } catch (error) {
          console.error(
            `Error refreshing platforms (attempt ${attempt}):`,
            error
          );
          return false;
        }
      };

      // Wait a moment for database to update, then start refreshing
      setTimeout(async () => {
        console.log("🚀 Starting Telegram connection refresh sequence...");

        // Try multiple times until Telegram shows as connected
        for (let i = 1; i <= 5; i++) {
          const success = await refreshPlatforms(i);
          if (success) break;

          // Wait between attempts, longer delay for later attempts
          if (i < 5) {
            const delay = i * 500; // 500ms, 1s, 1.5s, 2s
            console.log(`⏱️ Waiting ${delay}ms before next refresh attempt...`);
            await new Promise((resolve) => setTimeout(resolve, delay));
          }
        }
      }, 500); // Initial delay to let database update
    } catch (error) {
      console.error("Telegram connection error:", error);
      let errorMessage = "Failed to verify OTP. Please try again.";

      if (error instanceof Error) {
        if (error.message.includes("Invalid OTP")) {
          errorMessage = "Invalid OTP. Please check the code and try again.";
        } else if (error.message.includes("OTP not found")) {
          errorMessage =
            "❌ We couldn't find that OTP. Please grab the latest code from the Telegram bot and try again.";
        } else if (error.message.includes("OTP expired")) {
          errorMessage =
            "⏰ OTP has expired. Please generate a new one from the bot.";
        } else if (error.message.includes("OTP already used")) {
          errorMessage =
            "🚫 This OTP has already been used. Please generate a new one.";
        } else if (error.message.includes("Organization not found")) {
          errorMessage = "❌ Organization not found. Please contact support.";
        }
      }

      toast({
        title: "Connection Failed",
        description: errorMessage,
        variant: "destructive",
      });
    } finally {
      setIsSubmittingOtp(false);
    }
  };

  const handleTelegramModalClose = () => {
    setTelegramModalOpen(false);
    setOtpValue("");
  };

  // Function to process Farcaster user via server API and save signer_uuid
  const processFarcasterUser = async (fid: number, signer_uuid?: string) => {
    try {
      const url = signer_uuid
        ? `/api/farcaster/profile?fid=${fid}&signer_uuid=${encodeURIComponent(
            signer_uuid
          )}`
        : `/api/farcaster/profile?fid=${fid}`;

      const response = await fetch(url);
      const result = await response.json();

      if (result.success) {
        return result;
      } else {
        console.error("Failed to process user:", result.error);
        return null;
      }
    } catch (error) {
      console.error("Error processing user:", error);
      return null;
    }
  };

  // Farcaster connection functions
  const handleFarcasterConnection = async (signInData: NeynarSignInData) => {
    setIsFarcasterLoading(true);
    setFarcasterSignInData(signInData);

    try {
      // Process user via Farcaster server API and save signer_uuid in the same call
      const processResult = await processFarcasterUser(
        signInData.fid,
        signInData.signer_uuid
      );

      if (processResult) {
        toast({
          title: "Farcaster Connected!",
          description: `Connected as ${signInData.username || signInData.fid}`,
        });

        // Close modal and reset state
        setFarcasterModalOpen(false);
        setFarcasterSignInData(null);

        // Refresh platforms list
        setTimeout(async () => {
          try {
            const updatedPlatforms = await getSocialDynamic(false);
            setPlatforms(updatedPlatforms);
          } catch (error) {
            console.error(
              "Error refreshing platforms after Farcaster connection:",
              error
            );
          }
        }, 1000);
      } else {
        toast({
          title: "Connection Failed",
          description: "Failed to process Farcaster account. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Error connecting Farcaster:", error);
      toast({
        title: "Connection Failed",
        description: "Failed to connect Farcaster account. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsFarcasterLoading(false);
    }
  };

  const handleFarcasterModalClose = () => {
    setFarcasterModalOpen(false);
    setFarcasterSignInData(null);
    setIsFarcasterDisconnect(false);
  };

  // Team management functions
  const handleInviteUser = () => {
    if (inviteEmail) {
      const newMember = {
        id: Date.now().toString(),
        name: inviteEmail.split("@")[0],
        email: inviteEmail,
        role: inviteRole,
        status: "active" as const,
        avatar: "/placeholder.svg?height=40&width=40",
        lastActive: "Invited",
        joinDate: new Date().toLocaleDateString("en-US", {
          month: "short",
          year: "numeric",
        }),
      };
      setTeam([...team, newMember]);
      setInviteEmail("");
      setInviteRole("viewer");
      setIsInviteModalOpen(false);
    }
  };

  const handleRoleChange = (memberId: string, newRole: string) => {
    setTeam(
      team.map((member) =>
        member.id === memberId ? { ...member, role: newRole } : member
      )
    );
  };

  const handleStatusToggle = (memberId: string) => {
    setTeam(
      team.map((member) =>
        member.id === memberId
          ? {
              ...member,
              status: member.status === "active" ? "inactive" : "active",
            }
          : member
      )
    );
  };

  const handleRemoveMember = (memberId: string) => {
    setTeam(team.filter((member) => member.id !== memberId));
  };

  // Notification functions
  const handleNotificationToggle = (
    type: string,
    channel: "email" | "inApp"
  ) => {
    setNotifications({
      ...notifications,
      [type]: {
        ...notifications[type as keyof typeof notifications],
        [channel]: !notifications[type as keyof typeof notifications][channel],
      },
    });
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "admin":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "manager":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "viewer":
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  const getStatusColor = (status: string) => {
    return status === "connected"
      ? "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
      : "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
  };

  // Twitter connect submit - removed, now using OAuth flow
  // const handleTwitterSubmit = async () => { ... };

  // const handleTwitterModalClose = () => { ... };

  return (
    <TooltipProvider>
      {/* Hidden Neynar widget for fallback */}
      <div
        id="hidden-neynar-widget"
        className="neynar_signin"
        data-client_id={
          process.env.NEXT_PUBLIC_NEYNAR_CLIENT_ID || "YOUR_NEYNAR_CLIENT_ID"
        }
        data-success-callback="onSignInSuccess"
        data-theme="dark"
        style={{ display: "none", position: "absolute", top: "-9999px" }}
      ></div>

      {/* Main container with proper layout */}
      <div className="min-h-screen w-full max-w-5xl px-4 flex-1  mx-auto">
        {/* Fixed header */}
        {/* <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center gap-2 border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="flex items-center gap-2  w-full mx-auto">
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="#">Grovio</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Settings</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header> */}

        {/* Main content with consistent spacing and max width */}
        <main className="w-full  mx-auto  py-6 space-y-8">
          {/* Page Header */}
          <div className="space-y-2">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-primary/10 rounded-xl">
                <Settings className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl md:text-4xl font-bold tracking-tight bg-gradient-to-r from-primary to-blue-600 bg-clip-text text-transparent">
                  Settings
                </h1>
                <p className="text-lg text-muted-foreground">
                  Manage your account, team, and platform preferences
                </p>
              </div>
            </div>
          </div>

          {/* Settings Tabs */}
          <Tabs defaultValue="organization" className="space-y-8">
            {/* Organization & Platforms */}
            <TabsContent value="organization" className="space-y-8">
              {/* Project Details */}
              <Card className="relative overflow-hidden">
                <CardHeader className="pb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-blue-100 dark:bg-blue-900/20 rounded-lg">
                      <Building2 className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">Project Details</CardTitle>
                      <CardDescription>
                        Manage your project information and branding
                      </CardDescription>
                    </div>
                    <div className="ml-auto flex gap-2">
                      {isEditingProject ? (
                        <>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setProjectName(initialProjectName);
                              setProjectDescription(initialProjectDescription);
                              setIsEditingProject(false);
                            }}
                          >
                            Cancel
                          </Button>
                          <Button
                            size="sm"
                            onClick={async () => {
                              if (!orgId) return;
                              try {
                                setIsSavingProject(true);
                                const res = await fetch(
                                  `/api/memory/brand_summary?organization_id=${orgId}`,
                                  {
                                    method: "PUT",
                                    headers: {
                                      "Content-Type": "application/json",
                                    },
                                    body: JSON.stringify({
                                      organization_name: projectName,
                                      summary: projectDescription,
                                    }),
                                  }
                                );
                                const data = await res.json();
                                if (!res.ok || !data?.success) {
                                  throw new Error(
                                    data?.error ||
                                      data?.message ||
                                      "Failed to save"
                                  );
                                }
                                toast({
                                  title: "Saved",
                                  description: "Project details updated.",
                                });
                                setInitialProjectName(projectName);
                                setInitialProjectDescription(
                                  projectDescription
                                );
                                setIsEditingProject(false);
                              } catch (e: any) {
                                toast({
                                  title: "Save failed",
                                  description: e?.message || "Unable to save.",
                                  variant: "destructive",
                                });
                              } finally {
                                setIsSavingProject(false);
                              }
                            }}
                            disabled={isSavingProject}
                          >
                            {isSavingProject ? (
                              <>
                                <LoaderSpinner className="w-4 h-4 mr-2 animate-spin" />
                                Saving...
                              </>
                            ) : (
                              "Save"
                            )}
                          </Button>
                        </>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => setIsEditingProject(true)}
                        >
                          Edit
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <Label
                        htmlFor="project-name"
                        className="text-sm font-semibold"
                      >
                        Project Name
                      </Label>
                      <Input
                        id="project-name"
                        value={projectName}
                        onChange={(e) => setProjectName(e.target.value)}
                        placeholder="Enter project name"
                        className="h-11"
                        readOnly={!isEditingProject}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-semibold">
                        Project Status
                      </Label>
                      <div className="flex items-center gap-3 p-3 bg-green-50 dark:bg-green-950/20 rounded-lg border border-green-200 dark:border-green-800 h-11">
                        <CheckCircle className="h-5 w-5 text-green-600" />
                        <span className="text-sm font-medium text-green-700 dark:text-green-300">
                          Active
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label
                      htmlFor="project-description"
                      className="text-sm font-semibold"
                    >
                      Project Description
                    </Label>
                    <Textarea
                      id="project-description"
                      value={projectDescription}
                      onChange={(e) => setProjectDescription(e.target.value)}
                      placeholder="Describe your project"
                      className="min-h-[100px] resize-none"
                      readOnly={!isEditingProject}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Connected Platforms */}
              <Card className="relative overflow-hidden">
                <CardHeader className="pb-6">
                  <div className="flex items-center gap-3">
                    <div className="p-2 bg-purple-100 dark:bg-purple-900/20 rounded-lg">
                      <Globe className="h-5 w-5 text-purple-600" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">
                        Connected Platforms
                      </CardTitle>
                      <CardDescription>
                        Manage your platform connections and permissions
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {platforms.map(
                      (platform: SocialPlatform, index: number) => {
                        const IconComponent =
                          platformIcons[
                            platform.id.split(
                              "_"
                            )[0] as keyof typeof platformIcons
                          ] || Globe;
                        return (
                          <Card
                            key={`${platform.id}-${
                              platform.server_id || index
                            }`}
                            className="relative overflow-hidden hover:shadow-lg transition-all duration-300 h-full"
                          >
                            <CardContent className="p-6 h-full flex flex-col">
                              <div className="flex items-start justify-between mb-4">
                                <div className="flex items-center gap-3">
                                  <div
                                    className={`p-2 ${platform.color} rounded-lg`}
                                  >
                                    <IconComponent className="h-5 w-5 text-white" />
                                  </div>
                                  <div>
                                    <h3 className="font-semibold text-lg">
                                      {platform.name}
                                    </h3>
                                    <Badge
                                      className={getStatusColor(
                                        platform.status
                                      )}
                                    >
                                      {platform.status}
                                    </Badge>
                                  </div>
                                </div>
                              </div>

                              <div className="">
                                <Button
                                  onClick={() =>
                                    handlePlatformToggle(platform.id)
                                  }
                                  className={`w-full ${
                                    platform.status === "connected"
                                      ? "bg-red-500 hover:bg-red-600 text-white"
                                      : "bg-green-500 hover:bg-green-600 text-white"
                                  }`}
                                >
                                  {platform.status === "connected"
                                    ? "Disconnect"
                                    : "Connect"}
                                </Button>
                              </div>
                            </CardContent>
                          </Card>
                        );
                      }
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>

          {/* Modals */}
          {/* Telegram OTP Modal */}
          <Dialog
            open={telegramModalOpen}
            onOpenChange={handleTelegramModalClose}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 to-cyan-600 text-lg">
                    ✈️
                  </div>
                  Connect Telegram Channel
                </DialogTitle>
                <DialogDescription>
                  Follow the steps below to connect your Telegram channel or
                  group.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {/* Instructions */}
                <div className="space-y-4">
                  <div className="rounded-lg border border-blue-200 bg-blue-50 p-4">
                    <h4 className="text-sm font-medium text-blue-900 mb-2 flex items-center gap-2">
                      <MessageCircle className="h-4 w-4" />
                      Setup Instructions
                    </h4>
                    <ol className="text-sm text-blue-800 space-y-2 list-decimal list-inside">
                      <li>
                        Add our bot (copy bot name from below) to your telegram
                        group or channel
                      </li>
                      <li>
                        You would receive an OTP on your telegram group or
                        channel, copy and paste that below in "Enter OTP" text
                        box
                      </li>
                      <li>Click on connect channel</li>
                    </ol>
                  </div>
                  {/* Bot Username to Add */}
                  <div className="space-y-2">
                    <label className="text-sm font-medium">Bot Username</label>
                    <div className="flex items-center gap-2">
                      <Input
                        value="@Grovio_AI_bot"
                        readOnly
                        className="bg-muted"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          navigator.clipboard.writeText("@Grovio_AI_bot");
                          toast({
                            title: "Copied!",
                            description: "Bot username copied to clipboard.",
                          });
                        }}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                {/* OTP Input */}
                <div className="space-y-2">
                  <label htmlFor="otp" className="text-sm font-medium">
                    Enter OTP received in your telegram group or channel
                  </label>
                  <Input
                    id="otp"
                    placeholder="Enter 6-digit OTP"
                    value={otpValue}
                    onChange={(e) => setOtpValue(e.target.value.trim())}
                    maxLength={6}
                    className="text-center font-mono text-lg tracking-wider"
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                  />
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={handleTelegramModalClose}
                    className="flex-1"
                    disabled={isSubmittingOtp}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={handleTelegramOtpSubmit}
                    disabled={!otpValue.trim() || isSubmittingOtp}
                    className="flex-1"
                  >
                    {isSubmittingOtp ? (
                      <>
                        <LoaderSpinner className="w-4 h-4 mr-2 animate-spin" />
                        Verifying...
                      </>
                    ) : (
                      "Connect Channel"
                    )}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Farcaster Connection Modal */}
          <Dialog
            open={farcasterModalOpen}
            onOpenChange={handleFarcasterModalClose}
          >
            <DialogContent className="sm:max-w-md">
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-purple-500 to-pink-600 text-lg">
                    ⋒
                  </div>
                  {isFarcasterDisconnect
                    ? "Disconnect Farcaster"
                    : "Connect Farcaster"}
                </DialogTitle>
              </DialogHeader>

              <div className="space-y-6 py-4">
                {!farcasterSignInData ? (
                  <div className="space-y-4">
                    <div className="text-center">
                      <p className="text-sm text-muted-foreground mb-4">
                        {isFarcasterDisconnect
                          ? "Click the button below to disconnect with your Farcaster account using Neynar.\n Click on 3 dots on top and click disconnect to disconnect"
                          : "Click the button below to sign in with your Farcaster account using Neynar."}
                      </p>

                      {/* Custom Neynar Sign-in Button */}
                      <Button
                        onClick={() => {
                          console.log("🔘 Neynar button clicked in settings");

                          // Find the hidden widget and trigger its click
                          const hiddenWidget = document.getElementById(
                            "hidden-neynar-widget"
                          );
                          console.log("🔍 Hidden widget found:", hiddenWidget);
                          console.log(
                            "🔍 Widget innerHTML:",
                            hiddenWidget?.innerHTML
                          );

                          if (hiddenWidget) {
                            // Look for the actual button inside the widget
                            const signInButton =
                              hiddenWidget.querySelector("button") ||
                              hiddenWidget.querySelector("a") ||
                              hiddenWidget.querySelector('[role="button"]');
                            console.log(
                              "🔍 Sign-in button found:",
                              signInButton
                            );

                            if (signInButton) {
                              console.log("✅ Clicking sign-in button...");
                              (signInButton as HTMLElement).click();
                            } else {
                              console.log(
                                "❌ No sign-in button found, trying fallback..."
                              );
                              // Fallback: try to trigger the widget manually
                              const event = new Event("click");
                              hiddenWidget.dispatchEvent(event);

                              // Also try to manually initialize Neynar
                              if (
                                window.NeynarSignIn &&
                                typeof window.NeynarSignIn.init === "function"
                              ) {
                                console.log(
                                  "🔄 Manually initializing Neynar..."
                                );
                                try {
                                  window.NeynarSignIn.init();
                                } catch (error) {
                                  console.error(
                                    "❌ Error manually initializing Neynar:",
                                    error
                                  );
                                }
                              } else {
                                console.log("❌ NeynarSignIn not available");

                                // Last resort: try to reload the script
                                console.log(
                                  "🔄 Trying to reload Neynar script..."
                                );
                                const newScript =
                                  document.createElement("script");
                                newScript.src =
                                  "https://neynarxyz.github.io/siwn/raw/1.2.0/index.js";
                                newScript.async = true;
                                newScript.onload = () => {
                                  console.log(
                                    "✅ Neynar script reloaded successfully"
                                  );
                                  setTimeout(() => {
                                    if (
                                      window.NeynarSignIn &&
                                      typeof window.NeynarSignIn.init ===
                                        "function"
                                    ) {
                                      console.log(
                                        "🔄 Initializing after reload..."
                                      );
                                      window.NeynarSignIn.init();
                                    }
                                  }, 500);
                                };
                                document.head.appendChild(newScript);
                              }
                            }
                          } else {
                            console.error("❌ Hidden widget not found!");
                          }
                        }}
                        className="w-full bg-black hover:bg-gray-800 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                      >
                        <div className="w-5 h-5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                          <span className="text-white text-xs font-bold">
                            N
                          </span>
                        </div>
                        Sign in with Neynar
                      </Button>
                    </div>
                  </div>
                ) : isFarcasterLoading ? (
                  <div className="space-y-4">
                    <div className="p-4 bg-blue-50 border border-blue-200 rounded-md">
                      <h3 className="text-lg font-semibold text-blue-800 mb-2">
                        🔄 Connecting Farcaster...
                      </h3>
                      <p className="text-blue-600 text-sm">
                        Please wait while we fetch your profile information.
                      </p>
                      <div className="mt-2">
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600"></div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="p-4 bg-green-50 border border-green-200 rounded-md">
                      <h3 className="text-lg font-semibold text-green-800 mb-2">
                        ✅ Farcaster Connected!
                      </h3>
                      <p className="text-green-600 text-sm">
                        Your Farcaster account has been successfully connected.
                      </p>
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-2">
                  <Button
                    variant="outline"
                    onClick={handleFarcasterModalClose}
                    className="flex-1"
                    disabled={isFarcasterLoading}
                  >
                    {farcasterSignInData ? "Close" : "Cancel"}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Invite User Modal */}
          <Dialog open={isInviteModalOpen} onOpenChange={setIsInviteModalOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-xl">
                  Invite Team Member
                </DialogTitle>
                <DialogDescription>
                  Send an invitation to join your team with the specified role.
                </DialogDescription>
              </DialogHeader>
              <div className="grid gap-6 py-4">
                <div className="space-y-2">
                  <Label
                    htmlFor="invite-email"
                    className="text-sm font-semibold"
                  >
                    Email Address
                  </Label>
                  <Input
                    id="invite-email"
                    type="email"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    placeholder="colleague@company.com"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label
                    htmlFor="invite-role"
                    className="text-sm font-semibold"
                  >
                    Role
                  </Label>
                  <Select value={inviteRole} onValueChange={setInviteRole}>
                    <SelectTrigger className="h-11">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin - Full access</SelectItem>
                      <SelectItem value="manager">
                        Manager - Can edit and launch
                      </SelectItem>
                      <SelectItem value="viewer">
                        Viewer - Read-only access
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <DialogFooter className="gap-3">
                <Button
                  variant="outline"
                  onClick={() => setIsInviteModalOpen(false)}
                  className="bg-transparent"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleInviteUser}
                  className="bg-primary hover:bg-primary/90"
                >
                  <Mail className="h-4 w-4 mr-2" />
                  Send Invitation
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Delete Account Confirmation Modal */}
          <Dialog open={isDeleteModalOpen} onOpenChange={setIsDeleteModalOpen}>
            <DialogContent className="sm:max-w-[500px]">
              <DialogHeader>
                <DialogTitle className="text-xl text-red-700 dark:text-red-300">
                  Delete Account
                </DialogTitle>
                <DialogDescription>
                  This action cannot be undone. This will permanently delete
                  your account and remove all data from our servers.
                </DialogDescription>
              </DialogHeader>
              <div className="py-4">
                <div className="p-4 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="h-5 w-5 text-red-600 mt-0.5" />
                    <div className="space-y-2">
                      <h4 className="font-semibold text-red-900 dark:text-red-100">
                        Warning
                      </h4>
                      <p className="text-sm text-red-700 dark:text-red-300">
                        All your projects, analytics data, team members, and
                        settings will be permanently deleted.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <DialogFooter className="gap-3">
                <Button
                  variant="outline"
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="bg-transparent"
                >
                  Cancel
                </Button>
                <Button className="bg-red-600 hover:bg-red-700 text-white">
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete Account
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Twitter modal removed - now using OAuth flow like onboarding */}
        </main>
      </div>
      <Toaster />
    </TooltipProvider>
  );
}
