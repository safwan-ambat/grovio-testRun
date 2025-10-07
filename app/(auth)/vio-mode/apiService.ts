export interface UploadedFile {
  id: string;
  name: string;
  type: string;
  size: number;
  // Public URL (e.g., S3) when uploaded server-side
  url?: string;
  // Original file object when selected locally (no S3 upload)
  file?: File;
}

export interface MessageAttachment {
  id: string;
  name: string;
  type: string;
  size: number;
  url?: string;
}

export interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  timestamp: Date;
  imageUrls?: string[];
  attachments?: MessageAttachment[];
  metadata?: Record<string, unknown>;
  thinkingSteps?: string[];
}

export type Mode = "chat" | "agent";
export type Model = "gpt-4o" | "gpt-4o-mini" | "claude-3-haiku" | "grovio-core";

export interface ChatApiRequest {
  prompt: string;
  mode: Mode;
  model: Model;
  uploadedFiles: UploadedFile[];
  messages: Message[];
  useTestValues?: boolean;
  server_id?: string;
  signal?: AbortSignal;
  provider?: string;
  enable_web_search?: boolean;
  session_id?: string;
  enable_memory?: boolean;
  twitter_id?: string;
}

export interface StreamingChatApiResponse {
  success: boolean;
  error?: string;
  stream?: ReadableStream<Uint8Array>;
}

const MAX_TOTAL_IMAGE_MB = 25;

class ChatApiService {
  private static readonly CHAT_STREAMING_ENDPOINT = "/api/chat/grovio/stream";
  private static readonly AGENT_STREAMING_ENDPOINT = "/api/stream";

