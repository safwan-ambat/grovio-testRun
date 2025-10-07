import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import Social from "@/app/database/models/Social";
import ChatSession from "@/app/database/models/ChatSession";
import ChatMessage from "@/app/database/models/ChatMessage";
import crypto from "crypto";
import { v4 as uuidv4 } from "uuid";
import { SessionService } from "@/lib/services/SessionService";

// Token encoder for authentication with Grovio API - matches Python implementation
class TokenEncoder {
  private secretKey: string;

  constructor(secretKey: string = "default_secret_key_2024") {
    this.secretKey = secretKey;
  }

  encodeToken(identifier: string, validitySeconds: number = 30): string {
    // Current timestamp
    const currentTime = Math.floor(Date.now() / 1000);

    // Expiration timestamp (current time + validity_seconds)
    const expirationTime = currentTime + validitySeconds;

    // Create payload - use g_id for external API compatibility
    const payload = {
      g_id: identifier,
      issued_at: currentTime,
      expires_at: expirationTime,
      validity_seconds: validitySeconds,
    };

    // Convert to JSON string with no spaces (separators)
    const payloadJson = JSON.stringify(payload);

    // Create HMAC signature for integrity using SHA256
    const signature = crypto
      .createHmac("sha256", this.secretKey)
      .update(payloadJson)
      .digest("hex");

    // Combine payload and signature - matching Python format
    const tokenData = {
      payload: payload,
      signature: signature,
    };

    // Convert to JSON and encode to base64
    const tokenJson = JSON.stringify(tokenData);
    const encodedToken = Buffer.from(tokenJson).toString("base64");

    return encodedToken;
  }
}

interface StreamRequest {
  prompt: string;
  server_id?: string;
  session_id?: string;
  user_id?: string;
  twitter_id?: string;
  mode?: string;
  images?: string[];
  context?: {
    twitter_id?: string;
    channel_id?: string;
    user_id?: string;
    request_type?: string;
    priority?: string;
    [key: string]: any;
  };
}

const MAX_TOTAL_IMAGE_MB = 20;
const MAX_TOTAL_IMAGE_BYTES = MAX_TOTAL_IMAGE_MB * 1024 * 1024;
const MAX_IMAGE_COUNT = 10;

interface AgentResponse {
  success: boolean;
  response?: string;
  agent_used?: string;
  processing_time?: number;
  timestamp?: string;
  error?: string;
}

/**
 * Start streaming chat response using Server-Sent Events (SSE)
 *
 * This endpoint provides real-time streaming with step-by-step progress indicators.
 * Perfect for long-running queries where users want to see progress.
 *
 * Example usage:
 * ```javascript
 * const response = await fetch('/api/stream', {
 *     method: 'POST',
 *     headers: {
 *         'Content-Type': 'application/json',
 *         'Accept': 'text/event-stream'
 *     },
 *     body: JSON.stringify({
 *         prompt: "Analyze my Discord server engagement",
 *         server_id: "1234567890"
 *     })
 * });
 * ```
 */
