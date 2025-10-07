"use client";

import React, { useState, useEffect } from "react";
import {
  Search,
  Download,
  AlertTriangle,
  Shield,
  Users,
  Activity,
  CheckCircle,
  Power,
  Trash2,
  Settings,
  RefreshCw
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";

import type {
  PendingAction,
  ModeratedMessage,
  UserAction,
  ModerationPlatform,
} from "@/components/moderation-components/types";

// Import the separated components
import ModerationParameters from "@/components/moderation-components/moderationSettings";
import PendingActions from "@/components/moderation-components/pendingActions";
import ModeratedMessagesLog from "@/components/moderation-components/moderationMessageLogs";
import UserActionsLog from "@/components/moderation-components/userActionsLog";
import axios from "axios";
import { useAuth, useUser } from "@clerk/nextjs";
import { getSocialDynamic, SocialPlatform } from "@/action/getSocialDynamic";

type Platform = "discord" | "telegram" ;

interface ModerationRule {
  key: string;
  description: string;
  active: boolean;
}

export interface ModerationRulesData {
  _id: string;
  org_id: string;
  discord?: {
    server_id: string;
    rules: ModerationRule[];
    moderation: boolean;
    auto_reply: boolean;
    custom_confidence: number;
  };
  telegram?: {
    chat_id: string;
    rules: ModerationRule[];
    moderation: boolean;
    auto_reply: boolean;
    custom_confidence: number;
  };
  created_at: string;
  updated_at: string;
}

interface ModerationStats {
  messages: number;
  actions: number;
  botActions: number;
  pending: number;
}

const ModerationDashboard: React.FC = () => {
  const { userId, orgId, isLoaded: authLoaded } = useAuth();
  const { user, isLoaded: userLoaded } = useUser();

  // Connected platforms state
  const [connectedPlatforms, setConnectedPlatforms] = useState<
    SocialPlatform[]
  >([]);
  const [isLoadingPlatforms, setIsLoadingPlatforms] = useState(true);

  // Fetch connected platforms when auth + org ready
  useEffect(() => {
    if (!authLoaded || !orgId) return;

    const fetchPlatforms = async () => {
      try {
        setIsLoadingPlatforms(true);
        const platforms = await getSocialDynamic(true); // connectedOnly
        console.log("Fetched connected platforms:", platforms);
        setConnectedPlatforms(platforms);

        // Ensure activePlatform is valid
        if (platforms.length > 0) {
          const defaultPlatform = platforms[0].platform.toLowerCase();
          console.log("Default platform determined:", defaultPlatform);
          setActivePlatform((prev) =>
            prev && platforms.some((p) => p.platform.toLowerCase() === prev)
              ? prev
              : (defaultPlatform as ModerationPlatform)
          );
        }
      } catch (error) {
        console.error("Error loading connected platforms:", error);
      } finally {
        setIsLoadingPlatforms(false);
      }
    };

    fetchPlatforms();
  }, [authLoaded, orgId]);

  const [activePlatform, setActivePlatform] =
    useState<ModerationPlatform>("discord");
  const [searchTerm, setSearchTerm] = useState("");
  const [ruleFilter, setRuleFilter] = useState("all");
  const [severityFilter, setSeverityFilter] = useState("all");
  const [isActionModalOpen, setIsActionModalOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<PendingAction | null>(
    null
  );
  const [actionReason, setActionReason] = useState("");
  const [userAction, setUserAction] = useState<string>("");
  const [suspensionDuration, setSuspensionDuration] =
    useState<string>("1-hour");
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState(
    "Settings saved successfully"
  );
  const [selectedServer, setSelectedServer] = useState("");
  const [selectedModerationParams, setSelectedModerationParams] = useState<
    string[]
  >([]);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [moderationEnabled, setModerationEnabled] = useState<boolean>(true);
  const [customConfidence, setCustomConfidence] = useState<number>(75);
  const [autoReplyEnabled, setAutoReplyEnabled] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [moderatedMessages, setModeratedMessages] = useState<
    ModeratedMessage[]
  >([]);
  const [isLoadingMessages, setIsLoadingMessages] = useState<boolean>(false);
  const [pendingActions, setPendingActions] = useState<PendingAction[]>([]);
  const [isLoadingPendingActions, setIsLoadingPendingActions] =
    useState<boolean>(false);
  const [userActions, setUserActions] = useState<UserAction[]>([]);
  const [isLoadingUserActions, setIsLoadingUserActions] =
    useState<boolean>(false);
  const [email, setEmail] = useState<string>("");
  const [isProcessingAction, setIsProcessingAction] = useState<boolean>(false);

  // New state variables for dynamic moderation rules
  const [moderationRulesData, setModerationRulesData] =
    useState<ModerationRulesData | null>(null);
  const [isLoadingRules, setIsLoadingRules] = useState<boolean>(false);

  const [initialSettings, setInitialSettings] = useState({
    selectedModerationParams: [] as string[],
    moderationEnabled: false,
    autoReplyEnabled: false,
    customConfidence: 75,
  });

  const [dashboardStats, setDashboardStats] = useState<ModerationStats>({
    messages: 0,
    actions: 0,
    botActions: 0,
    pending: 0,
  });

  // Set email from Clerk user when available
  useEffect(() => {
    if (user?.primaryEmailAddress?.emailAddress) {
      setEmail(user.primaryEmailAddress.emailAddress);
    } else if (user?.emailAddresses?.[0]?.emailAddress) {
      setEmail(user.emailAddresses[0].emailAddress);
    }
  }, [user]);

  const toggleModerationParam = (paramId: string) => {
    setSelectedModerationParams((prev) =>
      prev.includes(paramId)
        ? prev.filter((id) => id !== paramId)
        : [...prev, paramId]
    );
  };

  const loadModerationRules = async () => {
    console.log("loadModerationRules called with:", {
      selectedServer,
      activePlatform,
      userId,
      orgId,
      connectedPlatforms,
      servers,
    });

    setIsLoadingRules(true);
    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      console.log("Current server ID:", currentServerid);
      console.log("Current platform:", activePlatform);
      console.log("Available servers for platform:", servers);

      if (!currentServerid) {
        console.log("No valid server ID, setting data to null");
        setModerationRulesData(null);
        setIsLoadingRules(false);
        return;
      }

      const apiUrl = `/api/moderation/rules?serverid=${currentServerid}&platform=${activePlatform}&organization_id=${orgId}`;
      console.log("Making API call to:", apiUrl);
      console.log("API call breakdown:", {
        serverid: currentServerid,
        platform: activePlatform,
        organization_id: orgId,
        userId: userId,
      });
      const response = await fetch(apiUrl);

      if (response.ok) {
        const result = await response.json();
        console.log("API response data:", result);

        // Check if no rules are set
        if (result.data === null) {
          console.log("No rules set for this organization/platform");
          setModerationRulesData(null);
          
          // Initialize with default active rules
          const defaultActiveRules = [
            "threat_or_violence",
            "hate_speech", 
            "doxxing",
            "misinformation",
            "self_harm"
          ];
          
          setSelectedModerationParams(defaultActiveRules);
          setModerationEnabled(false);
          setCustomConfidence(75);

          // Update initial settings with empty state (not default rules)
          setInitialSettings({
            selectedModerationParams: [],
            moderationEnabled: false,
            autoReplyEnabled: false,
            customConfidence: 75,
          });
          return;
        }

        const data: ModerationRulesData = result.data;
        console.log("Parsed moderation rules data:", data);

        setModerationRulesData(data);

        // Update selectedModerationParams based on active rules from database
        let platformRules: ModerationRule[] = [];
        let platformSettings = { moderation: false, auto_reply: false, custom_confidence: 75 };

        switch (activePlatform) {
          case "discord":
            platformRules = data.discord?.rules || [];
            platformSettings = {
              moderation: data.discord?.moderation || false,
              auto_reply: data.discord?.auto_reply || false,
              custom_confidence: data.discord?.custom_confidence || 75,
            };
            break;
          case "telegram":
            platformRules = data.telegram?.rules || [];
            platformSettings = {
              moderation: data.telegram?.moderation || false,
              auto_reply: data.telegram?.auto_reply || false,
              custom_confidence: data.telegram?.custom_confidence || 75,
            };
            break;
          default:
            platformRules = [];
        }

        console.log("Extracted platform rules:", platformRules);
        console.log("Extracted platform settings:", platformSettings);

        const activeRules = platformRules
          .filter((rule) => rule.active)
          .map((rule) => rule.key);

        console.log("Active rules:", activeRules);
        setSelectedModerationParams(activeRules);
        setModerationEnabled(platformSettings.moderation);
        setAutoReplyEnabled(platformSettings.auto_reply);
        setCustomConfidence(platformSettings.custom_confidence);

        // Update initial settings after loading from database
        setInitialSettings({
          selectedModerationParams: activeRules,
          moderationEnabled: platformSettings.moderation,
          autoReplyEnabled: platformSettings.auto_reply,
          customConfidence: platformSettings.custom_confidence,
        });

        console.log("Moderation rules loaded successfully:", data);
      } else {
        console.error("Failed to load moderation rules:", response.status);
        setModerationRulesData(null);
        setSelectedModerationParams([]);
      }
    } catch (error) {
      console.error("Error loading moderation rules:", error);
      setModerationRulesData(null);
      setSelectedModerationParams([]);
      // Could add a toast notification here for user feedback
    } finally {
      setIsLoadingRules(false);
    }
  };

  const loadSettings = async () => {
    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;
  
      // If no valid server ID, show default settings
      if (!currentServerid) {
        console.log("No server ID available, setting defaults");
        setModerationEnabled(false);
        setCustomConfidence(75);
        setIsLoading(false);
        return;
      }
  
      // Settings will be loaded from moderation rules API
      setModerationEnabled(false);
      setCustomConfidence(75);
      setIsLoading(false);
  
      console.log("Settings will be loaded from moderation rules");
    } catch (error) {
      console.error("Error in loadSettings:", error);
      setModerationEnabled(false);
      setCustomConfidence(75);
      setIsLoading(false);
    }
  };

  const loadModeratedMessages = async () => {
    setIsLoadingMessages(true);
    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      // If no valid server ID, show empty data
      if (!currentServerid) {
        setModeratedMessages([]);
        setIsLoadingMessages(false);
        return;
      }
      const response = await fetch(
        `/api/moderation/moderatedmessagelogs?serverid=${currentServerid}&user_id=${userId}&platform=${activePlatform}`
      );

      if (response.ok) {
        const result = await response.json();
        const messages = result.data || [];

        // Map the API data to the expected format
        const mappedMessages: ModeratedMessage[] = messages.map((msg: any) => ({
          id: msg._id,
          user: msg.username || msg.user_id, // Use direct username field
          message: msg.message_text,
          rules:
            msg.violations?.map(
              (v: any) =>
                `${v.rule
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l: string) => l.toUpperCase())} (${
                  v.confidence
                }%)`
            ) || [],
          action:
            msg.action_taken === "bot_deleted" ? "deleted" : msg.action_taken,
          moderator:
            msg.deleted_by === "bot" ? "Auto-moderation" : msg.deleted_by,
          action_taken_by: email,
          date: new Date(msg.action_taken_at).toLocaleString(),
        }));

        setModeratedMessages(mappedMessages);
        console.log("Moderated messages loaded successfully:", mappedMessages);
      } else {
        console.error("Failed to load moderated messages");
        setModeratedMessages([]);
      }
    } catch (error) {
      console.error("Error loading moderated messages:", error);
      setModeratedMessages([]);
    } finally {
      setIsLoadingMessages(false);
    }
  };

  const loadPendingActions = async () => {
    setIsLoadingPendingActions(true);
    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      // If no valid server ID, show empty data
      if (!currentServerid) {
        setPendingActions([]);
        setIsLoadingPendingActions(false);
        return;
      }
      const response = await fetch(
        `/api/moderation/pendingreviewmessages?serverid=${currentServerid}&user_id=${userId}&platform=${activePlatform}`
      );

      if (response.ok) {
        const result = await response.json();
        const actions = result.data || [];

        // Map the API data to the expected format
        const mappedActions: PendingAction[] = actions.map((action: any) => ({
          id: action._id,
          user: action.username || action.user_id,
          user_id: action.user_id, // Use direct username field
          message: action.message_text,
          message_id: action.message_id,
          rules:
            action.violations?.map(
              (v: any) =>
                `${v.rule
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l: string) => l.toUpperCase())} (${
                  v.confidence
                }%)`
            ) || [],
          severity: action.confidence_score,
          channelId: action.channel_id,
          created_at: action.created_at, // Include the creation timestamp
        }));

        setPendingActions(mappedActions);
        console.log("Pending actions loaded successfully:", mappedActions);
      } else {
        console.error("Failed to load pending actions");
        setPendingActions([]);
      }
    } catch (error) {
      console.error("Error loading pending actions:", error);
      setPendingActions([]);
    } finally {
      setIsLoadingPendingActions(false);
    }
  };

  const loadUserActions = async () => {
    setIsLoadingUserActions(true);
    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      // If no valid server ID, show empty data
      if (!currentServerid) {
        setUserActions([]);
        setIsLoadingUserActions(false);
        return;
      }

      const response = await fetch(
        `/api/moderation/user-action-logs?serverid=${currentServerid}&user_id=${userId}&platform=${activePlatform}`
      );

      if (response.ok) {
        const result = await response.json();
        const actions = result.data || [];

        // Map the API data to the expected format
        const mappedActions: UserAction[] = actions.map((action: any) => ({
          id: action._id,
          user: action.username || action.user_id, // Use username if available, fallback to user_id
          triggeringMessage: action.triggering_message,
          rules:
            action.violations?.map(
              (v: any) =>
                `${v.rule
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l: string) => l.toUpperCase())} (${
                  v.confidence
                }%)`
            ) || [],
          actionType: action.action_type,
          duration: action.duration || "N/A",
          moderator: action.moderator,
          date: new Date(action.action_taken_at).toLocaleString(),
        }));

        setUserActions(mappedActions);
        console.log("User actions loaded successfully:", mappedActions);
      } else {
        console.error("Failed to load user actions");
        setUserActions([]);
      }
    } catch (error) {
      console.error("Error loading user actions:", error);
      setUserActions([]);
    } finally {
      setIsLoadingUserActions(false);
    }
  };

  const handleSaveSettings = async () => {
    setIsSubmitting(true);

    try {
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      if (!currentServerid) {
        console.error("No valid server ID to save settings");
        setIsSubmitting(false);
        return;
      }

      // Save moderation rules (includes settings)
      const rulesResponse = await fetch("/api/moderation/rules", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          serverid: currentServerid,
          platform: activePlatform,
          selectedRules: selectedModerationParams,
          moderationEnabled: moderationEnabled,
          autoReplyEnabled: autoReplyEnabled,
          customConfidence: customConfidence,
          organization_id: orgId,
        }),
      });

      const rulesResult = await rulesResponse.json();

      if (rulesResponse.ok) {
        console.log("Rules and settings saved successfully:", rulesResult);
        setToastMessage("Settings saved successfully");
        setShowToast(true);

        // Update initial settings after successful save
        setInitialSettings({
          selectedModerationParams: [...selectedModerationParams],
          moderationEnabled,
          autoReplyEnabled,
          customConfidence,
        });

        // If this was the first save (no rules existed before), reload the rules data
        if (!moderationRulesData) {
          console.log("First time save detected, reloading moderation rules...");
          loadModerationRules();
        }
      } else {
        console.error("Failed to save rules and settings");
        setToastMessage("Failed to save settings");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      setToastMessage("Error saving settings");
      setShowToast(true);
    }

    setIsSubmitting(false);
  };

  // Build server list from connected platforms for the active platform
  const servers = connectedPlatforms
    .filter((p) => p.platform.toLowerCase() === activePlatform)
    .map((p, index) => {
      console.log(`Building server entry for ${p.platform}:`, {
        platform: p.platform,
        server_id: p.server_id,
        server_name: p.server_name,
        name: p.name,
      });
      return {
        id: p.server_id || `${p.platform}-${index}`,
        name: p.server_name || p.name || p.platform,
        serverid: p.server_id,
      };
    });

  // Determine if any moderation-capable platforms are connected
  const hasModerationPlatforms = connectedPlatforms.some((p) => {
    const value = (p.platform || "").toLowerCase();
    return value === "discord" || value === "telegram";
  });

  const getStatsForPlatform = (platform: ModerationPlatform) => {
    // Calculate actual pending count from loaded data
    const actualPendingCount = pendingActions.length;

    switch (platform) {
      case "discord":
        return {
          messages: 0,
          actions: 0,
          botActions: 0,
          pending: actualPendingCount,
        };
      case "telegram":
        return {
          messages: 0,
          actions: 0,
          botActions: 0,
          pending: actualPendingCount,
        };
      default:
        return {
          messages: 0,
          actions: 0,
          botActions: 0,
          pending: actualPendingCount,
        };
    }
  };

  useEffect(() => {
    const currentServerid = selectedServer
      ? servers.find((s) => s.id === selectedServer)?.serverid
      : servers[0]?.serverid;

    if (
      (activePlatform === "discord" || activePlatform === "telegram") &&
      currentServerid
    ) {
      fetch(
        `/api/moderation/moderationdashboard?serverid=${currentServerid}&platform=${activePlatform}`
      )
        .then((res) => res.json())
        .then((data) => {
          if (data.success) {
            setDashboardStats({
              messages: data.data.totalMessagesModerated,
              actions: data.data.totalUserActions,
              botActions: data.data.totalBotActions,
              pending: pendingActions.length,
            });
          }
        })
        .catch((err) => {
          console.error("Failed to fetch moderation stats:", err);
        });
    } else {
      // fallback static stats for other platforms
      setDashboardStats(getStatsForPlatform(activePlatform));
    }
  }, [activePlatform, selectedServer, pendingActions]);

  // Auto-hide toast after 3 seconds
  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  // Reset server selection when platform changes

  
  useEffect(() => {
    console.log("Platform changed, updating selectedServer:", {
      activePlatform,
      serversLength: servers.length,
      firstServerId: servers[0]?.id,
      currentSelectedServer: selectedServer,
    });
  
    // Update selected server when platform changes or connected platforms load
    if (servers.length > 0) {
      const newServerId = servers[0].id;
      console.log("Setting selectedServer to:", newServerId);
      
      // Only set if it's actually different to avoid unnecessary re-renders
      if (selectedServer !== newServerId) {
        setSelectedServer(newServerId);
      }
    } else {
      if (selectedServer !== "") {
        setSelectedServer("");
      }
    }
  }, [userId, activePlatform, servers.length, servers[0]?.id]);

  // Load settings when server changes
  useEffect(() => {
    console.log("selectedServer changed, loading data:", {
      selectedServer,
      activePlatform,
      userId,
    });

    if (selectedServer && userId) {
      setIsLoading(true);
      loadSettings();
      loadModerationRules();
      loadModeratedMessages();
      loadPendingActions();
      loadUserActions();
    }
  }, [selectedServer, activePlatform, userId]);


  useEffect(() => {
    console.log("Connected platforms effect:", {
      connectedPlatforms: connectedPlatforms.length,
      isLoadingPlatforms,
      activePlatform,
      userId,
    });
  
    // Only proceed if platforms are loaded and we have a user
    if (!isLoadingPlatforms && connectedPlatforms.length > 0 && userId) {
      const currentPlatformServers = connectedPlatforms
        .filter((p) => p.platform.toLowerCase() === activePlatform)
        .map((p, index) => ({
          id: p.server_id || `${p.platform}-${index}`,
          name: p.server_name || p.name || p.platform,
          serverid: p.server_id,
        }));
  
      if (currentPlatformServers.length > 0 && !selectedServer) {
        console.log("Setting initial server for platform:", activePlatform);
        setSelectedServer(currentPlatformServers[0].id);
      }
    }
  }, [isLoadingPlatforms, connectedPlatforms.length, activePlatform, userId, selectedServer]);



  // Initial load on component mount
