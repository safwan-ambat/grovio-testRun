import { useState, useCallback, useRef } from "react";
import ChatApiService, {
  Message,
  Mode,
  Model,
  UploadedFile,
} from "@/app/(auth)/vio-mode/apiService";

interface UseChatProps {
  mode: Mode;
  selectedModel: Model;
  uploadedFiles: UploadedFile[];
  useTestValues?: boolean;
  server_id?: string;
  session_id?: string;
  twitter_id?: string;
  onMessagesUpdate: (messages: Message[]) => void;
  onClearFiles: () => void;
  onHideSuggestions: () => void;
}

interface UseChatReturn {
  isLoading: boolean;
  sendMessage: (
    input: string,
    messages: Message[],
    overrideMode?: Mode,
    sessionIdOverride?: string,
    overrideUploads?: UploadedFile[]
  ) => Promise<void>;
  stopGeneration: () => void;
}

export const useChat = ({
  mode,
  selectedModel,
  uploadedFiles,
  useTestValues,
  server_id,
  session_id,
  twitter_id,
  onMessagesUpdate,
  onClearFiles,
  onHideSuggestions,
}: UseChatProps): UseChatReturn => {
  const [isLoading, setIsLoading] = useState(false);
  const abortControllerRef = useRef<AbortController | null>(null);
  const thinkingTimersRef = useRef<Record<string, number>>({});

  const stopGeneration = useCallback(() => {
    if (abortControllerRef.current) {
      if (process.env.NODE_ENV !== "production") {
        console.log("🛑 Stopping generation...");
      }
      abortControllerRef.current.abort("User stopped generation");
      abortControllerRef.current = null;
      setIsLoading(false);
    }
  }, []);

  const sendMessage = useCallback(
    async (
      input: string,
      messages: Message[],
      overrideMode?: Mode,
      sessionIdOverride?: string,
      overrideUploads?: UploadedFile[]
    ) => {
      if (!input.trim() || isLoading) return;

      const userInput = input.trim();
      const userMessageId = `user_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      // Prefer override uploads when provided (e.g., retry)
      const effectiveUploads = overrideUploads ?? uploadedFiles;

      const attachments =
        effectiveUploads.length > 0
          ? effectiveUploads.map((file) => ({
              id: file.id,
              name: file.name,
              type: file.type,
              size: file.size,
              url: file.url,
            }))
          : undefined;
      const imageUrls = attachments
        ?.filter((file) => file.type?.startsWith("image/") && file.url)
        .map((file) => file.url as string);
      const userMessage: Message = {
        id: userMessageId,
        content: userInput,
        sender: "user",
        timestamp: new Date(),
        ...(attachments ? { attachments } : {}),
        ...(imageUrls && imageUrls.length > 0 ? { imageUrls } : {}),
      };

      // Use overrideMode if provided, otherwise use the current mode
      const activeMode = overrideMode || mode;

      // Update messages with user message
      const updatedMessages = [...messages, userMessage];

      // Create AI message placeholder with unique ID (optimistic)
      const aiMessageId = `ai_${Date.now()}_${Math.random()
        .toString(36)
        .substr(2, 9)}`;
      const aiMessage: Message = {
        id: aiMessageId,
        content: "",
        sender: "ai",
        timestamp: new Date(),
        thinkingSteps: [], // Initialize with empty thinking steps
      };
      let currentMessages = [...updatedMessages, aiMessage];
      onMessagesUpdate(currentMessages);
      
      // Start the timer for this specific message
      thinkingTimersRef.current[aiMessageId] = Date.now();

      setIsLoading(true);
      onHideSuggestions();

      // Create new AbortController for this request
      abortControllerRef.current = new AbortController();

      try {
        if (process.env.NODE_ENV !== "production") {
          console.log(
            "🚀 useChat: Sending streaming message with mode:",
            activeMode
          );
        }

        // Always use streaming API
        const result = await ChatApiService.sendStreamingMessage({
          prompt: userInput,
          mode: activeMode,
          model: selectedModel,
          uploadedFiles: effectiveUploads,
          messages: updatedMessages,
          useTestValues,
          server_id,
          session_id: sessionIdOverride || session_id,
          twitter_id,
          signal: abortControllerRef.current.signal,
          enable_web_search: true,
          enable_memory: true,
        });

        if (result.success && result.stream) {
          // Process the streaming response
          await ChatApiService.processStreamingResponse(
            result.stream,
            (content: string) => {
              // Get the current AI message and append new content
              const currentAiMessage =
                currentMessages[currentMessages.length - 1];

              // Safety check to ensure we're updating the right message
              if (currentAiMessage && currentAiMessage.id === aiMessageId) {
                const updatedAiMessage = {
                  ...currentAiMessage,
                  content: currentAiMessage.content + content,
                };

                currentMessages = [
                  ...currentMessages.slice(0, -1), // Remove last message
                  updatedAiMessage, // Add updated message with accumulated content
                ];

                onMessagesUpdate(currentMessages);
              }
            },
            (error: string) => {
              // Handle streaming error
              if (process.env.NODE_ENV !== "production") {
                console.error("Streaming error in useChat:", error);
              }
              // Clean up timer on error
              delete thinkingTimersRef.current[aiMessageId];

              // Get the current AI message to check for partial content
              const currentAiMessage =
                currentMessages[currentMessages.length - 1];

              // If we have partial content, keep it and don't append noisy error text
              if (currentAiMessage && currentAiMessage.content.trim()) {
                currentMessages = [
                  ...currentMessages.slice(0, -1),
                  { ...currentAiMessage },
                ];
              } else {
                // No content received, add an error message that signals retry UI
                const errorMessageId = `error_${Date.now()}_${Math.random()
                  .toString(36)
                  .substr(2, 9)}`;
                const errorMessage: Message = {
                  id: errorMessageId,
                  content: "", // hide text; UI will render a Retry card
                  sender: "ai",
                  timestamp: new Date(),
                  metadata: {
                    errorType: "stream_failed",
                    error,
                    retry: {
                      prompt: userInput,
                    },
                  },
                };
                currentMessages = [
                  ...currentMessages.slice(0, -1), // Remove placeholder
                  errorMessage, // Add error message
                ];
              }

              onMessagesUpdate(currentMessages);
            },
            () => {
              // Stream completed successfully, calculate and set thinking time
              const startTime = thinkingTimersRef.current[aiMessageId];
              if (startTime) {
                const duration = (Date.now() - startTime) / 1000;
                const finalAiMessage =
                  currentMessages[currentMessages.length - 1];
                if (finalAiMessage && finalAiMessage.id === aiMessageId) {
                  const updatedMessage = {
                    ...finalAiMessage,
                    thinkingTime: duration,
                  };
                  currentMessages = [
                    ...currentMessages.slice(0, -1),
                    updatedMessage,
                  ];
                  onMessagesUpdate(currentMessages);
                }
                // Clean up the timer
                delete thinkingTimersRef.current[aiMessageId];
              }

              if (process.env.NODE_ENV !== "production") {
                console.log("🎉 Streaming completed successfully");
              }
              onClearFiles();
            },
            (step: string) => {
              // New: Handle thinking steps
              const currentAiMessage =
                currentMessages[currentMessages.length - 1];
              if (currentAiMessage && currentAiMessage.id === aiMessageId) {
                const updatedSteps = [
                  ...(currentAiMessage.thinkingSteps || []),
                  step,
                ];
                const updatedAiMessage = {
                  ...currentAiMessage,
                  thinkingSteps: updatedSteps,
                };
                currentMessages = [
                  ...currentMessages.slice(0, -1),
                  updatedAiMessage,
                ];
                onMessagesUpdate(currentMessages);
              }
            },
            abortControllerRef.current.signal,
            activeMode
          );
        } else {
          // Handle streaming API error
          delete thinkingTimersRef.current[aiMessageId];
          const errorMessageId = `error_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`;
          const errorMessage: Message = {
            id: errorMessageId,
            content: "",
            sender: "ai",
            timestamp: new Date(),
            metadata: {
              errorType: "stream_failed",
              error: result.error,
              retry: {
                prompt: userInput,
              },
            },
          };

          onMessagesUpdate([...updatedMessages, errorMessage]);
        }
      } catch (error) {
        // Handle unexpected errors
        delete thinkingTimersRef.current[aiMessageId];
        if (error instanceof Error && error.name === "AbortError") {
          if (process.env.NODE_ENV !== "production") {
            console.log("🛑 Request was cancelled by user");
          }
          const cancelledMessageId = `cancelled_${Date.now()}_${Math.random()
            .toString(36)
            .substr(2, 9)}`;
          const cancelledMessage: Message = {
            id: cancelledMessageId,
            content: "Request was cancelled.",
            sender: "ai",
            timestamp: new Date(),
          };
          onMessagesUpdate([...updatedMessages, cancelledMessage]);
          return;
        }

        // Handle unexpected errors
        const errorMessageId = `error_${Date.now()}_${Math.random()
          .toString(36)
          .substr(2, 9)}`;
        const errorMessage: Message = {
          id: errorMessageId,
          content: "",
          sender: "ai",
          timestamp: new Date(),
          metadata: {
            errorType: "stream_failed",
            error: error instanceof Error ? error.message : "Unexpected error",
            retry: {
              prompt: userInput,
            },
          },
        };

        onMessagesUpdate([...updatedMessages, errorMessage]);
      } finally {
        abortControllerRef.current = null;
        setIsLoading(false);
      }
    },
    [
      isLoading,
      mode,
      selectedModel,
      uploadedFiles,
      useTestValues,
      server_id,
      session_id,
      twitter_id,
      onMessagesUpdate,
      onClearFiles,
      onHideSuggestions,
    ]
  );

  return {
    isLoading,
    sendMessage,
    stopGeneration,
  };
};

