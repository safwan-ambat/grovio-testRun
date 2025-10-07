"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@clerk/nextjs";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Check,
  ExternalLink,
  Zap,
  Loader2,
  LinkIcon,
  Copy,
  MessageCircle,
  AtSign,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { OnboardingData } from "@/components/onboarding-flow";
import getDiscordAuthUrl from "@/lib/discordAuth";
import { UpdataOnboardingData } from "@/action/getOnboardingStatus";
import { connectTelegramToSocial } from "@/action/connectTelegram";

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

// Helper functions for storage with fallback (for Discord redirect only)
const setStorageItem = (key: string, value: string): void => {
  try {
    sessionStorage.setItem(key, value);
    localStorage.setItem(key, value);
  } catch (e) {
    console.error("Error writing to storage:", e);
  }
};

interface ConnectChannelsScreenProps {
  data: OnboardingData;
  updateData: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  currentStep: number;
}

const platforms = [
  {
    id: "discord",
    name: "Discord",
    description:
      "Connect your Discord server for community engagement analysis",
    icon: "🎮",
    color: "from-indigo-500 to-purple-600",
    features: ["Community insights", "Engagement metrics", "Voice analysis"],
  },
  {
    id: "telegram",
    name: "Telegram",
    description: "Integrate with your Telegram channel or group",
    icon: "✈️",
    color: "from-blue-500 to-cyan-600",
    features: ["Channel analytics", "Message patterns", "User engagement"],
  },
  {
    id: "x",
    name: "X (Twitter)",
    description: "Connect your X account for social media presence analysis",
    icon: "🐦",
    color: "from-gray-600 to-gray-800",
    features: ["Tweet analysis", "Audience insights", "Brand mentions"],
  },
  {
    id: "farcaster",
    name: "Farcaster",
    description:
      "Connect your Farcaster account for decentralized social media analysis",
    icon: "⋒",
    color: "from-purple-500 to-pink-600",
    features: [
      "Cast analysis",
      "Decentralized insights",
      "Community engagement",
    ],
  },
];