useEffect(() => {
  console.log("selectedServer changed, loading data:", {
    selectedServer,
    activePlatform,
    userId,
    serversLength: servers.length,
  });

  // Only load data if we have all required dependencies
  if (selectedServer && userId && servers.length > 0) {
    console.log("All dependencies ready, loading data...");
    setIsLoading(true);
    
    // Load all data sequentially
    const loadAllData = async () => {
      try {
        await loadSettings();
        await loadModerationRules();
        await loadModeratedMessages();
        await loadPendingActions();
        await loadUserActions();
      } catch (error) {
        console.error("Error loading data:", error);
      } finally {
        setIsLoading(false);
      }
    };
    
    loadAllData();
  } else {
    console.log("Dependencies not ready:", { selectedServer, userId, serversLength: servers.length });
  }
}, [selectedServer, activePlatform, userId, servers.length]); 


  const handleAction = async (
    actionId: string,
    action: "resolve" | "mark-safe"
  ) => {
    if (action === "resolve") {
      const actionData = pendingActions.find((a) => a.id === actionId);
      setSelectedAction(actionData || null);
      setIsActionModalOpen(true);
    } else if (action === "mark-safe") {
      try {
        console.log(`Marking message ${actionId} as safe`);

        // Get the action data to access message details
        const actionData = pendingActions.find((a) => a.id === actionId);

        if (!actionData) {
          console.error("Action data not found for actionId:", actionId);
          setToastMessage("Error: Message data not found");
          setShowToast(true);
          return;
        }

        console.log("Action data:", actionData);

        let response;

        if (activePlatform === "telegram") {
          // For Telegram, use the new Telegram-specific route
          console.log("Using Telegram mark-safe route");

          // Get current server ID (which is the chat_id for Telegram)
          const currentServerid = selectedServer
            ? servers.find((s) => s.id === selectedServer)?.serverid
            : servers[0]?.serverid;

          if (!currentServerid) {
            console.error("No valid server ID found");
            setToastMessage("Error: No server selected");
            setShowToast(true);
            return;
          }

          response = await fetch(
            "/api/moderation/actions/moderation_telegram/mark-safe",
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                chatId: currentServerid, // For Telegram, serverId is actually the chat_id
                messageId: actionData.message_id, // Use the actual message_id from the action data
                reason: "Marked as safe by moderator",
                moderatorEmail: email,
              }),
            }
          );
        } else {
          // For Discord and other platforms, use the original route
          console.log("Using Discord mark-safe route");
          response = await fetch("/api/moderation/mark-safe", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              messageId: actionId, // For Discord, use the actionId which is the ObjectId
              reason: "Marked as safe by moderator",
              action_taken_by: email,
              platform: activePlatform,
            }),
          });
        }

        const result = await response.json();

        if (response.ok) {
          console.log("Message marked as safe successfully:", result);
          setToastMessage("Message marked as safe successfully");
          setShowToast(true);

          // Refresh both pending actions and moderated messages
          loadPendingActions();
          loadModeratedMessages();
        } else {
          console.error("Failed to mark message as safe:", result.error);
          setToastMessage(`Failed to mark message as safe: ${result.error}`);
          setShowToast(true);
        }
      } catch (error) {
        console.error("Error marking message as safe:", error);
        setToastMessage("Error marking message as safe");
        setShowToast(true);
      }
    }
  };








