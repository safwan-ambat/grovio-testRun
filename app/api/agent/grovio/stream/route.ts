import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import TokenEncoder from "../../../moderation/token";

// Use the standardized TokenEncoder from moderation/token

interface StreamRequest {
  prompt: string;
  server_id?: string;
  mode?: string;
  images?: string[];
  context?: {
    channel_id?: string;
    user_id?: string;
    request_type?: string;
    [key: string]: any;
  };
}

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
 * const eventSource = new EventSource('/api/agent/grovio/stream', {
 *     method: 'POST',
 *     headers: { 'Authorization': 'Bearer YOUR_TOKEN' },
 *     body: JSON.stringify({ prompt: "Analyze my server" })
 * });
 *
 * eventSource.onmessage = function(event) {
 *     const data = JSON.parse(event.data);
 *     console.log(data.type, data.step || data.content);
 * };
 * ```
 */
export async function POST(request: NextRequest) {
  try {
    const STREAM_DELAY_MS = 50; // Faster streaming for better UX

    // Get the current user from Clerk (token verification)
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Generate a new token for this request using userId
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity
    const token = encoder.encodeToken(userId, validitySeconds);

    const body: StreamRequest = await request.json();
    console.log("Agent streaming request:", body);
    console.log("Using User ID:", userId);

    const { prompt, server_id, context, images, mode } = body;

    if (images && images.length > 0 && mode !== "agent") {
      return NextResponse.json(
        { error: "Images are only allowed in agent mode" },
        { status: 400 }
      );
    }

    // Create tool context with user information
    const tool_context = {
      channel_id: context?.channel_id || server_id || `agent_channel_${userId}`,
      user_id: context?.user_id || userId,
      request_type: context?.request_type || "agent_chat",
      server_id: server_id,
      ...context,
    };
    // Extract channel_id for easy reference
    const channel_id = tool_context.channel_id;

    // Prepare request body for agent streaming API, embedding identifiers
    // directly into the prompt for downstream processing.
    const requestBody = {
      prompt: `${prompt} server_id: ${server_id || ""} channel_id: ${
        channel_id || ""
      }`,
      context: tool_context,
      ...(images && images.length > 0 ? { images } : {}),
    };

    console.log("Agent Streaming - Sending to Grovio API:", {
      url: "https://agents.grovio.ai/chat",
      body: requestBody,
    });

    // Create and return SSE stream
    const stream = new ReadableStream({
      async start(controller) {
        let isControllerClosed = false;
        const HEARTBEAT_MS = 15000;
        let heartbeatInterval: ReturnType<typeof setInterval> | null = null;

        const safeEnqueue = (data: Uint8Array) => {
          if (!isControllerClosed) {
            try {
              controller.enqueue(data);
            } catch (error) {
              console.error("Error enqueueing data:", error);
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
              console.error("Error closing controller:", error);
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
            timestamp: new Date().toISOString(),
            ...data,
          };
          safeEnqueue(
            new TextEncoder().encode(`data: ${JSON.stringify(message)}\n\n`)
          );
        };

        const sendError = (message: string, details?: string) => {
          console.error(`Agent Streaming Error: ${message}`);
          sendSSEMessage("error", {
            error: message,
            details: details,
          });
        };

        try {
          // Heartbeat to keep the connection open while the agent computes
          heartbeatInterval = setInterval(() => {
            if (!isControllerClosed) {
              sendSSEMessage("progress", {
                heartbeat: true,
                timestamp: new Date().toISOString(),
              });
            }
          }, HEARTBEAT_MS);

          // Send start event
          sendSSEMessage("start", {
            message: "Starting agent processing...",
            step: "Initializing",
          });

          // Call the agent endpoint
          const response = await fetch("https://agents.grovio.ai/chat", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
            body: JSON.stringify(requestBody),
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error("Grovio Agent API error:", errorText);
            sendError(`Grovio Agent API error (${response.status})`, errorText);
            safeClose();
            return;
          }

          // Get the response as JSON since the agent API returns JSON, not streaming
          const responseData: AgentResponse = await response.json();
          console.log("Agent API response:", responseData);

          if (!responseData.success) {
            sendError(responseData.error || "Agent processing failed");
            safeClose();
            return;
          }

          // Send processing event with agent info
          sendSSEMessage("processing", {
            message: "Agent processing complete",
            step: "Streaming response",
            agent_used: responseData.agent_used,
            processing_time: responseData.processing_time,
          });

          // Stream the response content with smooth word-by-word delivery to preserve formatting
          if (responseData.response) {
            const responseText = responseData.response;
            // Split content in markdown-safe chunks
            // Split only on paragraph breaks and before headers to preserve structure
            const chunks = responseText.split(/(\n\n+|\n(?=#{1,6}\s))/);

            for (let i = 0; i < chunks.length; i++) {
              if (isControllerClosed) break;

              const chunk = chunks[i];
              // Don't stream empty chunks
              if (!chunk) continue;

              sendSSEMessage("chunk", {
                content: chunk,
                delta: chunk,
                position: i,
                total: chunks.length,
                agent_used: responseData.agent_used,
                processing_time: responseData.processing_time,
              });

              // Add delay between chunks for smooth streaming
              await new Promise((resolve) =>
                setTimeout(resolve, STREAM_DELAY_MS)
              );
            }

            // Send completion event
            sendSSEMessage("done", {
              message: "Agent response complete",
              step: "Finished",
              agent_used: responseData.agent_used,
              processing_time: responseData.processing_time,
              total_chunks: chunks.length,
              total_characters: responseText.length,
            });
          } else {
            sendError("No response content received from agent");
          }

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
    console.error("Agent Streaming API error:", error);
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
