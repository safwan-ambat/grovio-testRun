"use client";

import type React from "react";
import { useAuth } from "@clerk/nextjs";
import { ScrollArea } from "@/components/ui/scroll-area";

import { useState, useRef, useEffect, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import {
  elementScroll,
  useVirtualizer,
  VirtualizerOptions,
} from "@tanstack/react-virtual";

import {
  Plus,
  Paperclip,
  X,
  Copy,
  ThumbsUp,
  ThumbsDown,
  RotateCcw,
  AlertTriangle,
  Square,
  History,
  SparkleIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";

import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

import { Avatar } from "@/components/ui/avatar";
import { ModeToggle, Mode as ToggleMode } from "@/components/toggleButton";
import ZeroDepMarkdownRenderer from "@/components/vio-chat-components/markdown";
import ChatHistorySidebar, {
  ChatHistory,
} from "@/components/vio-chat-components/chatHistory";
import AgentButtons from "@/components/vio-chat-components/agentButton";
import { useChat } from "@/hooks/useChat";
import { useScrollToBottom } from "@/hooks/useScrollBottom";
import { useSessionManager } from "@/hooks/useSessionManager";
import {
  Message,
  UploadedFile,
  Mode,
  Model,
} from "@/app/(auth)/vio-mode/apiService";
import {
  extractActionDataFromUrl,
  cleanupActionParams,
  validateActionData,
} from "@/lib/actionUtils";
import {
  formatActionMessage,
  getRecommendedMode,
  generateActionSummary,
  canProcessAction,
} from "@/lib/actionFormatters";
import { ActionContext } from "@/types/actions";
import { mockChatHistory } from "./mockChathistory";
import { useGrovioContext } from "@/context/CreateContext";
import { cn } from "@/lib/utils";
import { getSocial } from "@/action/getSocial";
import { useToast } from "@/hooks/use-toast";
import ImagePreview from "@/components/ui/image-preview";
// Import the new component and its parts
import {
  ChainOfThought,
  ChainOfThoughtContent,
  ChainOfThoughtHeader,
  ChainOfThoughtStep,
} from "@/components/ai-elements/chain-of-thoughts";
import { useCredit } from "@/app/CreditManager";

function linear(t: number) {
  return t;
}

const models = {
  "grovio-core": "Grovio AI",
  "gpt-4o": "Grovio AI",
  "gpt-4o-mini": "GPT-4o Mini",
  "claude-3-haiku": "Claude 3 Haiku",
};

const MAX_TOTAL_IMAGE_MB = 20; // total size cap for attachments
const MAX_TOTAL_IMAGE_BYTES = MAX_TOTAL_IMAGE_MB * 1024 * 1024;
const MAX_IMAGE_COUNT = 10; // maximum number of images allowed

export default function VioMode() {
  const { orgId, isLoaded: authLoaded } = useAuth();

  if (!authLoaded || !orgId) {
    return (
      <div className="flex items-center justify-center w-full h-full p-10 text-muted-foreground">
        Loading chat...
      </div>
    );
  }

  return <VioModeContent />;
}

function VioModeContent() {
  const searchParams = useSearchParams();
  const { selectedSocial } = useGrovioContext();

  // All state declarations first
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [mode, setMode] = useState<Mode>("chat");
  const [selectedModel, setSelectedModel] = useState<Model>("gpt-4o");
  const [uploadedFiles, setUploadedFiles] = useState<UploadedFile[]>([]);
  const [useTestValues, setUseTestValues] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);
  const [copiedMessageId, setCopiedMessageId] = useState<string | null>(null);
  const [regeneratingMessageId, setRegeneratingMessageId] = useState<
    string | null
  >(null);
  const [currentChatId, setCurrentChatId] = useState<string | null>(null);
  const [twitterId, setTwitterId] = useState<string | undefined>(undefined);
  const [isDragActive, setIsDragActive] = useState(false);
  const { toast } = useToast();
  const { creditDetail } = useCredit();
  const credit = creditDetail?.credit ?? null;

  const scrollingRef = useRef<number | null>(null); // Use a more specific type

  // Session management
  const {
    sessions,
    currentSessionId,
    isLoading: sessionLoading,
    createNewSession,
    loadUserSessions,
    loadChatHistory,
    deleteSession,
    setCurrentSession,
  } = useSessionManager();

  // Session creation lock to prevent duplicates
  const [isCreatingSession, setIsCreatingSession] = useState(false);

  const ensureValidSession = useCallback(
    async (
      requiredMode: Mode,
      options: { forceNew?: boolean } = {}
    ): Promise<string | null> => {
      // Prevent multiple simultaneous session creations
      if (isCreatingSession) {
        console.log("⏳ Session creation already in progress, waiting...");
        return currentSessionId;
      }

      const { forceNew = false } = options;

      // Check if current session is valid for the required mode
      const currentSession = currentSessionId
        ? sessions.find((session) => session.session_id === currentSessionId)
        : null;

      const isValidSession = currentSession
        ? currentSession.mode === requiredMode
        : currentSessionId
        ? (requiredMode === "agent" && currentSessionId.startsWith("agent_")) ||
          (requiredMode === "chat" && currentSessionId.startsWith("session_"))
        : false;

      if (!forceNew && isValidSession) {
        console.log("✅ Using existing valid session:", currentSessionId);
        return currentSessionId;
      }

      // Need to create a new session
      try {
        setIsCreatingSession(true);
        console.log(`🆕 Creating new ${requiredMode} session...`);

        const newSessionId = await createNewSession(requiredMode);

        if (!newSessionId) {
          console.error(`❌ Failed to create ${requiredMode} session`);
          return null;
        }

        setCurrentSession(newSessionId);
        setCurrentChatId(newSessionId);
        console.log(`✅ Session created successfully:`, newSessionId);
        return newSessionId;
      } catch (error) {
        console.error(`❌ Error creating ${requiredMode} session:`, error);
        return null;
      } finally {
        setIsCreatingSession(false);
      }
    },
    [
      currentSessionId,
      sessions,
      createNewSession,
      setCurrentSession,
      isCreatingSession,
      setCurrentChatId,
    ]
  );

  // Always start a fresh session on initial page load
  useEffect(() => {
    let isCancelled = false;

    const initFreshSession = async () => {
      // Guard the auto-initializer so it doesn't switch to an older session
      hasInitializedSessionsRef.current = true;

      try {
        const newSessionId = await ensureValidSession(mode, { forceNew: true });
        if (!isCancelled && newSessionId) {
          setCurrentSession(newSessionId);
          setCurrentChatId(newSessionId);
          console.log(
            `🆕 Fresh ${mode} session created on mount:`,
            newSessionId
          );
        } else if (!newSessionId) {
          // Allow the auto-initializer to run if creation failed
          hasInitializedSessionsRef.current = false;
        }
      } catch (e) {
        console.error("Failed to create fresh session on mount", e);
        hasInitializedSessionsRef.current = false;
      }
    };

    initFreshSession();
    return () => {
      isCancelled = true;
    };
  }, []);

  // History sidebar state
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [chatHistory, setChatHistory] =
    useState<ChatHistory[]>(mockChatHistory);

  // Custom scroll function for useVirtualizer
  const scrollToFn: VirtualizerOptions<HTMLDivElement, Element>["scrollToFn"] =
    useCallback(
      (offset, canSmooth, instance) => {
        if (!canSmooth) {
          elementScroll(offset, canSmooth, instance);
          return;
        }

        const container = messagesContainerRef.current;
        if (!container) return;

        const start = container.scrollTop;
        const distance = offset - start;

        // Don't animate if we're already at the target offset.
        if (Math.abs(distance) < 1) {
          return;
        }

        // Make duration dynamic based on the scroll distance
        // A minimum duration prevents very short, jittery animations.
        // The max duration prevents animations from being too slow.
        // Adjust the multiplier (e.g., 0.2) to control the speed.
        const duration = Math.min(Math.max(200, Math.abs(distance) * 0.2), 700);
        const startTime = (scrollingRef.current = Date.now());

        const run = () => {
          // Check if a new animation has started, and stop this one if so.
          if (scrollingRef.current !== startTime) {
            return;
          }

          const now = Date.now();
          const elapsed = now - startTime;
          const progress = Math.min(elapsed / duration, 1);

          // Apply linear easing for constant speed.
          const easedProgress = linear(progress); // This is the key change!

          const interpolated = start + distance * easedProgress;
          elementScroll(interpolated, canSmooth, instance);

          if (elapsed < duration) {
            requestAnimationFrame(run);
          }
        };

        requestAnimationFrame(run);
      },
      [elementScroll]
    );

  // Load user sessions on component mount and periodically
  useEffect(() => {
    const loadSessions = async () => {
      try {
        console.log("🔄 Loading user sessions on mount...");
        // Load all sessions (both chat and agent) so users can switch between them
        await loadUserSessions();
      } catch (error) {
        console.error("Error loading user sessions:", error);
      }
    };

    loadSessions();

    // Set up periodic refresh of sessions every 30 seconds
    const interval = setInterval(async () => {
      try {
        console.log("🔄 Periodic session refresh...");
        await loadUserSessions();
      } catch (error) {
        console.error("Error in periodic session refresh:", error);
      }
    }, 30000);

    return () => clearInterval(interval);
  }, []); // Remove mode dependency - we want all sessions regardless of current mode

  // Fetch Twitter ID from social data
  useEffect(() => {
    const fetchTwitterId = async () => {
      try {
        const socialData = await getSocial();
        console.log("🔍 Full social data:", socialData);

        if (socialData?.social_id && Array.isArray(socialData.social_id)) {
          console.log("🔍 All social connections:", socialData.social_id);

          const twitterConnections = socialData.social_id.filter(
            (connection: any) => {
              const platform = connection.platform?.toLowerCase();
              return (
                platform === "twitter" ||
                platform === "x" ||
                platform?.includes("twitter")
              );
            }
          );
          console.log("🔍 Twitter connections found:", twitterConnections);

          const twitterConnection = socialData.social_id.find(
            (connection: any) => {
              const platform = connection.platform?.toLowerCase();
              return (
                (platform === "twitter" ||
                  platform === "x" ||
                  platform?.includes("twitter")) &&
                connection.active
              );
            }
          );
          console.log("🔍 Active Twitter connection:", twitterConnection);

          if (twitterConnection?.server_id) {
            setTwitterId(twitterConnection.server_id);
            console.log("🐦 Found Twitter ID:", twitterConnection.server_id);
          } else {
            console.log("🔍 No active Twitter connection with server_id found");
          }
        } else {
          console.log("🔍 No social_id array found in social data");
        }
      } catch (error) {
        console.error("Error fetching Twitter ID:", error);
      }
    };

    fetchTwitterId();
  }, []);

  // Action handling state
  const [actionContext, setActionContext] = useState<ActionContext | null>(
    null
  );
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasInitializedSessionsRef = useRef(false);
  const previousModeRef = useRef<Mode>(mode);
  const pendingUploadsRef = useRef<UploadedFile[]>([]);

  const releaseObjectUrl = useCallback((file: UploadedFile) => {
    if (file.url && file.file && file.url.startsWith("blob:")) {
      try {
        URL.revokeObjectURL(file.url);
      } catch (error) {
        console.warn("Failed to revoke object URL", error);
      }
    }
  }, []);

  const clearUploadedFiles = useCallback(
    (options?: { revoke?: boolean }) => {
      const shouldRevoke = options?.revoke ?? true;
      setUploadedFiles((prev) => {
        if (shouldRevoke) {
          prev.forEach(releaseObjectUrl);
        }
        return [];
      });
      if (shouldRevoke) {
        pendingUploadsRef.current = [];
      }
    },
    [releaseObjectUrl]
  );

  const clearPendingUploads = useCallback(
    (revoke: boolean = true) => {
      if (revoke) {
        pendingUploadsRef.current.forEach(releaseObjectUrl);
      }
      pendingUploadsRef.current = [];
    },
    [releaseObjectUrl]
  );

  // Determine if we should show the centered layout
  const isNewConversation =
    messages.length === 0 && showSuggestions && !isProcessingAction;

  // Clear any staged uploads when not in agent mode
  useEffect(() => {
    if (mode !== "agent" && uploadedFiles.length > 0) {
      clearUploadedFiles();
    }
  }, [mode, uploadedFiles.length, clearUploadedFiles]);

  useEffect(
    () => () => {
      clearPendingUploads();
    },
    [clearPendingUploads]
  );

  // Use the custom chat hook with server_id from context
  const { isLoading, sendMessage, stopGeneration } = useChat({
    mode,
    selectedModel,
    uploadedFiles,
    useTestValues,
    server_id: selectedSocial || "1359509010193318040",
    session_id: currentSessionId || undefined,
    twitter_id: twitterId,
    onMessagesUpdate: setMessages,
    onClearFiles: () => clearPendingUploads(),
    onHideSuggestions: () => setShowSuggestions(false),
  });

  // refs for scroll and virtualizer
  const messagesContainerRef = useRef<HTMLDivElement>(null);

  // Tanstack Virtualizer for the message list
  const rowVirtualizer = useVirtualizer({
    count: messages.length,
    getScrollElement: () => messagesContainerRef.current,
    estimateSize: useCallback(() => 600, []), // Use a small, reasonable estimate
    overscan: 5,
    scrollToFn,
  });

  // Use scroll hook, passing the virtualizer
  const { isUserAtBottom, handleScroll, scrollToBottom, messagesEndRef } =
    useScrollToBottom(
      messages,
      isLoading,
      rowVirtualizer,
      messagesContainerRef
    );

  // Detect and process action parameters from URL
  useEffect(() => {
    const processUrlAction = async () => {
      try {
        const extractedActionContext = extractActionDataFromUrl(searchParams);

        if (
          extractedActionContext &&
          validateActionData(extractedActionContext)
        ) {
          setIsProcessingAction(true);
          setActionContext(extractedActionContext);

          // Validate if action can be processed
          if (canProcessAction(extractedActionContext)) {
            // Set recommended mode based on action type
            const recommendedMode = getRecommendedMode(
              extractedActionContext.action.type
            );

            setMode(recommendedMode);

            // Format the action message
            const actionMessage = formatActionMessage(extractedActionContext);

            // Hide welcome suggestions
            setShowSuggestions(false);

            // Wait a bit to ensure mode is set before sending message
            await new Promise((resolve) => setTimeout(resolve, 100));

            // Ensure a proper session exists for the recommended mode
            const actionSessionId = await ensureValidSession(recommendedMode);
            if (!actionSessionId) {
              console.error("Failed to ensure valid session for action flow");
              return;
            }

            // Auto-send the action message with explicit mode override
            await sendMessage(
              actionMessage,
              [],
              recommendedMode,
              actionSessionId
            );

            // Clean up URL parameters
            const currentUrl = new URL(window.location.href);
            const cleanUrl = cleanupActionParams(currentUrl);
            window.history.replaceState(
              {},
              "",
              cleanUrl.pathname + cleanUrl.search
            );
          } else {
            setActionError(
              "Invalid action data. Please try again from the dashboard."
            );
          }
        } else {
          // Check for fallback prompt parameter
          const customPrompt = searchParams.get("prompt");
          if (customPrompt) {
            // Hide welcome suggestions
            setShowSuggestions(false);

            // Ensure a proper session exists for the current mode
            const promptSessionId = await ensureValidSession(mode);
            if (!promptSessionId) {
              console.error("Failed to ensure valid session for prompt flow");
              return;
            }

            // Auto-send the custom prompt
            await sendMessage(customPrompt, [], undefined, promptSessionId);

            // Clean up URL parameters
            const currentUrl = new URL(window.location.href);
            currentUrl.searchParams.delete("prompt");
            window.history.replaceState(
              {},
              "",
              currentUrl.pathname + currentUrl.search
            );
          }
        }
      } catch (error) {
        console.error("Error processing action from URL:", error);
        setActionError("Failed to process action. Please try again.");
      } finally {
        setIsProcessingAction(false);
      }
    };

    // Only process URL actions on initial load
    if (searchParams && !actionContext && !isProcessingAction) {
      processUrlAction();
    }
  }, [
    searchParams,
    sendMessage,
    actionContext,
    isProcessingAction,
    ensureValidSession,
    mode,
  ]);

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(
        textareaRef.current.scrollHeight,
        200
      )}px`;
    }
  }, [input]);

  // Save current chat to history when starting a new chat
  const saveCurrentChatToHistory = useCallback(() => {
    if (messages.length === 0) {
      return;
    }

    const newChatHistory: ChatHistory = {
      id: currentChatId || Date.now().toString(),
      title: generateChatTitle(messages),
      lastMessage: messages[messages.length - 1]?.content || "",
      timestamp: new Date(),
      messages: [...messages],
      mode,
      model: selectedModel,
    };

    setChatHistory((prev) => {
      const existingIndex = prev.findIndex(
        (chat) => chat.id === newChatHistory.id
      );
      if (existingIndex >= 0) {
        const updated = [...prev];
        updated[existingIndex] = newChatHistory;
        return updated;
      }
      return [newChatHistory, ...prev];
    });
  }, [messages, currentChatId, mode, selectedModel, setChatHistory]);

  // Generate a title for the chat based on first user message
  const generateChatTitle = (chatMessages: Message[]): string => {
    const firstUserMessage = chatMessages.find((msg) => msg.sender === "user");
    if (firstUserMessage) {
      const title = firstUserMessage.content.substring(0, 50);
      return title.length < firstUserMessage.content.length
        ? title + "..."
        : title;
    }
    return "New Chat";
  };

  // Load a chat from history
  const handleLoadChatFromHistory = (chatId: string) => {
    const chat = chatHistory.find((c) => c.id === chatId);
    if (chat) {
      setMessages(chat.messages);
      setMode(chat.mode);
      setSelectedModel(chat.model);
      setCurrentChatId(chatId);
      setShowSuggestions(false);
      setIsHistoryOpen(false);
    }
  };

  // Delete a chat from history
  const handleDeleteChatFromHistory = (chatId: string) => {
    setChatHistory((prev) => prev.filter((chat) => chat.id !== chatId));

    // If current chat is deleted, start new chat
    if (currentChatId === chatId) {
      startNewChat();
    }
  };

  // Clear all chat history
  const handleClearAllHistory = () => {
    setChatHistory([]);
    setIsHistoryOpen(false);
  };

  const handleSubmit = async () => {
    if (!input.trim() || isLoading) return;

    // Ensure we have a valid session for the current mode
    const sessionId = await ensureValidSession(mode);
    if (!sessionId) {
      console.error("Failed to ensure valid session for message submission");
      toast({
        title: "Session unavailable",
        description: "Please try sending your message again.",
        variant: "destructive",
      });
      return;
    }

    const userInput = input;
    setInput("");

    // Scroll to bottom immediately when user sends message
    setTimeout(() => scrollToBottom(true), 100);

    const pendingUploads = uploadedFiles.length > 0 ? [...uploadedFiles] : [];
    if (pendingUploads.length > 0) {
      pendingUploadsRef.current = pendingUploads;
    }

    try {
      const sendPromise = sendMessage(
        userInput,
        messages,
        undefined,
        sessionId
      );

      if (pendingUploads.length > 0) {
        setUploadedFiles([]);
      }

      await sendPromise;

      // After sending first message, refresh sessions list to show the new session with content
      setTimeout(async () => {
        await loadUserSessions();
      }, 2000); // Wait 2 seconds for the message to be saved to database
    } catch (error) {
      if (pendingUploads.length > 0) {
        setUploadedFiles(pendingUploads);
        pendingUploadsRef.current = [];
      }
      console.error("Failed to send message:", error);
    }
  };

  const handleStop = () => {
    stopGeneration();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const processIncomingFiles = useCallback(
    async (incomingFiles: File[]) => {
      if (incomingFiles.length === 0) {
        return;
      }

      const imageFiles = incomingFiles.filter((file) =>
        file.type.startsWith("image/")
      );
      const invalidFiles = incomingFiles.length - imageFiles.length;

      if (invalidFiles > 0) {
        toast({
          title: "Unsupported file type",
          description: "Only image files can be attached.",
          variant: "destructive",
        });
      }

      if (imageFiles.length === 0) {
        return;
      }

      const currentTotalBytes = uploadedFiles.reduce(
        (acc, f) => acc + (f.size || 0),
        0
      );

      const existingKeys = new Set(
        uploadedFiles.map((file) => `${file.name}-${file.size}`)
      );

      const newUploads: UploadedFile[] = [];
      let overflowCount = 0; // size overflows
      let countOverflow = false; // count overflows
      let duplicateCount = 0;

      for (const file of imageFiles) {
        const key = `${file.name}-${file.size}`;

        if (existingKeys.has(key)) {
          duplicateCount += 1;
          continue;
        }

        // Enforce max image count
        const prospectiveCount = uploadedFiles.length + newUploads.length + 1;
        if (prospectiveCount > MAX_IMAGE_COUNT) {
          countOverflow = true;
          continue;
        }

        // Enforce total size cap
        const prospectiveTotal =
          currentTotalBytes +
          newUploads.reduce((a, f) => a + f.size, 0) +
          file.size;
        if (prospectiveTotal > MAX_TOTAL_IMAGE_BYTES) {
          overflowCount += 1;
          continue;
        }

        newUploads.push({
          id: `${Date.now()}_${Math.random().toString(36).slice(2)}`,
          name: file.name,
          type: file.type,
          size: file.size,
          url: URL.createObjectURL(file),
          file,
        });
        existingKeys.add(key);
      }

      if (newUploads.length > 0) {
        setUploadedFiles((prev) => [...prev, ...newUploads]);
      }

      if (overflowCount > 0 || countOverflow) {
        toast({
          title: "Upload limit exceeded",
          description: `You can attach up to ${MAX_IMAGE_COUNT} images or ${MAX_TOTAL_IMAGE_MB} MB in total.`,
          variant: "destructive",
        });
      }

      if (duplicateCount > 0) {
        toast({
          title: "Duplicate skipped",
          description: "Duplicate images were ignored.",
        });
      }
    },
    [uploadedFiles, toast]
  );

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const incomingFiles = Array.from(e.target.files || []);
    await processIncomingFiles(incomingFiles);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
    const files = Array.from(e.dataTransfer.files || []);
    if (files.length === 0) return;
    if (mode !== "agent") setMode("agent");
    await processIncomingFiles(files);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isDragActive) setIsDragActive(true);
  };

  const handleDragLeave = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);
  };

  const removeFile = (fileId: string) => {
    setUploadedFiles((prev) => {
      const toRemove = prev.find((f) => f.id === fileId);
      if (toRemove) {
        releaseObjectUrl(toRemove);
      }
      return prev.filter((f) => f.id !== fileId);
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return (
      Number.parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i]
    );
  };

  const handleSuggestionClick = (suggestion: string) => {
    setInput(suggestion);
    textareaRef.current?.focus();
  };

  const startNewChat = async () => {
    try {
      // Save current chat before starting new one
      saveCurrentChatToHistory();

      // Create new session using the centralized function
      const newSessionId = await ensureValidSession(mode, { forceNew: true });

      if (newSessionId) {
        // Reset chat state
        setMessages([]);
        setInput("");
        clearUploadedFiles();
        setShowSuggestions(true);

        // Refresh the sessions list to show the new session
        await loadUserSessions();

        console.log(`✨ New ${mode} session ready:`, newSessionId);
      } else {
        console.error(`Failed to create new ${mode} session`);
        toast({
          title: "Session unavailable",
          description: "We couldn't create a new session. Please try again.",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error(`Error creating new ${mode} session:`, error);
      toast({
        title: "Session unavailable",
        description: "Something went wrong while creating a session.",
        variant: "destructive",
      });
    }
  };

  // Switch to an existing session and load its history
  const switchToSession = useCallback(
    async (sessionId: string) => {
      try {
        saveCurrentChatToHistory();

        const targetSession = sessions.find((s) => s.session_id === sessionId);

        setCurrentSession(sessionId);
        setCurrentChatId(sessionId);

        if (
          targetSession &&
          targetSession.mode &&
          targetSession.mode !== mode
        ) {
          console.log(
            `🔄 Switching mode from ${mode} to ${targetSession.mode} for session ${sessionId}`
          );
          setMode(targetSession.mode as Mode);
        }

        const history = await loadChatHistory(sessionId);

        if (history && history.length > 0) {
          const convertedMessages: Message[] = history.map((msg) => {
            const metadataImagesRaw = msg.metadata?.images;
            const metadataImageNames = Array.isArray(msg.metadata?.image_names)
              ? msg.metadata.image_names
              : [];

            let metadataImages: string[] = [];

            if (Array.isArray(metadataImagesRaw)) {
              metadataImages = metadataImagesRaw
                .map((item: unknown) => {
                  if (typeof item === "string") return item;
                  if (
                    item &&
                    typeof item === "object" &&
                    "url" in item &&
                    typeof (item as { url?: unknown }).url === "string"
                  ) {
                    return (item as { url: string }).url;
                  }
                  return undefined;
                })
                .filter((url): url is string => typeof url === "string");
            } else if (typeof metadataImagesRaw === "string") {
              metadataImages = [metadataImagesRaw];
            }

            const singleImage =
              typeof msg.metadata?.image === "string"
                ? msg.metadata.image
                : undefined;
            if (singleImage) {
              metadataImages = [singleImage, ...metadataImages];
            }

            metadataImages = metadataImages.filter(Boolean);
            if (metadataImages.length > 1) {
              metadataImages = metadataImages.filter(
                (url, index, arr) => arr.indexOf(url) === index
              );
            }

            const attachments = metadataImages.length
              ? metadataImages.map((url, index) => ({
                  id: `${msg.message_id}-image-${index}`,
                  name:
                    (metadataImageNames[index] as string | undefined) ||
                    `image-${index + 1}`,
                  type: "image/*",
                  size: 0,
                  url,
                }))
              : undefined;

            return {
              id: msg.message_id,
              content: msg.content,
              sender: msg.message_type === "user_query" ? "user" : "ai",
              timestamp: new Date(msg.timestamp),
              ...(msg.metadata ? { metadata: msg.metadata } : {}),
              ...(metadataImages.length > 0
                ? { imageUrls: metadataImages }
                : {}),
              ...(attachments ? { attachments } : {}),
            };
          });

          console.log(
            "📋 Chat history order:",
            history.map((msg) => ({
              type: msg.message_type,
              timestamp: msg.timestamp,
              id: msg.message_id,
              content_preview: msg.content.substring(0, 50),
            }))
          );

          const sortedMessages = convertedMessages.sort((a, b) => {
            const timeA = a.timestamp.getTime();
            const timeB = b.timestamp.getTime();
            if (timeA !== timeB) {
              return timeA - timeB;
            }

            if (a.sender === "user" && b.sender === "ai") return -1;
            if (a.sender === "ai" && b.sender === "user") return 1;

            return a.id.localeCompare(b.id);
          });

          setMessages(sortedMessages);
          setShowSuggestions(false);
          console.log(
            `📂 Loaded ${
              history.length
            } messages for session ${sessionId} (mode: ${
              targetSession?.mode || "unknown"
            })`
          );
          setTimeout(() => {
            if (rowVirtualizer) {
              rowVirtualizer.scrollToIndex(0, { align: "start" });
            }
          }, 50);
        } else {
          setMessages([]);
          setShowSuggestions(true);
        }

        setInput("");
        clearUploadedFiles();
        setIsHistoryOpen(false);
      } catch (error) {
        console.error("Error switching to session:", error);
        setCurrentSession(sessionId);
        setCurrentChatId(sessionId);
        setMessages([]);
        setInput("");
        clearUploadedFiles();
        setShowSuggestions(true);
        setIsHistoryOpen(false);
      }
    },
    [
      saveCurrentChatToHistory,
      sessions,
      setCurrentSession,
      setCurrentChatId,
      mode,
      setMode,
      loadChatHistory,
      setMessages,
      setShowSuggestions,
      rowVirtualizer,
      setInput,
      clearUploadedFiles,
      setIsHistoryOpen,
    ]
  );

  useEffect(() => {
    if (sessionLoading) {
      return;
    }

    const sessionsForMode = [...sessions]
      .filter((session) => session.mode === mode)
      .sort(
        (a, b) =>
          new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
      );

    const currentMatches =
      currentSessionId &&
      sessions.some(
        (session) =>
          session.session_id === currentSessionId && session.mode === mode
      );

    if (!hasInitializedSessionsRef.current) {
      if (currentMatches) {
        hasInitializedSessionsRef.current = true;
        return;
      }

      if (sessionsForMode.length > 0) {
        hasInitializedSessionsRef.current = true;
        switchToSession(sessionsForMode[0].session_id);
      }

      return;
    }
  }, [sessionLoading, sessions, mode, currentSessionId, switchToSession]);

  useEffect(() => {
    if (previousModeRef.current === mode) {
      return;
    }

    previousModeRef.current = mode;

    if (sessionLoading) {
      return;
    }

    const currentMatches =
      currentSessionId &&
      sessions.some(
        (session) =>
          session.session_id === currentSessionId && session.mode === mode
      );

    if (currentMatches) {
      return;
    }

    const sessionsForMode = [...sessions]
      .filter((session) => session.mode === mode)
      .sort(
        (a, b) =>
          new Date(b.last_active).getTime() - new Date(a.last_active).getTime()
      );

    // When switching to agent mode, always start a fresh session
    if (mode === "agent") {
      const createFreshAgentSession = async () => {
        try {
          // Prevent auto-initializer from switching to an older session
          hasInitializedSessionsRef.current = true;

          const newSessionId = await ensureValidSession("agent", {
            forceNew: true,
          });

          if (newSessionId) {
            setCurrentSession(newSessionId);
            setCurrentChatId(newSessionId);
            setMessages([]);
            setShowSuggestions(true);
            console.log(
              "🆕 Fresh agent session created on mode switch:",
              newSessionId
            );
          } else {
            console.error("Failed to create agent session on mode switch");
          }
        } catch (e) {
          console.error("Error creating agent session on mode switch", e);
        }
      };

      createFreshAgentSession();
      return;
    }

    if (sessionsForMode.length > 0) {
      switchToSession(sessionsForMode[0].session_id);
    } else {
      setCurrentSession(null);
      setCurrentChatId(null);
      setMessages([]);
      setShowSuggestions(true);
    }
  }, [
    mode,
    sessionLoading,
    sessions,
    currentSessionId,
    ensureValidSession,
    switchToSession,
    setCurrentSession,
    setCurrentChatId,
    setMessages,
    setShowSuggestions,
  ]);

  // Copy message content to clipboard
  const handleCopyMessage = async (content: string, messageId: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedMessageId(messageId);
      setTimeout(() => setCopiedMessageId(null), 2000); // Reset after 2 seconds
    } catch (error) {
      console.error("Failed to copy message:", error);
    }
  };

  // Handle thumbs up (good response)
  const handleThumbsUp = (messageId: string) => {
    // You can implement analytics or feedback API here
    console.log("Thumbs up for message:", messageId);
  };

  // Handle thumbs down (bad response)
  const handleThumbsDown = (messageId: string) => {
    // You can implement analytics or feedback API here
    console.log("Thumbs down for message:", messageId);
  };

  // Regenerate AI response
  const handleRegenerate = async (messageId: string) => {
    const messageIndex = messages.findIndex((msg) => msg.id === messageId);
    if (messageIndex === -1) return;

    // Find the user message that triggered this AI response
    const userMessage = messages[messageIndex - 1];
    if (!userMessage || userMessage.sender !== "user") return;

    setRegeneratingMessageId(messageId);

    try {
      // Remove the AI message and regenerate
      const messagesBeforeAI = messages.slice(0, messageIndex);
      setMessages(messagesBeforeAI);

      // Regenerate the response
      await sendMessage(userMessage.content, messagesBeforeAI);
    } catch (error) {
      console.error("Failed to regenerate message:", error);
    } finally {
      setRegeneratingMessageId(null);
    }
  };

  // Retry a failed prompt (when an AI message carries retry metadata)
  const handleRetryFailedPrompt = async (aiMessage: Message) => {
    const meta = (aiMessage?.metadata || {}) as any;
    const retryPrompt = meta?.retry?.prompt as string | undefined;
    if (!retryPrompt) return;

    // Ensure valid session and reuse any pending uploads from previous attempt
    const sessionId = await ensureValidSession(mode);
    if (!sessionId) return;

    try {
      await sendMessage(
        retryPrompt,
        messages,
        undefined,
        sessionId,
        pendingUploadsRef.current && pendingUploadsRef.current.length > 0
          ? [...pendingUploadsRef.current]
          : undefined
      );
    } catch (e) {
      console.error("Retry failed:", e);
    }
  };

  return (
    <TooltipProvider>
      <div className="relative flex h-screen bg-white dark:bg-[#191A1A]">
        {/* Main Chat Area */}
        <div
          className={`flex flex-col flex-1 transition-all duration-300 ${
            isHistoryOpen ? "mr-80" : ""
          }`}
        >
          {/* Header */}
          <div className="flex items-center justify-between p-4">
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2"></div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={startNewChat}
                className="border-gray-200 dark:border-gray-600"
                disabled={isProcessingAction}
              >
                <Plus className="w-4 h-4 mr-2" />
                New chat
              </Button>
              {/* <Button
                variant="outline"
                size="sm"
                disabled
                className="border-gray-200 dark:border-gray-600 cursor-not-allowed opacity-50"
              >
                <span className="w-4 h-4  p-4 px-8 flex items-center justify-center">
                  {credit?.credit_left || 0}{" "}
                  <SparkleIcon className="w-3 h-3 ml-1 text-yellow-400" />
                </span>
              </Button> */}

              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsHistoryOpen(!isHistoryOpen)}
                className="border-gray-200 dark:border-gray-600"
              >
                <History className="w-4 h-4 " />
              </Button>
            </div>
          </div>

          {/* Messages Area - Only show when conversation started */}
          {!isNewConversation && (
            <div
              ref={messagesContainerRef}
              className="flex-1 overflow-y-auto"
              onScroll={handleScroll}
            >
              {actionError && (
                <div className="max-w-4xl mx-auto p-4 ">
                  <div className="bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-800 rounded-lg p-4">
                    <div className="flex items-center gap-3">
                      <AlertTriangle className="h-5 w-5 text-red-600" />
                      <div>
                        <h3 className="font-medium text-red-900 dark:text-red-100">
                          Action Processing Error
                        </h3>
                        <p className="text-sm text-red-700 dark:text-red-300 mt-1">
                          {actionError}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {isProcessingAction && messages.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full p-8">
                  <div className="text-center space-y-4">
                    <div className="w-12 h-12 border-4 border-gray-300 border-t-gray-600 rounded-full animate-spin mx-auto" />
                    <h2 className="text-xl font-medium text-gray-900 dark:text-gray-100">
                      Processing Action
                    </h2>
                    <p className="text-gray-600 dark:text-gray-400">
                      {actionContext
                        ? generateActionSummary(actionContext)
                        : "Initializing..."}
                    </p>
                  </div>
                </div>
              ) : (
                // Chat Messages
                <div className="max-w-[848px] pr-[44px] mx-auto space-y-8 w-full">
                  <div
                    style={{
                      height: `${rowVirtualizer.getTotalSize()}px`,
                      width: "100%",
                      position: "relative",
                    }}
                  >
                    {rowVirtualizer.getVirtualItems().map((virtualItem) => {
                      const message = messages[virtualItem.index];
                      const isLastMessage =
                        virtualItem.index === messages.length - 1;

                      return (
                        <div
                          key={virtualItem.key} // Use a unique key
                          ref={rowVirtualizer.measureElement} // Use the measureElement ref
                          data-index={virtualItem.index}
                          style={{
                            position: "absolute",
                            top: 0,
                            left: 0,
                            width: "100%",
                            transform: `translateY(${virtualItem.start}px)`,
                          }}
                          className={cn("space-y-4", {
                            "min-h-[calc(100vh-320px)]":
                              message.id === messages[messages.length - 1]?.id,
                          })}
                        >
                          {message.sender === "user" ? (
                            // User Message - Right aligned: separate bubbles for images and text
                            <>
                              {message.imageUrls &&
                                message.imageUrls.length > 0 && (
                                  <div className="flex justify-end w-full mb-2">
                                    <div className="max-w-[80%] min-w-0">
                                      <div className="bg-[#202222] p-2 rounded-xl w-full min-w-0 overflow-hidden">
                                        <div className="flex flex-wrap gap-3 justify-end">
                                          {message.imageUrls.map(
                                            (url, index) => (
                                              <div
                                                key={`${message.id}-image-${index}`}
                                                className="relative w-24 h-24 rounded-lg overflow-hidden border border-gray-700"
                                              >
                                                <ImagePreview
                                                  src={url}
                                                  alt={`Uploaded image ${
                                                    index + 1
                                                  }`}
                                                  className="w-full h-full object-cover"
                                                />
                                              </div>
                                            )
                                          )}
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}

                              {message.content &&
                                message.content.trim().length > 0 && (
                                  <div className="flex justify-end w-full">
                                    <div className="max-w-[80%] min-w-0">
                                      <div className="bg-[#202222] items-center text-white p-2 rounded-xl w-full min-w-0 overflow-hidden">
                                        <div className="text-white flex items-center leading-relaxed min-w-0 w-full">
                                          <ZeroDepMarkdownRenderer
                                            content={message.content}
                                            className="user-message-markdown"
                                          />
                                        </div>
                                      </div>
                                    </div>
                                  </div>
                                )}
                            </>
                          ) : (
                            // AI Message
                            <div className="flex items-start gap-4 pb-6 w-full min-w-0">
                              <Avatar className="h-8 w-8 flex-shrink-0">
                                <div className="w-8 h-8 rounded-full  flex items-center justify-center bg-slate-600">
                                  <img
                                    src="/images/sidebarIcons/vio.svg"
                                    className="h-5 w-5"
                                    alt="Vio Icon"
                                  />
                                </div>
                              </Avatar>
                              <div className="flex-1 min-w-0">
                                <div className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
                                  {models[selectedModel]}
                                </div>

                                {message.imageUrls &&
                                  message.imageUrls.length > 0 && (
                                    <div className="flex flex-wrap gap-3 mb-3 justify-end">
                                      {message.imageUrls.map((url, index) => (
                                        <div
                                          key={`${message.id}-image-${index}`}
                                          className="relative w-28 h-28 rounded-lg overflow-hidden border border-gray-200 dark:border-gray-700"
                                        >
                                          <ImagePreview
                                            src={url}
                                            alt={`Image ${index + 1}`}
                                            className="w-full h-full object-cover"
                                          />
                                        </div>
                                      ))}
                                    </div>
                                  )}

                                {/* Retry UI for stream failures (no noisy error text) */}
                                {message.metadata &&
                                  (message.metadata as any).errorType ===
                                    "stream_failed" && (
                                    <div className="mb-3 w-full">
                                      <div className="flex items-center justify-between rounded-lg border border-gray-200 dark:border-gray-700 bg-white dark:bg-[#202222] p-3">
                                        <div className="text-sm text-gray-700 dark:text-gray-300">
                                          Generation failed. You can retry the
                                          same prompt.
                                        </div>
                                        <Button
                                          size="sm"
                                          onClick={() =>
                                            handleRetryFailedPrompt(message)
                                          }
                                          className="h-8 px-3"
                                        >
                                          Retry
                                        </Button>
                                      </div>
                                    </div>
                                  )}

                                {/* ===== NEW LOGIC WITH FIX ===== */}
                                {/* Show Chain of Thought if steps exist */}
                                {((message.thinkingSteps?.length ?? 0) > 0 ||
                                  isLoading) &&
                                  (message?.metadata as any)?.errorType !==
                                    "stream_failed" && (
                                    <ChainOfThought>
                                      <ChainOfThoughtHeader
                                        isStreaming={isLoading}
                                      />
                                      <ChainOfThoughtContent>
                                        {message.thinkingSteps?.map(
                                          (step, index) => {
                                            const isLastStepOfProcess =
                                              index ===
                                              message.thinkingSteps!.length - 1;
                                            const status =
                                              isLastMessage &&
                                              isLoading &&
                                              isLastStepOfProcess
                                                ? "active"
                                                : "complete";
                                            return (
                                              <ChainOfThoughtStep
                                                key={index}
                                                label={step}
                                                status={status}
                                              />
                                            );
                                          }
                                        )}
                                      </ChainOfThoughtContent>
                                    </ChainOfThought>
                                  )}

                                {/* Show main content */}
                                <div className="mb-4 w-full min-w-0 overflow-hidden">
                                  <ZeroDepMarkdownRenderer
                                    content={message.content}
                                  />
                                </div>

                                {/* Action Buttons - Only show if NOT loading and message has content */}
                                {!isLoading && message.content.trim() && (
                                  <div className="flex items-center gap-2">
                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() =>
                                            handleCopyMessage(
                                              message.content,
                                              message.id
                                            )
                                          }
                                        >
                                          {copiedMessageId === message.id ? (
                                            <span className="text-green-600 text-xs">
                                              ✓
                                            </span>
                                          ) : (
                                            <Copy className="h-4 w-4" />
                                          )}
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        {copiedMessageId === message.id
                                          ? "Copied!"
                                          : "Copy"}
                                      </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 hover:text-green-600"
                                          onClick={() =>
                                            handleThumbsUp(message.id)
                                          }
                                        >
                                          <ThumbsUp className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        Good response
                                      </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0 hover:text-red-600"
                                          onClick={() =>
                                            handleThumbsDown(message.id)
                                          }
                                        >
                                          <ThumbsDown className="h-4 w-4" />
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        Poor response
                                      </TooltipContent>
                                    </Tooltip>

                                    <Tooltip>
                                      <TooltipTrigger asChild>
                                        <Button
                                          variant="ghost"
                                          size="sm"
                                          className="h-8 w-8 p-0"
                                          onClick={() =>
                                            handleRegenerate(message.id)
                                          }
                                          disabled={
                                            regeneratingMessageId ===
                                              message.id || isLoading
                                          }
                                        >
                                          {regeneratingMessageId ===
                                          message.id ? (
                                            <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                                          ) : (
                                            <RotateCcw className="h-4 w-4" />
                                          )}
                                        </Button>
                                      </TooltipTrigger>
                                      <TooltipContent>
                                        Regenerate
                                      </TooltipContent>
                                    </Tooltip>
                                  </div>
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div ref={messagesEndRef} className="h-px" />
                </div>
              )}
            </div>
          )}

          {/* Welcome Screen and Input for New Conversation - Vertically Centered */}
          {isNewConversation && (
            <div className=" relative flex-1 flex flex-col items-center justify-top pt-[13%] px-4">
              <div className="w-full max-w-4xl mx-auto">
                {/* Welcome Content - Above input */}
                <div className="text-center mb-8">
                  <img
                    src="/images/logoIcon.webp"
                    className="h-16 w-max-fit pb-4 mx-auto"
                    alt="Vio Icon"
                  />
                  <h2 className="text-2xl font-medium text-gray-900 dark:text-gray-100 mb-4">
                    Hello! How can I help you today?
                  </h2>
                </div>

                {/* File Upload Preview moved inside input container */}

                {/* Agent Buttons - Below the input */}
                <div className="mb-6">
                  <AgentButtons onSuggestionClick={handleSuggestionClick} />
                </div>

                {/* Centered Input Box (drag-and-drop enabled) */}
                <div
                  className={`flex flex-col p-3 border rounded-3xl bg-white dark:bg-[#202222] shadow-lg transition-colors mb-6 max-w-[800px] mx-auto ${
                    isDragActive
                      ? "border-dashed border-emerald-400 ring-2 ring-emerald-400/70 bg-emerald-50/40 dark:bg-emerald-900/20"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {/* File Upload Preview (agent mode only) */}
                  {mode === "agent" && uploadedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-3 mb-3 justify-start">
                      {uploadedFiles.map((file) => (
                        <div key={file.id} className="relative w-32 h-32">
                          <ImagePreview
                            src={file.url || ""}
                            alt={file.name}
                            className="w-32 h-32 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                          >
                            <button
                              type="button"
                              className="absolute -top-1 -right-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full p-0.5"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFile(file.id);
                              }}
                              aria-label={`Remove ${file.name}`}
                              title="Remove"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </ImagePreview>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Text Input Row */}
                  <div className="flex items-end gap-3">
                    <Textarea
                      key="persistent-textarea"
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Message Grovio AI..."
                      className="flex-1 min-h-[24px] max-h-48 resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 p-[6px]"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Controls Row */}
                  <div className="flex items-center justify-between gap-2 mt-3">
                    {/* Mode Toggle */}
                    <ModeToggle
                      mode={mode}
                      onChange={(m: Mode) => setMode(m)}
                    />

                    <div className="flex gap-2">
                      {/* Attach images (agent mode only) */}
                      {mode === "agent" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-gray-500 hover:bg-gray-600 rounded-full"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isLoading}
                          aria-label="Attach images"
                        >
                          <img
                            src={"/images/paperclip.svg"}
                            className="h-4 w-4"
                            alt="Attach images"
                          />
                        </Button>
                      )}

                      <Button
                        size="sm"
                        className={`h-8 w-8 p-0 rounded-full ${
                          isLoading
                            ? "bg-gray-500 hover:bg-gray-600"
                            : "bg-gray-600 hover:bg-gray-500"
                        }`}
                        onClick={isLoading ? handleStop : handleSubmit}
                        disabled={!isLoading && !input.trim()}
                      >
                        {isLoading ? (
                          <Square className="h-4 w-4 text-white" />
                        ) : (
                          <img
                            src={"/images/sent.svg"}
                            className="h-4 w-4"
                            alt="Send message"
                          />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                {/* Footer text */}
                <p className="absolute bottom-4 left-1/2 transform -translate-x-1/2 text-xs text-gray-500 dark:text-gray-400 text-center">
                  Grovio AI can make mistakes. Consider checking important
                  information.
                </p>
              </div>
            </div>
          )}

          {/* Input Area - Only show when conversation has started */}
          {!isNewConversation && (
            <div className="bg-white dark:bg-[#191A1A] ">
              <div className="w-full max-w-[800px] mx-auto px-4 pb-4">
                {/* Bottom Input Box (drag-and-drop enabled) */}
                <div
                  className={`flex flex-col p-3 border rounded-3xl bg-white dark:bg-[#202222] shadow-lg transition-colors ${
                    isDragActive
                      ? "border-dashed border-emerald-400 ring-2 ring-emerald-400/70 bg-emerald-50/40 dark:bg-emerald-900/20"
                      : "border-gray-300 dark:border-gray-600"
                  }`}
                  onDragOver={handleDragOver}
                  onDragEnter={handleDragOver}
                  onDragLeave={handleDragLeave}
                  onDrop={handleDrop}
                >
                  {/* File Upload Preview (agent mode only) */}
                  {mode === "agent" && uploadedFiles.length > 0 && (
                    <div className="flex flex-wrap gap-3 mb-3 justify-start">
                      {uploadedFiles.map((file) => (
                        <div key={file.id} className="relative w-32 h-32">
                          <ImagePreview
                            src={file.url || ""}
                            alt={file.name}
                            className="w-32 h-32 rounded-lg object-cover border border-gray-200 dark:border-gray-700"
                          >
                            <button
                              type="button"
                              className="absolute -top-1 -right-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full p-0.5"
                              onClick={(e) => {
                                e.stopPropagation();
                                removeFile(file.id);
                              }}
                              aria-label={`Remove ${file.name}`}
                              title="Remove"
                            >
                              <X className="h-3 w-3" />
                            </button>
                          </ImagePreview>
                        </div>
                      ))}
                    </div>
                  )}
                  {/* Text Input Row */}
                  <div className="flex items-end gap-3">
                    <Textarea
                      ref={textareaRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyPress={handleKeyPress}
                      placeholder="Message Grovio AI..."
                      className="flex-1 min-h-[24px] max-h-48 resize-none border-0 bg-transparent focus-visible:ring-0 focus-visible:ring-offset-0 text-gray-900 dark:text-gray-100 placeholder:text-gray-500 dark:placeholder:text-gray-400 p-[6px]"
                      disabled={isLoading}
                    />
                  </div>

                  {/* Controls Row */}
                  <div className="flex items-center justify-between gap-3 mt-2">
                    {/* Mode Toggle */}
                    <ModeToggle
                      mode={mode}
                      onChange={(m: Mode) => setMode(m)}
                    />

                    <div className="flex gap-2">
                      {/* Attach images (agent mode only) */}
                      {mode === "agent" && (
                        <Button
                          size="sm"
                          variant="ghost"
                          className="h-8 w-8 p-0 text-gray-500 hover:bg-round"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={isLoading}
                          aria-label="Attach images"
                        >
                          <img
                            src={"/images/paperclip.svg"}
                            className="h-4 w-4"
                            alt="Attach images"
                          />
                        </Button>
                      )}

                      <Button
                        size="sm"
                        className={`h-8 w-8 p-0 rounded-full ${
                          isLoading
                            ? "bg-gray-500 hover:bg-gray-600"
                            : "bg-gray-600 hover:bg-gray-500"
                        }`}
                        onClick={isLoading ? handleStop : handleSubmit}
                        disabled={!isLoading && !input.trim()}
                      >
                        {isLoading ? (
                          <Square className="h-4 w-4 text-white" />
                        ) : (
                          <img
                            src={"/images/sent.svg"}
                            className="h-4 w-4"
                            alt="Send message"
                          />
                        )}
                      </Button>
                    </div>
                  </div>
                </div>

                <p className=" text-xs text-gray-500 dark:text-gray-400 text-center mt-4">
                  Grovio AI can make mistakes. Consider checking important
                  information.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Chat History Sidebar */}
        <ChatHistorySidebar
          isOpen={isHistoryOpen}
          onClose={() => setIsHistoryOpen(false)}
          chatHistory={sessions.map((session) => ({
            id: session.session_id,
            title: session.title,
            lastMessage: session.first_query || "New chat",
            timestamp: new Date(session.last_active),
            messages: [], // We'll load these on demand
            mode: session.mode as Mode,
            model: session.ai_model as Model,
          }))}
          currentChatId={currentSessionId || currentChatId}
          models={models}
          onLoadChat={(sessionId) => switchToSession(sessionId)}
          onDeleteChat={async (sessionId) => {
            const success = await deleteSession(sessionId);
            if (success) {
              console.log("Session deleted successfully");
              // Refresh sessions after deletion
              await loadUserSessions();
            }
          }}
          onClearAllHistory={handleClearAllHistory}
        />
        {/* Hidden file input for images (always mounted) */}
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          multiple
          className="hidden"
          aria-label="Upload image"
          onChange={handleFileUpload}
        />
      </div>
    </TooltipProvider>
  );
}