const handleModalAction = async (type: "delete" | "cancel") => {
  // Prevent multiple clicks during processing
  if (type === "delete" && isProcessingAction) {
    return;
  }

  if (type === "delete" && selectedAction) {
    setIsProcessingAction(true); // Start processing
    
    try {
      // Get the actual server ID from the selected server
      const currentServerid = selectedServer
        ? servers.find((s) => s.id === selectedServer)?.serverid
        : servers[0]?.serverid;

      if (!currentServerid) {
        console.error("No valid server ID found");
        setToastMessage("Error: No server selected");
        setShowToast(true);
        return;
      }
      
      console.log("selectedAction", selectedAction);
      console.log("channel", selectedAction.channelId);
      console.log("userid", selectedAction.user_id);
      console.log("messageid", selectedAction.message_id);
      console.log("suspensionduration", suspensionDuration.split("-")[0]);

      const parseDurationToMinutes = (durationStr: string): number => {
        const [amountStr, unit] = durationStr.split("-");
        const amount = parseInt(amountStr);

        const unitToMinutes: Record<string, number> = {
          minute: 1,
          minutes: 1,
          hour: 60,
          hours: 60,
          day: 1440, // 60 * 24
          days: 1440,
          week: 10080, // 60 * 24 * 7
          weeks: 10080,
          month: 43200, // 60 * 24 * 30
          months: 43200,
          year: 525600, // 60 * 24 * 365
        };

        return amount * (unitToMinutes[unit] || 0);
      };

      if (userAction) {
        // Log the user action FIRST (before deleting message from pending collection)
        const response = await fetch("/api/moderation/user-action-logs", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            messageId: selectedAction.id,
            actionType: userAction,
            duration: userAction === "suspend" ? suspensionDuration : null,
            reason: actionReason,
            moderatorId: email,
            action_taken_by: email,
            platform: activePlatform,
          }),
        });

        const result = await response.json();

        if (response.ok) {
          console.log("User action recorded successfully:", result);

          try {
            // Delete the message from platform FIRST
            console.log(`Deleting message from ${activePlatform}...`);
            console.log("Delete parameters:", {
              serverId: currentServerid,
              channelId: selectedAction.channelId,
              messageId: selectedAction.message_id,
              userId: selectedAction.user_id,
              platform: activePlatform,
            });

            await handleDeleteMessage(
              currentServerid,
              selectedAction.channelId,
              selectedAction.message_id
            );
            console.log(
              `Message deleted from ${activePlatform} successfully`
            );

            // Now perform the selected user action
            console.log(
              `Performing ${userAction} action on user ${selectedAction.user_id}...`
            );
            switch (userAction) {
              case "kick":
                await handleKickUser(
                  currentServerid,
                  actionReason || "Message violated community guidelines",
                  selectedAction.user_id,
                  selectedAction
                );
                break;
              case "ban":
                await handleBanUser(
                  currentServerid,
                  actionReason || "Message violated community guidelines",
                  selectedAction.user_id,
                  selectedAction
                );
                break;
              case "suspend":
                await handleSuspension(
                  currentServerid,
                  actionReason || "Message violated community guidelines",
                  selectedAction.user_id,
                  parseDurationToMinutes(suspensionDuration),
                  selectedAction
                );
                break;
            }
            console.log(`${userAction} action completed successfully`);

            setToastMessage(
              `Message deleted and user ${userAction} action completed`
            );
            setShowToast(true);

            // Refresh all relevant data
            loadPendingActions();
            loadUserActions();
            loadModeratedMessages();
          } catch (actionError) {
            console.error(
              `Error performing ${userAction} action:`,
              actionError
            );
            setToastMessage(
              `User action logged but ${userAction} operation failed`
            );
            setShowToast(true);

            // Still refresh data even if action failed
            loadPendingActions();
            loadUserActions();
            loadModeratedMessages();
          }
        } else {
          console.error("Failed to record user action:", result.error);
          setToastMessage("Failed to log user action");
          setShowToast(true);
        }
      } else {
        // Just delete message, no user action
        console.log("Message deleted, no user action taken");

        try {
          // Delete the message
          await handleDeleteMessage(
            currentServerid,
            selectedAction.channelId,
            selectedAction.message_id
          );

          setToastMessage("Message deleted successfully");
          setShowToast(true);

          // Refresh pending actions and moderated message logs
          loadPendingActions();
          loadModeratedMessages();
        } catch (deleteError) {
          console.error("Error deleting message:", deleteError);
          setToastMessage("Failed to delete message");
          setShowToast(true);
        }
      }
    } catch (error) {
      console.error("Error performing action:", error);
      setToastMessage("Error performing action");
      setShowToast(true);
    } finally {
      setIsProcessingAction(false); // Always reset processing state
    }
  }

  // Reset modal state
  setIsActionModalOpen(false);
  setSelectedAction(null);
  setActionReason("");
  setUserAction("");
  setSuspensionDuration("1-hour");
};