  static async sendStreamingMessage({
    prompt,
    mode,
    model,
    uploadedFiles,
    messages,
    useTestValues,
    server_id,
    signal,
    provider,
    enable_web_search,
    session_id,
    enable_memory,
    twitter_id,
  }: ChatApiRequest): Promise<StreamingChatApiResponse> {
    try {
      // Choose endpoint based on mode
      const endpoint =
        mode === "agent"
          ? this.AGENT_STREAMING_ENDPOINT
          : this.CHAT_STREAMING_ENDPOINT;

      // Build images array only for agent mode using public URLs (legacy)
      const images =
        mode === "agent"
          ? (uploadedFiles || [])
              .filter(
                (file) =>
                  !!file.url &&
                  typeof file.url === "string" &&
                  !file.url.startsWith("blob:") &&
                  !file.url.startsWith("data:") &&
                  file.type?.startsWith("image/")
              )
              .map((file) => file.url as string)
          : undefined;

      const requestPayload = {
        prompt,
        mode,
        model,
        // Keep uploadedFiles meta for backward compatibility if needed
        uploadedFiles,
        // Send images array in agent mode only (for legacy JSON flow)
        ...(images ? { images } : {}),
        messages: messages.slice(-10), // Keep only last 10 messages
        useTestValues,
        server_id,
        provider,
        enable_web_search,
        session_id,
        enable_memory,
        twitter_id,
      } as const;

      console.log(
        "📡 ChatApiService: Sending streaming request with mode:",
        mode,
        "to endpoint:",
        endpoint
      );
      console.log("📡 ChatApiService: Full streaming payload:", {
        ...requestPayload,
        prompt: prompt.substring(0, 50) + "...",
        // Avoid logging image data; log counts instead
        ...(images ? { imagesCount: images.length } : {}),
      });
      console.log("📡 ChatApiService: Twitter ID being sent:", twitter_id);

      // Prefer multipart when an image File is available (or resolvable from blob/data URL)
      let response: Response;
      let resolvedImageFiles: { file: File; name: string }[] = [];
      if (mode === "agent") {
        const imageCandidates = (uploadedFiles || []).filter((f) =>
          f.type?.startsWith("image/")
        );

        const resolved: { file: File; name: string }[] = [];
        for (const candidate of imageCandidates) {
          let fileToAppend: File | null = null;

          if (candidate.file instanceof File) {
            fileToAppend = candidate.file;
          } else if (candidate.url) {
            const url = candidate.url;
            if (url.startsWith("blob:") || url.startsWith("data:")) {
              try {
                const blob = await fetch(url).then((r) => r.blob());
                fileToAppend = new File([blob], candidate.name || "image.jpg", {
                  type: candidate.type || blob.type || "image/jpeg",
                });
              } catch (error) {
                console.warn(
                  "📡 ChatApiService: Failed to resolve local blob/data URL, skipping image",
                  error
                );
              }
            } else {
              try {
                const blob = await fetch(url).then((r) => r.blob());
                fileToAppend = new File([blob], candidate.name || "image.jpg", {
                  type: candidate.type || blob.type || "image/jpeg",
                });
              } catch (error) {
                console.warn(
                  "📡 ChatApiService: Failed to fetch remote image URL, skipping",
                  error
                );
              }
            }
          }

          if (fileToAppend) {
            resolved.push({
              file: fileToAppend,
              name:
                candidate.name ||
                `image-${resolved.length + 1}.${
                  fileToAppend.type?.split("/")?.[1] || "jpg"
                }`,
            });
          }
        }

        resolvedImageFiles = resolved;
      }

      if (mode === "agent") {
        // Always use multipart/form-data for agent mode, with or without image
        const formData = new FormData();
        formData.append("prompt", prompt);
        formData.append("mode", "agent");
        if (session_id) formData.append("session_id", session_id);
        if (server_id) formData.append("server_id", server_id);
        if (twitter_id) formData.append("twitter_id", twitter_id);

        if (resolvedImageFiles.length > 0) {
          formData.append("max_total_mb", String(MAX_TOTAL_IMAGE_MB));
          resolvedImageFiles.forEach((entry, index) => {
            console.log("📡 ChatApiService: Adding image to FormData:", {
              index,
              name: entry.name,
              size: entry.file.size,
              type: entry.file.type,
            });
            // Only send modern field to avoid duplicated binaries
            formData.append("images", entry.file, entry.name);
          });
        }

        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            // Don't set Content-Type for FormData
            Accept: "text/event-stream",
          },
          body: formData,
          signal,
        });
      } else {
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "text/event-stream",
          },
          body: JSON.stringify(requestPayload),
          signal, // Pass the abort signal to fetch
        });
      }

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      // Check if response is actually streaming
      if (!response.body) {
        throw new Error("No response body received");
      }

      return {
        success: true,
        stream: response.body,
      };
    } catch (error) {
      // Handle abort error specifically - don't log as error since it's intentional
      if (error instanceof Error && error.name === "AbortError") {
        console.log(
          "📡 ChatApiService: Streaming request was cancelled by user"
        );
        return {
          success: false,
          error: "Request was cancelled",
        };
      }

      if (process.env.NODE_ENV !== "production") {
        console.error("Error sending streaming message:", error);
      }

      return {
        success: false,
        error: this.getErrorMessage(error),
      };
    }
  }

  // Helper method to process streaming responses
  static async processStreamingResponse(
    stream: ReadableStream<Uint8Array>,
    onMessage: (content: string) => void,
    onError: (error: string) => void,
    onComplete: () => void,
    onThinkingStep: (step: string) => void, // New callback for progress
    signal?: AbortSignal,
    mode?: Mode
  ): Promise<void> {
    let isControllerClosed = false;
    const reader = stream.getReader();
    const decoder = new TextDecoder();
    let buffer = "";
    let hasReceivedContent = false;

    try {
      while (true) {
        if (signal?.aborted) {
          console.log("📡 ChatApiService: Stream processing was cancelled");
          break;
        }

        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // SSE messages are separated by double newlines.
        let boundary;
        while ((boundary = buffer.indexOf("\n\n")) !== -1) {
          const message = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);

          if (message.trim() === "") continue;

          // Messages can have multiple "data:" lines which need to be concatenated.
          const lines = message.split("\n");
          let jsonData = "";
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              jsonData += line.substring(6) + "\n";
            }
          }

          if (jsonData.trim() === "[DONE]") {
            continue;
          }
          if (jsonData.trim() === "") {
            continue;
          }

          try {
            const data = JSON.parse(jsonData);

            if (data.type === "error") {
              if (process.env.NODE_ENV !== "production") {
                console.error("Streaming error received:", data);
              }
              onError(
                `${data.error || "Unknown error"}${
                  data.details ? ": " + data.details : ""
                }`
              );
              return;
            }

            // Check for thinking steps
            const thinkingTypes = [
              "progress",
              "log",
              "processing",
              "agent_processing",
              "response_start",
            ];
            if (thinkingTypes.includes(data.type)) {
              const stepMessage = data.step || data.message;
              if (stepMessage) {
                onThinkingStep(stepMessage);
              }
              continue;
            } else if (data.type === "done") {
              // End of stream signal from our backend.
              break;
            } else {


            // Check for content chunks
            const contentTypes = ["chunk", "content_chunk"];
            if (contentTypes.includes(data.type)) {
              const content =
                data.content ||
                data.delta ||
                data.response ||
                (typeof data === "string" ? data : null);
              if (content) {
                hasReceivedContent = true;
                onMessage(content);
              }
              continue;
            }
          }
         } catch (e) {
            // If it's not JSON, treat it as raw text.
            hasReceivedContent = true;
            onMessage(jsonData);
          }
        }
      }

      // If we reach here without seeing a 'done' message, complete based on content received
      if (hasReceivedContent) {
        console.log(
          "📡 ChatApiService: Stream ended without explicit done message, completing..."
        );
        onComplete();
      } else {
        if (process.env.NODE_ENV !== "production") {
          console.warn(
            "📡 ChatApiService: Stream ended without any content received"
          );
        }
        // Only show error if no thinking steps were received either
        onError("No content received from streaming response");
      }
    } catch (error) {
      // Handle abort error specifically
      if (error instanceof Error && error.name === "AbortError") {
        console.log(
          "📡 ChatApiService: Stream processing was cancelled by user"
        );
        return; // Don't call onError for user cancellation
      }

      if (process.env.NODE_ENV !== "production") {
        console.error("Error processing streaming response:", error);
      }
      onError(this.getErrorMessage(error));
    } finally {
      if (!isControllerClosed) {
        try {
          reader.releaseLock();
        } catch (releaseError) {
          console.warn("Error releasing stream reader:", releaseError);
        }
      }
    }
  }

  private static getErrorMessage(error: unknown): string {
    if (error instanceof Error) {
      return error.message;
    }
    return String(error);
  }
}

export default ChatApiService;