export async function POST(request: NextRequest) {
  try {
    const STREAM_DELAY_MS = 5; // Lightning fast streaming

    // Get the current user from Clerk (token verification)
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Find organization for external API token (needed for backward compatibility)
    let orgData = null;
    try {
      orgData = await Organization.findOne({ externalOrgId: orgId });
    } catch (error) {
      console.log("Organization lookup failed, using userId for token");
    }

    // Generate a new token for Grovio API using g_id if available
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity
    const tokenIdentifier = orgData?.g_id || userId; // Use g_id if available, else userId
    const token = encoder.encodeToken(tokenIdentifier, validitySeconds);

    // Support both JSON and multipart/form-data requests
    const contentType = request.headers.get("content-type") || "";
    console.log("📦 Incoming /api/stream content-type:", contentType);
    let prompt: string | undefined;
    let server_id: string | undefined;
    let session_id: string | undefined;
    let twitter_id: string | undefined;
    let mode: string | undefined;
    let images: string[] | undefined;
    let imageFiles: File[] = [];
    let context: StreamRequest["context"] | undefined;

    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      prompt = (form.get("prompt") as string) || undefined;
      server_id = (form.get("server_id") as string) || undefined;
      session_id = (form.get("session_id") as string) || undefined;
      twitter_id = (form.get("twitter_id") as string) || undefined;
      mode = (form.get("mode") as string) || "agent";
      const imagesEntries = form
        .getAll("images")
        .filter((entry): entry is File => entry instanceof File);
      const legacyImageEntries = form
        .getAll("image")
        .filter((entry): entry is File => entry instanceof File);

      const selectedFiles =
        imagesEntries.length > 0 ? imagesEntries : legacyImageEntries;

      // Enforce count and total size caps
      if (selectedFiles.length > MAX_IMAGE_COUNT) {
        return NextResponse.json(
          {
            error: `A maximum of ${MAX_IMAGE_COUNT} images can be uploaded at once.`,
          },
          { status: 400 }
        );
      }

      const totalBytes = selectedFiles.reduce(
        (acc, f) => acc + ((f as any)?.size || 0),
        0
      );
      if (totalBytes > MAX_TOTAL_IMAGE_BYTES) {
        return NextResponse.json(
          {
            error: `Total images size exceeds ${MAX_TOTAL_IMAGE_MB} MB.`,
          },
          { status: 400 }
        );
      }

      imageFiles = selectedFiles;

      // Optional image_url fields (not primary for our flow)
      const imageUrlEntries = form.getAll("image_url");
      const additionalUrls = imageUrlEntries.filter(
        (value): value is string =>
          typeof value === "string" && value.length > 0
      );
      if (additionalUrls.length > 0) {
        images = additionalUrls;
      }
    } else {
      const body: StreamRequest = await request.json();
      console.log("🚀 Agent streaming request:", body);
      console.log("🔍 Twitter ID from body:", body.twitter_id);
      console.log("🔍 Twitter ID from context:", body.context?.twitter_id);
      console.log("🔍 Full request body keys:", Object.keys(body));
      prompt = body.prompt;
      server_id = body.server_id;
      session_id = body.session_id;
      twitter_id = body.twitter_id;
      images = body.images;
      mode = body.mode;
      context = body.context;
      // No per-count limit for URLs; rely on upstream safeguards
    }

    console.log("🔑 Using User ID:", userId);
    console.log("🔐 Generated token for identifier:", tokenIdentifier);

    if (images && images.length > 0 && mode !== "agent") {
      return NextResponse.json(
        { error: "Images are only allowed in agent mode" },
        { status: 400 }
      );
    }
    if (images) {
      console.log("🖼️ Received image URLs for agent request:", images.length);
    }
    if (imageFiles && imageFiles.length > 0) {
      console.log(
        "🖼️ Received image Files for agent request:",
        imageFiles.length
      );
    }

    // Handle session management using centralized service
    const sessionResult = await SessionService.getOrCreateSession(
      session_id || null,
      "agent",
      userId,
      orgId
    );

    if (!sessionResult.success) {
      return NextResponse.json({ error: sessionResult.error }, { status: 500 });
    }

    const finalSessionId = sessionResult.sessionId!;
    const organization = sessionResult.organization!;

    console.log("📝 Final session ID:", finalSessionId);

    // Get social data to find the correct channel ID for Telegram and fid for Farcaster
    let telegram_channel_id = null;
    let farcaster_fid = null;
    try {
      const social = await Social.findOne({ orgId: organization.g_id });
      if (social?.social_id && Array.isArray(social.social_id)) {
        // Find Telegram connection
        const telegramConnection = social.social_id.find(
          (connection: any) => connection.platform?.toLowerCase() === "telegram"
        );
        if (telegramConnection) {
          telegram_channel_id = telegramConnection.server_id; // This is the Telegram channel ID (like -1003...)
          console.log("🔍 Found Telegram channel ID:", telegram_channel_id);
        }

        // Find Farcaster connection
        const farcasterConnection = social.social_id.find(
          (connection: any) =>
            connection.platform?.toLowerCase() === "farcaster"
        );
        if (farcasterConnection) {
          farcaster_fid = farcasterConnection.server_id; // This is the Farcaster fid
          console.log("🔍 Found Farcaster fid:", farcaster_fid);
        }
      }
    } catch (error) {
      console.error("Error fetching social data:", error);
    }

    // Create tool context with organization information
    const tool_context = {
      channel_id:
        context?.channel_id ||
        telegram_channel_id || // Use Telegram channel ID if available
        server_id ||
        `agent_channel_${organization.g_id}`,
      user_id: context?.user_id || organization.g_id,
      request_type: context?.request_type || "agent_streaming",
      server_id: server_id,
      priority: context?.priority || "high",
      streaming: true,
      twitter_id: twitter_id || context?.twitter_id,
      fid: farcaster_fid, // Add Farcaster fid to context
      ...context,
    };
    console.log("🔍 Final tool_context twitter_id:", tool_context.twitter_id);
    console.log("🔍 Final tool_context fid:", tool_context.fid);
    // Extract channel_id for convenience
    const channel_id = tool_context.channel_id;

    // Prepare request body for Grovio streaming API according to agentMode.md spec
    // Must include session_id and user_id as required fields
    const finalPrompt = `${prompt} server_id: ${server_id || ""} chat_id: ${
      channel_id || ""
    } Twitter_id: ${tool_context.twitter_id || ""} fid: ${
      tool_context.fid || ""
    }`;

    const requestBody = {
      prompt: finalPrompt,
      session_id: finalSessionId,
      user_id: userId,
      server_id: server_id,
      mode: "agent", // Explicit per api.md when using agent flow
      max_total_mb: MAX_TOTAL_IMAGE_MB,
      ...(tool_context.twitter_id
        ? { twitter_id: String(tool_context.twitter_id) }
        : {}),
      ...(images && images.length > 0 ? { images } : {}),
    };

    // Configure agent API URL for local testing vs production
    const agentApiUrl = process.env.AGENT_API_URL || "https://agents.grovio.ai";
    const streamingUrl = `${agentApiUrl}/stream`;

    console.log("📡 Streaming to Grovio Agents API:", {
      url: streamingUrl,
      body: requestBody,
    });

    // Create and return SSE stream following Google ADK patterns
    const stream = new ReadableStream({
      async start(controller) {
        let isControllerClosed = false;
        let sessionId = finalSessionId;
        let fullResponse = "";
        const HEARTBEAT_MS = 15000;
        let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

        const safeEnqueue = (data: Uint8Array) => {
          if (!isControllerClosed) {
            try {
              controller.enqueue(data);
            } catch (error) {
              console.error("❌ Error enqueueing data:", error);
              isControllerClosed = true;
            }
          }
        };

        const safeClose = () => {
          if (!isControllerClosed) {
            try {
              controller.close();
              isControllerClosed = true;
            } catch (error) {
              console.error("❌ Error closing controller:", error);
              isControllerClosed = true;
            }
          }
          if (heartbeatInterval) {
            clearInterval(heartbeatInterval);
            heartbeatInterval = null;
          }
        };

        const sendSSEMessage = (type: string, data: any) => {
          const message = {
            type,
            session_id: sessionId,
            timestamp: new Date().toISOString(),
            ...data,
          };
          safeEnqueue(
            new TextEncoder().encode(`data: ${JSON.stringify(message)}\n\n`)
          );
        };

        const sendError = (message: string, details?: string) => {
          console.error(`❌ Agent Streaming Error: ${message}`);
          sendSSEMessage("error", {
            error: message,
            details: details,
            step: "Error occurred",
          });
        };

        try {
          // 🚀 Step 1: Initializing
          // sendSSEMessage("progress", {
          //   step: "🚀 Initializing Agents_Grovio...",
          //   status: "starting",
          //   message: "Setting up agent communication",
          // });

          // Heartbeat to keep long-lived connections open while upstream computes
          heartbeatInterval = setInterval(() => {
            if (!isControllerClosed) {
              sendSSEMessage("progress", {
                heartbeat: true,
                timestamp: new Date().toISOString(),
              });
            }
          }, HEARTBEAT_MS);

          // await new Promise((resolve) => setTimeout(resolve, 20));

          // 🔍 Step 2: Analyzing request
          // sendSSEMessage("progress", {
          //   step: "🔍 Analyzing your request...",
          //   status: "analyzing",
          //   message: "Processing query and determining strategy",
          // });

          // await new Promise((resolve) => setTimeout(resolve, 30));

          // 🎯 Step 3: Agent strategy
          // sendSSEMessage("progress", {
          //   step: "🎯 Determining optimal agent strategy...",
          //   status: "planning",
          //   message: "Selecting best agents for your query",
          // });

          await new Promise((resolve) => setTimeout(resolve, 40));

          // Generate token for Grovio API authentication
          const tokenEncoder = new TokenEncoder(
            process.env.GID_SECRET_KEY || "default_secret_key_2024"
          );
          const tokenIdentifier = userId; // Always use userId for external API
          const token = tokenEncoder.encodeToken(tokenIdentifier, 3000000); // Long validity like Python example
          console.log("🔐 Generated token for User ID:", userId);
          console.log("🔐 Token identifier for external API:", tokenIdentifier);
          console.log("🎫 Token preview:", token);

          // Always forward to Agents API as multipart/form-data (works with and without image)
          const forwardForm = new FormData();
          forwardForm.append("prompt", finalPrompt);
          forwardForm.append("mode", "agent");
          forwardForm.append("session_id", finalSessionId);
          forwardForm.append("user_id", userId);
          if (server_id) forwardForm.append("server_id", server_id);
          if (tool_context.twitter_id)
            forwardForm.append("twitter_id", String(tool_context.twitter_id));

          if (imageFiles && imageFiles.length > 0) {
            forwardForm.append("max_total_mb", String(MAX_TOTAL_IMAGE_MB));
            imageFiles.forEach((file, index) => {
              const fileName = file?.name || `image-${index + 1}.jpg`;

              // Only send modern field to avoid duplicated binaries
              forwardForm.append("images", file, fileName);

              console.log("📦 Forward form image:", {
                index,
                name: fileName,
                type: (file as any)?.type,
                size: (file as any)?.size,
              });
            });
          }

          console.log("📡 Forwarding to Agents API as:", "multipart/form-data");
          const response = await fetch(streamingUrl, {
            method: "POST",
            headers: {
              // Don't set Content-Type for FormData
              Authorization: `Bearer ${token}`,
              Accept: "text/event-stream",
            },
            body: forwardForm,
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error("❌ Grovio Agent API error:", errorText);
            sendError(`Grovio Agent API error (${response.status})`, errorText);
            safeClose();
            return;
          }

          // 🧠 Step 4: Routing to agent
          // sendSSEMessage("progress", {
          //   step: "🧠 Routing to Strategic Planner...",
          //   status: "routing",
          //   message: "Connecting to specialized agents",
          // });

          // await new Promise((resolve) => setTimeout(resolve, 20));

          // ⚡ Step 5: Multi-agent processing
          // sendSSEMessage("progress", {
          //   step: "⚡ Executing multi-agent analysis...",
          //   status: "processing",
          //   message: "Agents are collaborating on your request",
          // });

          // await new Promise((resolve) => setTimeout(resolve, 30));

          // Check if response has a body for streaming
          if (!response.body) {
            sendError("No response body received from Grovio API");
            safeClose();
            return;
          }

          // Process the streaming response from Grovio
          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let hasStartedContent = false;

          while (true) {
            if (isControllerClosed) break;

            try {
              const { done, value } = await reader.read();

              if (done) break;

              const chunk = decoder.decode(value, { stream: true });
              buffer += chunk;

              // Process complete SSE messages
              const lines = buffer.split("\n");
              buffer = lines.pop() || "";

              for (const line of lines) {
                if (line.startsWith("data: ")) {
                  const dataStr = line.substring(6);
                  if (dataStr.trim() === "" || dataStr.trim() === "[DONE]")
                    continue;

                  try {
                    const data = JSON.parse(dataStr);

                    if (data.type === "error") {
                      sendError(
                        data.error || "Agent processing error",
                        data.details
                      );
                      return;
                    } else if (
                      data.type === "log" ||
                      data.type === "agent_processing" ||
                      data.type === "processing"
                    ) {
                      sendSSEMessage(data.type, {
                        message: data.message || "",
                        agent_used: data.agent_used,
                      });
                      await new Promise((resolve) =>
                        setTimeout(resolve, STREAM_DELAY_MS)
                      );
                    } else if (data.content || data.delta || data.response) {
                      // Stream content character by character for smooth delivery
                      const content =
                        data.content || data.delta || data.response;

                      if (typeof content === "string") {
                        // Accumulate the full response
                        fullResponse += content;

                        for (let i = 0; i < content.length; i++) {
                          if (isControllerClosed) break;

                          const char = content[i];
                          sendSSEMessage("chunk", {
                            content: char,
                            delta: char,
                            position: i,
                            agent_used: data.agent_used,
                            processing_time: data.processing_time,
                          });

                          await new Promise((resolve) =>
                            setTimeout(resolve, STREAM_DELAY_MS)
                          );
                        }
                      }
                    }
                  } catch (parseError) {
                    console.error("Parse error:", parseError);
                    // If it's not JSON, treat as plain text content
                    if (dataStr.trim() && dataStr.trim() !== "[DONE]") {
                      // Accumulate the full response
                      fullResponse += dataStr;

                      for (let i = 0; i < dataStr.length; i++) {
                        if (isControllerClosed) break;

                        const char = dataStr[i];
                        sendSSEMessage("chunk", {
                          content: char,
                          delta: char,
                          position: i,
                        });

                        await new Promise((resolve) =>
                          setTimeout(resolve, STREAM_DELAY_MS)
                        );
                      }
                    }
                  }
                }
              }
            } catch (error) {
              sendError(`Error reading from Grovio stream: ${error}`);
              break;
            }
          }

          // Save messages to database when stream completes
          try {
            const result = await SessionService.saveMessages({
              sessionId: finalSessionId,
              userId: userId,
              userQuery: prompt || "",
              aiResponse: fullResponse,
              mode: "agent",
              model: "grovio-agent",
              provider: "grovio",
              metadata: {
                context,
                server_id,
                imagesCount:
                  (images ? images.length : 0) +
                  (imageFiles ? imageFiles.length : 0),
                ...(images && images.length > 0 ? { images } : {}),
                ...(imageFiles && imageFiles.length > 0
                  ? {
                      image_file_names: imageFiles.map(
                        (file, index) => file.name || `image-${index + 1}.jpg`
                      ),
                    }
                  : {}),
              },
            });

            if (!result.success) {
              console.error("Failed to save messages:", result.error);
            }
          } catch (dbError) {
            console.error("Error saving agent messages to database:", dbError);
          }

          // 🎉 Final completion
          sendSSEMessage("done", {
            step: "🎉 Analysis complete!",
            status: "completed",
            message: "Agent response delivered successfully",
            session_id: sessionId,
          });

          safeClose();
        } catch (error) {
          sendError(`Error during Agent API call: ${error}`);
          safeClose();
        }
      },
    });

    // Return the streaming response with proper SSE headers
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "X-Accel-Buffering": "no", // Disable Nginx buffering
      },
    });
  } catch (error) {
    console.error("❌ Agent Streaming API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process agent streaming request",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

// Test endpoint without authentication
export async function GET() {
  return NextResponse.json({
    status: "healthy",
    message: "Agent Streaming API is ready",
    timestamp: new Date().toISOString(),
    endpoints: {
      stream: "POST /api/stream",
      test: "GET /api/stream/test",
    },
  });
}