// Update the modal JSX to show loading state and disable button
{/* Modal Actions */}
<div className="flex justify-end gap-3 pt-4">
  <Button
    variant="outline"
    onClick={() => handleModalAction("cancel")}
    className="border-gray-600 text-gray-300 hover:bg-gray-800"
    disabled={isProcessingAction} // Disable during processing
  >
    Cancel
  </Button>
  <Button
    onClick={() => handleModalAction("delete")}
    className="bg-white text-black hover:bg-gray-200"
    disabled={isProcessingAction} // Disable during processing
  >
    {isProcessingAction ? (
      <div className="flex items-center gap-2">
        <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        Processing...
      </div>
    ) : (
      "Delete"
    )}
  </Button>
</div>






  const handleDeleteMessage = async (
    serverId: string,
    channelId: string,
    messageId: string
  ) => {
    const userEmail =
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses[0]?.emailAddress ||
      "";

    console.log("handleDeleteMessage called with:", {
      serverId,
      channelId,
      messageId,
      gid: userId,
      moderatorEmail: userEmail,
      platform: activePlatform,
    });

    let response;

    if (activePlatform === "telegram") {
      // For Telegram, use the new Telegram-specific route
      console.log("Using Telegram delete message route");
      response = await fetch(
        "/api/moderation/actions/moderation_telegram/delete-message",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chatId: serverId, // For Telegram, serverId is actually the chat_id
            messageId: messageId,
            moderatorEmail: userEmail,
          }),
        }
      );
    } else {
      // For Discord and other platforms, use the original route
      console.log("Using Discord delete message route");
      response = await fetch("/api/moderation/actions/delete-message", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gid: userId,
          serverId: serverId,
          channelId: channelId,
          messageId: messageId,
          moderatorEmail: userEmail,
        }),
      });
    }

    const result = await response.json();

    if (!response.ok) {
      console.error("Delete message API error:", result);
      throw new Error(
        `Failed to delete message: ${result.error || "Unknown error"}`
      );
    }

    console.log("Delete message API response:", result);
    return result;
  };
  const handleKickUser = async (
    serverId: string,
    reason: string,
    targetUserId: string,
    selectedActionData?: any
  ) => {
    console.log("handleKickUser called with:", {
      serverId,
      reason,
      targetUserId,
      gid: userId,
      platform: activePlatform,
    });

    const userEmail =
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses[0]?.emailAddress ||
      "";

    let response;

    if (activePlatform === "telegram") {
      // For Telegram, use the new Telegram-specific route
      console.log("Using Telegram kick user route");

      if (!selectedActionData) {
        throw new Error("Selected action data is required for Telegram kick");
      }

      response = await fetch(
        "/api/moderation/actions/moderation_telegram/kick-user",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chatId: serverId, // For Telegram, serverId is actually the chat_id
            messageId: selectedActionData.message_id,
            userId: targetUserId,
            reason: reason,
            moderatorEmail: userEmail,
          }),
        }
      );
    } else {
      // For Discord and other platforms, use the original route
      console.log("Using Discord kick user route");
      response = await fetch("/api/moderation/actions/kick-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gid: userId,
          serverId: serverId,
          reason: reason,
          userId: targetUserId,
        }),
      });
    }

    const result = await response.json();

    if (!response.ok) {
      console.error("Kick user API error:", result);
      throw new Error(
        `Failed to kick user: ${result.error || "Unknown error"}`
      );
    }

    console.log("Kick user API response:", result);
    return result;
  };
  const handleBanUser = async (
    serverId: string,
    reason: string,
    targetUserId: string,
    selectedActionData?: any
  ) => {
    console.log("handleBanUser called with:", {
      serverId,
      reason,
      targetUserId,
      gid: userId,
      platform: activePlatform,
    });

    const userEmail =
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses[0]?.emailAddress ||
      "";

    let response;

    if (activePlatform === "telegram") {
      // For Telegram, use the new Telegram-specific route
      console.log("Using Telegram ban user route");

      if (!selectedActionData) {
        throw new Error("Selected action data is required for Telegram ban");
      }

      response = await fetch(
        "/api/moderation/actions/moderation_telegram/ban-user",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chatId: serverId, // For Telegram, serverId is actually the chat_id
            messageId: selectedActionData.message_id,
            userId: targetUserId,
            reason: reason,
            moderatorEmail: userEmail,
          }),
        }
      );
    } else {
      // For Discord and other platforms, use the original route
      console.log("Using Discord ban user route");
      response = await fetch("/api/moderation/actions/ban-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gid: userId,
          serverId: serverId,
          reason: reason,
          userId: targetUserId,
        }),
      });
    }

    const result = await response.json();

    if (!response.ok) {
      console.error("Ban user API error:", result);
      throw new Error(`Failed to ban user: ${result.error || "Unknown error"}`);
    }

    console.log("Ban user API response:", result);
    return result;
  };
  const handleSuspension = async (
    serverId: string,
    reason: string,
    targetUserId: string,
    duration: number,
    selectedActionData?: any
  ) => {
    console.log("handleSuspension called with:", {
      serverId,
      reason,
      targetUserId,
      duration,
      gid: userId,
      platform: activePlatform,
    });

    const userEmail =
      user?.primaryEmailAddress?.emailAddress ||
      user?.emailAddresses[0]?.emailAddress ||
      "";

    // Convert duration minutes back to string format for Telegram
    const convertMinutesToDurationString = (minutes: number): string => {
      if (minutes >= 525600) {
        // 1 year
        const years = Math.floor(minutes / 525600);
        return `${years}-year${years > 1 ? "s" : ""}`;
      } else if (minutes >= 43200) {
        // 1 month
        const months = Math.floor(minutes / 43200);
        return `${months}-month${months > 1 ? "s" : ""}`;
      } else if (minutes >= 10080) {
        // 1 week
        const weeks = Math.floor(minutes / 10080);
        return `${weeks}-week${weeks > 1 ? "s" : ""}`;
      } else if (minutes >= 1440) {
        // 1 day
        const days = Math.floor(minutes / 1440);
        return `${days}-day${days > 1 ? "s" : ""}`;
      } else if (minutes >= 60) {
        // 1 hour
        const hours = Math.floor(minutes / 60);
        return `${hours}-hour${hours > 1 ? "s" : ""}`;
      } else {
        return `${minutes}-minute${minutes > 1 ? "s" : ""}`;
      }
    };

    let response;

    if (activePlatform === "telegram") {
      // For Telegram, use the new Telegram-specific route
      console.log("Using Telegram suspend user route");

      if (!selectedActionData) {
        throw new Error(
          "Selected action data is required for Telegram suspend"
        );
      }

      const durationString = convertMinutesToDurationString(duration);

      response = await fetch(
        "/api/moderation/actions/moderation_telegram/suspend-user",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            chatId: serverId, // For Telegram, serverId is actually the chat_id
            messageId: selectedActionData.message_id,
            userId: targetUserId,
            reason: reason,
            duration: durationString,
            moderatorEmail: userEmail,
          }),
        }
      );
    } else {
      // For Discord and other platforms, use the original route
      console.log("Using Discord suspend user route");
      response = await fetch("/api/moderation/actions/suspend-user", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          gid: userId,
          serverId: serverId,
          reason: reason,
          userId: targetUserId,
          duration: duration,
        }),
      });
    }

    const result = await response.json();

    if (!response.ok) {
      console.error("Suspend user API error:", result);
      throw new Error(
        `Failed to suspend user: ${result.error || "Unknown error"}`
      );
    }

    console.log("Suspend user API response:", result);
    return result;
  };

  const haveSettingsChanged = () => {
    // If no rules are found, allow saving to initialize default rules
    if (!moderationRulesData) {
      // Allow saving if any settings are configured or rules are selected
      return selectedModerationParams.length > 0 || moderationEnabled || autoReplyEnabled || customConfidence !== 75;
    }

    const paramsChanged =
      selectedModerationParams.sort().join(",") !==
      initialSettings.selectedModerationParams.sort().join(",");
    const confidenceChanged =
      customConfidence !== initialSettings.customConfidence;
    const moderationChanged =
      moderationEnabled !== initialSettings.moderationEnabled;
    const autoReplyChanged =
      autoReplyEnabled !== initialSettings.autoReplyEnabled;
    return paramsChanged || confidenceChanged || moderationChanged || autoReplyChanged;
  };