export function ConnectChannelsScreen({
  data,
  updateData,
  onNext,
  currentStep,
}: ConnectChannelsScreenProps) {
  const [connecting, setConnecting] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [telegramModalOpen, setTelegramModalOpen] = useState(false);
  const [otpValue, setOtpValue] = useState("");
  const [isSubmittingOtp, setIsSubmittingOtp] = useState(false);
  const [farcasterModalOpen, setFarcasterModalOpen] = useState(false);
  const [farcasterSignInData, setFarcasterSignInData] = useState<any>(null);
  const [isFarcasterLoading, setIsFarcasterLoading] = useState(false);
  const [hasSocials, setHasSocials] = useState(false);
  const [isCheckingSocials, setIsCheckingSocials] = useState(true);
  const [connectedPlatforms, setConnectedPlatforms] = useState<string[]>([]);
  const { toast } = useToast();
  const { userId, isSignedIn, isLoaded, orgId } = useAuth();

  // Check if organization has socials in the database
  const checkOrganizationSocials = async () => {
    if (!orgId) {
      setIsCheckingSocials(false);
      return;
    }

    try {
      // First get the organization's g_id
      const orgResponse = await fetch("/api/onboarding");
      if (!orgResponse.ok) {
        console.log("[ConnectChannels] Failed to get organization data");
        setIsCheckingSocials(false);
        return;
      }

      const orgData = await orgResponse.json();
      if (!orgData.organization?.gId) {
        console.log("[ConnectChannels] No organization g_id found");
        setIsCheckingSocials(false);
        return;
      }

      // Check what platforms are connected in socials collection
      const socialsResponse = await fetch(
        `/api/social/platforms?orgId=${orgData.organization.gId}`
      );
      if (socialsResponse.ok) {
        const socialsData = await socialsResponse.json();
        setHasSocials(!!socialsData.exists);

        // Normalize platforms coming from server
        const normalizedPlatforms = (socialsData.connectedPlatforms || [])
          .map((p: string) => (typeof p === "string" ? p.toLowerCase() : p))
          .map((p: string) => (p === "twitter" ? "x" : p))
          .filter((p: string) => !!p);

        setConnectedPlatforms(normalizedPlatforms);

        // Merge into local connectedChannels while preserving any in-progress UI state
        if (normalizedPlatforms.length > 0) {
          const merged = Array.from(
            new Set([...(data.connectedChannels || []), ...normalizedPlatforms])
          );
          updateData({ connectedChannels: merged });
          console.log(
            "[ConnectChannels] Connected platforms from database (normalized):",
            normalizedPlatforms
          );
        }
      } else {
        console.log("[ConnectChannels] Failed to check socials");
        setHasSocials(false);
        setConnectedPlatforms([]);
      }
    } catch (error) {
      console.error(
        "[ConnectChannels] Error checking organization socials:",
        error
      );
      setHasSocials(false);
      setConnectedPlatforms([]);
    } finally {
      setIsCheckingSocials(false);
    }
  };

  // Check organization socials on mount
  useEffect(() => {
    checkOrganizationSocials();
  }, [orgId]);

  // Handle Twitter OAuth callback success
  useEffect(() => {
    const searchParams = new URLSearchParams(window.location.search);
    const connected = searchParams.get("connected");
    const username = searchParams.get("username");

    if (connected === "twitter" && username) {
      // Add Twitter to connected channels
      const newConnectedChannels = [...data.connectedChannels];
      if (!newConnectedChannels.includes("x")) {
        newConnectedChannels.push("x");
      }

      updateData({
        socialLinks: { ...(data.socialLinks || {}), x: `@${username}` },
        connectedChannels: newConnectedChannels,
      });

      // Update connected platforms state
      setConnectedPlatforms((prev) =>
        Array.from(new Set([...(prev || []), "x"]))
      );

      toast({
        title: "X connected",
        description: `Connected as @${username}.`,
      });

      // Clean up URL
      const newUrl = window.location.pathname;
      window.history.replaceState({}, "", newUrl);

      // Refresh socials from server to ensure consistency
      setTimeout(() => {
        checkOrganizationSocials();
      }, 1000);
    }
  }, []);

  // Setup Neynar sign-in callback and load script
  useEffect(() => {
    // Define the global callback function
    window.onSignInSuccess = async (data: NeynarSignInData) => {
      await handleFarcasterConnection(data);
    };

    // Load the Neynar SIWN script
    const script = document.createElement("script");
    script.src = "https://neynarxyz.github.io/siwn/raw/1.2.0/index.js";
    script.async = true;
    script.onerror = () => {
      console.error("Failed to load Neynar SIWN script");
    };

    document.head.appendChild(script);

    return () => {
      // Cleanup
      if (document.head.contains(script)) {
        document.head.removeChild(script);
      }
    };
  }, []);

  // Initialize Neynar widget when modal opens
  useEffect(() => {
    if (farcasterModalOpen && !farcasterSignInData) {
      // Small delay to ensure DOM is rendered
      const timer = setTimeout(() => {
        const initWidget = () => {
          const widgetElement = document.getElementById("neynar-signin-widget");
          if (widgetElement) {
            // Clear any existing content
            widgetElement.innerHTML = "";

            // Create the widget HTML directly
            const widgetHTML = `
              <div class="neynar_signin" 
                   data-client_id="${
                     process.env.NEXT_PUBLIC_NEYNAR_CLIENT_ID ||
                     "YOUR_NEYNAR_CLIENT_ID"
                   }"
                   data-success-callback="onSignInSuccess"
                   data-theme="dark">
              </div>
            `;

            // Insert the widget HTML
            widgetElement.innerHTML = widgetHTML;

            // Try to initialize the widget
            if (
              window.NeynarSignIn &&
              typeof window.NeynarSignIn.init === "function"
            ) {
              try {
                window.NeynarSignIn.init();
              } catch (error) {
                console.error("Error initializing Neynar widget:", error);
              }
            } else {
              // Try to trigger a DOMContentLoaded event to reinitialize
              const event = new Event("DOMContentLoaded");
              document.dispatchEvent(event);

              // Also try to manually trigger the widget
              setTimeout(() => {
                if (window.NeynarSignIn) {
                  window.NeynarSignIn.init();
                }
              }, 500);
            }
          }
        };

        initWidget();

        // Retry if not successful
        const retryTimer = setTimeout(() => {
          initWidget();
        }, 1500);

        return () => clearTimeout(retryTimer);
      }, 500);

      return () => clearTimeout(timer);
    }
  }, [farcasterModalOpen, farcasterSignInData]);

  const handleConnect = async (platformId: string) => {
    const platform = platforms.find((p) => p.id === platformId);

    // If platform is Discord, redirect to auth URL with current step as state
    if (platformId === "discord") {
      // Ensure data is saved to storage before redirecting
      setStorageItem("onboarding-state", JSON.stringify(data));
      setStorageItem("onboarding-step", currentStep.toString());

      // Create state object with explicit step number
      const stateObject = {
        step: currentStep,
        data: data,
        timestamp: Date.now(), // Add timestamp for debugging
      };

      console.log("[ConnectChannels] Sending state to Discord:", stateObject);

      const authUrl = getDiscordAuthUrl(JSON.stringify(stateObject));
      if (authUrl) {
        window.location.href = authUrl;
      } else {
        toast({
          title: "Configuration Error",
          description: "Discord integration is not properly configured.",
          variant: "destructive",
        });
      }
      return;
    }

    // If platform is Telegram, open the OTP modal
    if (platformId === "telegram") {
      setTelegramModalOpen(true);
      return;
    }

    // If platform is X (Twitter), redirect to OAuth flow
    if (platformId === "x") {
      const returnTo = encodeURIComponent(
        window.location.pathname + window.location.search
      );
      window.location.href = `/auth/twitter/start?returnTo=${returnTo}`;
      return;
    }

    // If platform is Farcaster, open the Farcaster modal
    if (platformId === "farcaster") {
      setFarcasterModalOpen(true);
      return;
    }

    setConnecting(platformId);

    // Simulate connection process with realistic timing for other platforms
    await new Promise((resolve) => setTimeout(resolve, 2500));

    const newConnectedChannels = [...data.connectedChannels];
    if (!newConnectedChannels.includes(platformId)) {
      newConnectedChannels.push(platformId);
      updateData({ connectedChannels: newConnectedChannels });

      toast({
        title: "Integration successful",
        description: `${platform?.name} has been connected to your account.`,
      });
    }

    setConnecting(null);
  };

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

      // Add Telegram to connected channels
      const newConnectedChannels = [...data.connectedChannels];
      if (!newConnectedChannels.includes("telegram")) {
        newConnectedChannels.push("telegram");
        updateData({ connectedChannels: newConnectedChannels });
      }

      toast({
        title: "Telegram Connected!",
        description: "Your Telegram channel has been successfully connected.",
      });

      // Close modal and reset state
      setTelegramModalOpen(false);
      setOtpValue("");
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

  const handleModalClose = () => {
    setTelegramModalOpen(false);
    setOtpValue("");
  };

  const handleFarcasterModalClose = () => {
    setFarcasterModalOpen(false);
    setFarcasterSignInData(null);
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

  // Handle Farcaster connection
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
        // Social collection save is now handled in the profile route

        // Add Farcaster to connected channels
        const mergedChannels = Array.from(
          new Set([...(data.connectedChannels || []), "farcaster"])
        );
        updateData({
          connectedChannels: mergedChannels,
          socialLinks: {
            ...(data.socialLinks || {}),
            farcaster: `@${signInData.username || signInData.fid}`,
          },
        });

        // Ensure local platform badges stay in sync without needing a full refresh
        setConnectedPlatforms((prev) =>
          Array.from(new Set([...(prev || []), "farcaster"]))
        );

        // Fire-and-forget: re-check socials from the server to reconcile state
        checkOrganizationSocials();

        toast({
          title: "Farcaster Connected!",
          description: `Connected as @${signInData.username || signInData.fid}`,
        });

        // Close modal
        setFarcasterModalOpen(false);
        setFarcasterSignInData(null);

        // Reload to ensure the entire onboarding state reflects server truth
        setTimeout(() => {
          if (typeof window !== "undefined") {
            window.location.reload();
          }
        }, 600);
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

  const handleSubmit = async () => {
    // Validation checks first
    if (data.connectedChannels.length === 0) {
      toast({
        title: "Integration required",
        description:
          "Please connect at least one platform to continue with the analysis.",
        variant: "destructive",
      });
      return;
    }

    // Check if user is authenticated
    if (!isLoaded) {
      toast({
        title: "Loading...",
        description: "Please wait while we verify your authentication.",
        variant: "default",
      });
      return;
    }

    if (!isSignedIn || !userId) {
      toast({
        title: "Authentication required",
        description: "Please log in to save your onboarding data.",
        variant: "destructive",
      });
      // Redirect to login page
      window.location.href = "/login";
      return;
    }

    setSaving(true);

    try {
      console.log("[ConnectChannelsScreen] Sending onboarding data:", data);

      // Save onboarding data to database
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error("Failed to save onboarding data");
      }

      const result = await response.json();

      // Update onboarding status after successfully saving data
      const onboardingStatus = await UpdataOnboardingData();
      if (onboardingStatus) {
        console.log("Onboarding status updated successfully");
      } else {
        console.error("Failed to update onboarding status");
      }

      toast({
        title: "Onboarding completed",
        description:
          "Your data has been saved and marketing channels are ready for analysis.",
      });

      setTimeout(onNext, 800);
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      toast({
        title: "Error saving data",
        description:
          "There was an error saving your onboarding data. Please try again.",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const isFormValid =
    data.connectedChannels.length > 0 || connectedPlatforms.length > 0;

  return (
    <>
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

      <div className="container mx-auto flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-8">
        <div className="w-full max-w-5xl animate-slide-up">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
              <LinkIcon className="h-6 w-6 text-primary" />
            </div>
            <h1 className="text-2xl font-semibold tracking-tight">
              Connect Marketing Channels
            </h1>
            <p className="mt-2 text-sm text-muted-foreground max-w-2xl mx-auto">
              Connect at least one platform to analyze your brand voice,
              community engagement, and content performance
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-3">
            {platforms.map((platform) => {
              const isConnected =
                data.connectedChannels.includes(platform.id) ||
                connectedPlatforms.includes(platform.id);
              const isConnecting = connecting === platform.id;
              const shouldShowConnect = !isConnected;

              return (
                <Card
                  key={platform.id}
                  className={cn(
                    "relative overflow-hidden border-border/50 shadow-lg transition-all duration-300 hover:shadow-xl",
                    isConnected &&
                      "ring-2 ring-green-500/20 border-green-500/30",
                    isConnecting && "animate-pulse-subtle"
                  )}
                >
                  <div
                    className={cn(
                      "absolute inset-0 bg-gradient-to-br opacity-5",
                      platform.color
                    )}
                  />

                  <CardHeader className="relative pb-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={cn(
                            "flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br text-xl shadow-sm",
                            platform.color
                          )}
                        >
                          {platform.icon}
                        </div>
                        <div>
                          <CardTitle className="text-lg font-semibold">
                            {platform.name}
                          </CardTitle>
                          {isConnected && (
                            <Badge
                              variant="secondary"
                              className="mt-1 bg-green-500/10 text-green-600 border-green-500/20"
                            >
                              <Check className="w-3 h-3 mr-1" />
                              Connected
                            </Badge>
                          )}
                        </div>
                      </div>
                    </div>
                    <CardDescription className="text-sm leading-relaxed">
                      {platform.description}
                    </CardDescription>
                  </CardHeader>

                  <CardContent className="relative space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        Features included
                      </p>
                      <ul className="space-y-1">
                        {platform.features.map((feature) => (
                          <li
                            key={feature}
                            className="flex items-center gap-2 text-sm"
                          >
                            <div className="h-1.5 w-1.5 rounded-full bg-primary" />
                            {feature}
                          </li>
                        ))}
                      </ul>
                    </div>

                    <div className="pt-2">
                      {shouldShowConnect ? (
                        <Button
                          className="w-full transition-all duration-200 hover:shadow-md"
                          onClick={() => handleConnect(platform.id)}
                          disabled={isConnecting}
                        >
                          {isConnecting ? (
                            <>
                              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                              Connecting...
                            </>
                          ) : (
                            <>
                              <Zap className="w-4 h-4 mr-2" />
                              Connect
                            </>
                          )}
                        </Button>
                      ) : (
                        <div className="w-full py-2 px-4 text-center text-sm text-muted-foreground bg-muted/50 rounded-md text-green-600">
                          Connected
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <div className="text-center space-y-4">
            <Button
              onClick={handleSubmit}
              className="min-w-[160px] transition-all duration-200 hover:shadow-md"
              disabled={!isFormValid || saving}
              size="lg"
            >
              {saving ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  Saving...
                </>
              ) : (
                "Begin Analysis"
              )}
            </Button>

            {!isFormValid && (
              <p className="text-sm text-muted-foreground">
                Connect at least one platform to continue
              </p>
            )}

            {isFormValid && (
              <p className="text-sm text-green-600 flex items-center justify-center gap-1">
                <Check className="h-4 w-4" />
                {connectedPlatforms.length > 0
                  ? `${connectedPlatforms.length} platform${
                      connectedPlatforms.length > 1 ? "s" : ""
                    } already connected`
                  : `${data.connectedChannels.length} platform${
                      data.connectedChannels.length > 1 ? "s" : ""
                    } connected`}
              </p>
            )}
          </div>
        </div>

        {/* Telegram OTP Modal */}
        <Dialog open={telegramModalOpen} onOpenChange={handleModalClose}>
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
                      channel, copy and paste that below in "Enter OTP" text box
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
                {/* OTP to share in group
              <div className="space-y-2">
                <label className="text-sm font-medium">
                  Share this code in your group
                </label>
                <div className="flex items-center gap-2">
                  <Input
                    value="/verify TEMP_OTP_123456"
                    readOnly
                    className="bg-muted font-mono"
                  />
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigator.clipboard.writeText("/verify TEMP_OTP_123456");
                      toast({
                        title: "Copied!",
                        description: "Verification code copied to clipboard.",
                      });
                    }}
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
              </div> */}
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
                  onClick={handleModalClose}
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
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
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

        {/* Farcaster Modal */}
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
                Connect Farcaster
              </DialogTitle>
            </DialogHeader>

            <div className="space-y-6 py-4">
              {!farcasterSignInData ? (
                <div className="space-y-4">
                  <div className="text-center">
                    <p className="text-sm text-muted-foreground mb-4">
                      Click the button below to sign in with your Farcaster
                      account using Neynar.
                    </p>

                    {/* Custom Neynar Sign-in Button */}
                    <Button
                      onClick={() => {
                        // Find the hidden widget and trigger its click
                        const hiddenWidget = document.getElementById(
                          "hidden-neynar-widget"
                        );
                        if (hiddenWidget) {
                          // Look for the actual button inside the widget
                          const signInButton =
                            hiddenWidget.querySelector("button") ||
                            hiddenWidget.querySelector("a") ||
                            hiddenWidget.querySelector('[role="button"]');
                          if (signInButton) {
                            (signInButton as HTMLElement).click();
                          } else {
                            // Fallback: try to trigger the widget manually
                            const event = new Event("click");
                            hiddenWidget.dispatchEvent(event);
                          }
                        }
                      }}
                      className="w-full bg-black hover:bg-gray-800 text-white font-medium py-3 px-4 rounded-lg transition-colors flex items-center justify-center gap-2"
                    >
                      <div className="w-5 h-5 bg-gradient-to-r from-purple-500 to-pink-500 rounded-full flex items-center justify-center">
                        <span className="text-white text-xs font-bold">N</span>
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
      </div>
    </>
  );
}