const handlePageRefresh = async () => {
  // Show loading state
  setIsLoading(true);
  
  try {
    // Refresh connected platforms
    setIsLoadingPlatforms(true);
    const platforms = await getSocialDynamic(true);
    setConnectedPlatforms(platforms);
    setIsLoadingPlatforms(false);

    // Reload all data for current platform/server
    if (selectedServer && userId) {
      await Promise.all([
        loadSettings(),
        loadModerationRules(),
        loadModeratedMessages(),
        loadPendingActions(),
        loadUserActions()
      ]);
    }

    // Show success message
    setToastMessage("Data refreshed successfully");
    setShowToast(true);
  } catch (error) {
    console.error("Error refreshing data:", error);
    setToastMessage("Error refreshing data");
    setShowToast(true);
  } finally {
    setIsLoading(false);
  }
};

  return (
    <div className="min-h-screen bg-background text-foreground pt-6 pb-[40px]">
      <div className="max-w-5xl mx-auto space-y-8">
        {/* Header */}
        <div className="pb-4 flex items-center justify-between">
          {/* <h1 className="text-3xl font-bold tracking-tight">Moderation Overview</h1> */}
          <p className="text-muted-foreground mt-2">
            Monitor and manage community content and user behavior org
          </p>
          {hasModerationPlatforms && (
            <Button
              variant="outline"
              onClick={handlePageRefresh}
              className="flex items-center gap-2"
              disabled={isLoading}
            >
              <RefreshCw className={`h-4 w-4 ${isLoading ? 'animate-spin' : ''}`} />
              {isLoading ? 'Refreshing...' : 'Refresh'}
            </Button>
          )}
        </div>
         {/* Refresh Button */}
  

        {/* Empty-state notice if no moderation-capable platforms are connected */}
        {!isLoadingPlatforms && !hasModerationPlatforms && (
          <Card className="border-border/50">
            <CardContent className="py-10 text-center space-y-2">
              <CardTitle className="text-lg">Moderation is available for Discord and Telegram only</CardTitle>
              <CardDescription>Please connect to access community moderation</CardDescription>
            </CardContent>
          </Card>
        )}

        {/* Platform Tabs */}
        {hasModerationPlatforms && (
        <Tabs
          value={activePlatform}
          onValueChange={(value) =>
            setActivePlatform(value as ModerationPlatform)
          }
        >
          <TabsList className="flex  mb-[32px] w-full min-h-[20px] bg-[#191A1A] backdrop-blur-sm border border-slate-700/50 rounded-xl p-1 shadow-lg gap-1">
            {connectedPlatforms
              .filter((platform) => 
                platform.platform.toLowerCase() === 'discord' || 
                platform.platform.toLowerCase() === 'telegram'
              )
              .map((platform) => {
                const value = platform.platform.toLowerCase();
                const label =
                  value.charAt(0).toUpperCase() + value.slice(1);
                return (
                  <TabsTrigger
                    key={platform.id}
                    value={value}
                    className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/10 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-slate-300 hover:text-white hover:bg-slate-700/20"
                  >
                    {label}
                  </TabsTrigger>
                );
              })}
          </TabsList>

          <TabsContent value={activePlatform} className="">
            

            {/* Stats Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pb-[40px] ">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between  ">
                  <CardTitle className="text-sm font-medium">
                    Total Messages Moderated
                  </CardTitle>
                  <Shield className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {dashboardStats.messages.toLocaleString()}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total User Actions
                  </CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {dashboardStats.actions}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Total Bot Actions
                  </CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {dashboardStats.botActions}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">
                    Pending Actions
                  </CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {dashboardStats.pending}
                  </div>
                </CardContent>
              </Card>
            </div>

            {isLoading ? (
              <div className="flex items-center justify-center py-8">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                  <span>Loading settings...</span>
                </div>
              </div>
            ) : (
              <>
                {isLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                      <span>Loading settings...</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {/* Moderation Parameters Component */}
                    <ModerationParameters
                      selectedModerationParams={selectedModerationParams}
                      toggleModerationParam={toggleModerationParam}
                      moderationRulesData={moderationRulesData}
                      activePlatform={activePlatform as 'discord' | 'telegram'}
                      isLoading={isLoadingRules}
                    />

                    {/* Confidence Threshold Settings */}
                    <div className="space-y-6 my-4">
                      {/* Custom Confidence Card */}
                      <Card>
                        <CardHeader>
                          <div className="flex items-center gap-2">
                            <AlertTriangle className="h-4 w-4 text-blue-500" />
                            <CardTitle className="text-lg">
                              Custom Confidence Threshold
                            </CardTitle>
                          </div>
                          <CardDescription>
                            Set the minimum confidence level for automatic
                            moderation actions
                          </CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="space-y-3">
                            <div className="flex items-center justify-between">
                              <Label
                                htmlFor="custom-confidence"
                                className="text-sm font-medium"
                              >
                                Confidence Level
                              </Label>
                              <span
                                className={`text-2xl font-bold ${
                                  customConfidence >= 85
                                    ? "text-red-500"
                                    : customConfidence >= 70
                                    ? "text-yellow-500"
                                    : "text-green-500"
                                }`}
                              >
                                {customConfidence}%
                              </span>
                            </div>

                            <Slider
                              id="custom-confidence"
                              min={50}
                              max={100}
                              step={5}
                              value={[customConfidence]}
                              onValueChange={(value) =>
                                setCustomConfidence(value[0])
                              }
                              className="w-full"
                            />

                            <div className="flex justify-between text-xs text-muted-foreground">
                              <span>50% (Lenient)</span>
                              <span>100% (Strict)</span>
                            </div>

                            <p className="text-xs text-muted-foreground">
                              {customConfidence >= 85
                                ? "High sensitivity - May catch more false positives"
                                : customConfidence >= 70
                                ? "Balanced sensitivity - Recommended setting"
                                : "Low sensitivity - May miss some violations"}
                            </p>
                          </div>
                        </CardContent>
                      </Card>
                    </div>

                    {/* Enable Automatic Auto Reply Toggle */}
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Power
                              className={`h-5 w-5 ${
                                autoReplyEnabled
                                  ? "text-green-500"
                                  : "text-gray-400"
                              }`}
                            />
                            <div>
                              <Label
                                htmlFor="auto-reply-toggle"
                                className="text-base font-medium cursor-pointer"
                              >
                                Enable Automatic Reply
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Turn on/off automatic reply to messages
                              </p>
                            </div>
                          </div>
                          <Switch
                            id="auto-reply-toggle"
                            checked={autoReplyEnabled}
                            onCheckedChange={setAutoReplyEnabled}
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Enable Automatic Moderation Toggle */}
                    <Card>
                      <CardContent className="pt-6">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                            <Power
                              className={`h-5 w-5 ${
                                moderationEnabled
                                  ? "text-green-500"
                                  : "text-gray-400"
                              }`}
                            />
                            <div>
                              <Label
                                htmlFor="moderation-toggle"
                                className="text-base font-medium cursor-pointer"
                              >
                                Enable Automatic Moderation
                              </Label>
                              <p className="text-sm text-muted-foreground">
                                Turn on/off automatic message moderation based
                                on confidence thresholds
                              </p>
                            </div>
                          </div>
                          <Switch
                            id="moderation-toggle"
                            checked={moderationEnabled}
                            onCheckedChange={setModerationEnabled}
                          />
                        </div>
                      </CardContent>
                    </Card>

                    {/* Save Settings Button */}
                    <div className="flex justify-end mt-4">
                      <Button
                        onClick={handleSaveSettings}
                        disabled={isSubmitting || !haveSettingsChanged()}
                        className={`min-w-[120px] ${
                          isSubmitting || !haveSettingsChanged()
                            ? "cursor-not-allowed"
                            : ""
                        }`}
                      >
                        {isSubmitting ? (
                          <div className="flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            Saving...
                          </div>
                        ) : (
                          "Save Settings"
                        )}
                      </Button>
                    </div>
                  </div>
                )}
              </>
            )}

            {/* Controls */}
            <div className="flex flex-col sm:flex-row gap-4 items-center py-4">
              <div className="relative flex-1 max-w-md ">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search by user or keyword..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>

              <Select value={ruleFilter} onValueChange={setRuleFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Rules" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Rules</SelectItem>
                  <SelectItem value="harassment">Harassment</SelectItem>
                  <SelectItem value="hate-speech">Hate Speech</SelectItem>
                  <SelectItem value="spam">Spam</SelectItem>
                </SelectContent>
              </Select>

              <Select value={severityFilter} onValueChange={setSeverityFilter}>
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder="All Severity" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Severity</SelectItem>
                  <SelectItem value="high">High (90%+)</SelectItem>
                  <SelectItem value="medium">Medium (70-89%)</SelectItem>
                  <SelectItem value="low">Low (0-69%)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Pending Actions Component */}
            <PendingActions
              pendingActions={pendingActions}
              onAction={handleAction}
            />

            {/* Moderated Messages Log Component */}
            <ModeratedMessagesLog
              moderatedMessages={moderatedMessages}
              isLoading={isLoadingMessages}
            />

            {/* User Actions Log Component */}
            <UserActionsLog
              userActions={userActions}
              isLoading={isLoadingUserActions}
            />
          </TabsContent>
        </Tabs>
        )}

        {/* Take Action Modal */}
        <Dialog open={isActionModalOpen} onOpenChange={setIsActionModalOpen}>
          <DialogContent className="max-w-2xl bg-[#191A1A] border-gray-700">
            <DialogHeader>
              <DialogTitle className="text-2xl font-bold text-white">
                Take Action
              </DialogTitle>
              <DialogDescription className="text-gray-400">
                Moderation Overview
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Message Content */}
              <div>
                <Label className="text-gray-300 text-sm">Message content</Label>
                <div className="mt-2 p-4 bg-[#777979]/50 rounded-lg">
                  <p className="text-gray-300">{selectedAction?.message}</p>
                </div>
              </div>

              {/* Rules Violated */}
              <div>
                <Label className="text-gray-300 text-sm">Rules violated:</Label>
                <div className="mt-2 flex gap-2">
                  {selectedAction?.rules.map((rule: string, index: number) => (
                    <Badge key={index} variant="destructive">
                      {rule}
                    </Badge>
                  ))}
                </div>
              </div>

              {/* Action Configuration */}
              <div className="space-y-4">
                <h3 className="text-xl font-semibold text-white">
                  Action configuration
                </h3>

                {/* Reason Input */}
                <div>
                  <Label className="text-gray-300 text-sm">
                    Enter reason for action (optional)
                  </Label>
                  <Textarea
                    value={actionReason}
                    onChange={(e) => setActionReason(e.target.value)}
                    className="mt-2 bg-[#202222] border-gray-600 text-white resize-none"
                    rows={3}
                    placeholder="Enter your reason here..."
                  />
                </div>

                {/* User Action */}
                <div>
                  <Label className="text-gray-300 text-sm">
                    User action (optional)
                  </Label>
                  <div className="mt-2 flex gap-2">
                    <Button
                      variant={userAction === "kick" ? "outline" : "outline"}
                      onClick={() =>
                        setUserAction(userAction === "kick" ? "" : "kick")
                      }
                      className={
                        userAction === "kick"
                          ? "bg-[#3241C6]/20 hover:bg-[#3241C6]/10 border border-[#3241C6]/40 text-white"
                          : ""
                      }
                    >
                      Kick
                    </Button>
                    <Button
                      variant={userAction === "ban" ? "outline" : "outline"}
                      onClick={() =>
                        setUserAction(userAction === "ban" ? "" : "ban")
                      }
                      className={
                        userAction === "ban"
                          ? "bg-[#3241C6]/20 hover:bg-[#3241C6]/10 border border-[#3241C6]/40 text-white"
                          : ""
                      }
                    >
                      Ban
                    </Button>
                    {activePlatform !== "telegram" && (
                      <Button
                        variant={userAction === "suspend" ? "outline" : "outline"}
                        onClick={() =>
                          setUserAction(userAction === "suspend" ? "" : "suspend")
                        }
                        className={
                          userAction === "suspend"
                            ? "bg-[#3241C6]/20 hover:bg-[#3241C6]/10 border border-[#3241C6]/40 text-white"
                            : ""
                        }
                      >
                        Suspend
                      </Button>
                    )}
                  </div>

                  {/* Suspension Duration Selection */}
                  {userAction === "suspend" && (
                    <div className="mt-3">
                      <Label className="text-gray-300 text-sm">
                        Suspension Duration
                      </Label>
                      <Select
                        value={suspensionDuration}
                        onValueChange={setSuspensionDuration}
                      >
                        <SelectTrigger className="w-full mt-2 bg-[#202222] border-gray-600 text-white">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-[#191A1A] border-gray-600">
                          <SelectItem
                            value="1-hour"
                            className="text-white hover:bg-gray-800"
                          >
                            1 Hour
                          </SelectItem>
                          <SelectItem
                            value="6-hours"
                            className="text-white hover:bg-gray-800"
                          >
                            6 Hours
                          </SelectItem>
                          <SelectItem
                            value="12-hours"
                            className="text-white hover:bg-gray-800"
                          >
                            12 Hours
                          </SelectItem>
                          <SelectItem
                            value="1-day"
                            className="text-white hover:bg-gray-800"
                          >
                            1 Day
                          </SelectItem>
                          <SelectItem
                            value="3-days"
                            className="text-white hover:bg-gray-800"
                          >
                            3 Days
                          </SelectItem>
                          <SelectItem
                            value="1-week"
                            className="text-white hover:bg-gray-800"
                          >
                            1 Week
                          </SelectItem>
                          <SelectItem
                            value="2-weeks"
                            className="text-white hover:bg-gray-800"
                          >
                            2 Weeks
                          </SelectItem>
                          <SelectItem
                            value="1-month"
                            className="text-white hover:bg-gray-800"
                          >
                            1 Month
                          </SelectItem>
                          <SelectItem
                            value="3-months"
                            className="text-white hover:bg-gray-800"
                          >
                            3 Months
                          </SelectItem>
                          <SelectItem
                            value="6-months"
                            className="text-white hover:bg-gray-800"
                          >
                            6 Months
                          </SelectItem>
                          <SelectItem
                            value="1-year"
                            className="text-white hover:bg-gray-800"
                          >
                            1 Year
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Action Note */}
                  {userAction && (
                    <div className="mt-3 p-3 bg-gray-800 rounded-md border-l-4 border-blue-500">
                      <p className="text-sm text-gray-300">
                        {userAction === "kick" &&
                          "✓ Kick user and delete message"}
                        {userAction === "ban" &&
                          "✓ Ban user permanently and delete message"}
                        {userAction === "suspend" &&
                          `✓ Suspend user for ${suspensionDuration.replace(
                            "-",
                            " "
                          )} and delete message`}
                      </p>
                    </div>
                  )}
                </div>
              </div>

              {/* Modal Actions */}
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  variant="outline"
                  onClick={() => handleModalAction("cancel")}
                  className="border-gray-600 text-gray-300 hover:bg-gray-800"
                >
                  Cancel
                </Button>
                <Button
                  onClick={() => handleModalAction("delete")}
                  className="bg-white text-black hover:bg-gray-200"
                >
                  Delete
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Toast Notification */}
        {showToast && (
          <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
            <div className="text-green-600 bg-black font-satoshi px-6 py-3 rounded-lg shadow-lg flex items-center gap-2">
              <CheckCircle className="h-5 w-5" />
              <span className="font-medium">{toastMessage}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ModerationDashboard;
