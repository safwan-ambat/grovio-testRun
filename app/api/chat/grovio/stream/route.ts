import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import ChatSession from "@/app/database/models/ChatSession";
import ChatMessage from "@/app/database/models/ChatMessage";
import dbConnect from "@/app/database";
import { v4 as uuidv4 } from "uuid";
import { SessionService } from "@/lib/services/SessionService";
import TokenEncoder from "../../../moderation/token";

// Use the standardized TokenEncoder from moderation/token

// Note: saveMessagesToDatabase function removed - now using centralized SessionService.saveMessages()

export async function POST(request: NextRequest) {
  try {
    const STREAM_DELAY_MS = 100; // Adjust this value to control the speed (e.g., 50ms for a slight delay)

    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Find organization for external API token (needed for backward compatibility)
    let organization = null;
    try {
      organization = await Organization.findOne({ externalOrgId: orgId });
    } catch (error) {
      console.log("Organization lookup failed, using userId for token");
    }

    // Generate a new token for external API calls
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const validitySeconds = 3600; // 1 hour validity

    // For external APIs, use g_id if available, otherwise fallback to userId
    const tokenIdentifier = userId; // Always use userId for external API
    const token = encoder.encodeToken(tokenIdentifier, validitySeconds);

    const body = await request.json();
    console.log("Streaming request:", body);
    console.log("Using User ID:", userId);
    console.log("Token identifier for external API:", tokenIdentifier);
    console.log("Generated new token for streaming");
    console.log("🔑 VioMode token:", token);

    const {
      prompt,
      mode,
      model,
      provider,
      enable_web_search,
      session_id,
      enable_memory,
    } = body;

    // Ensure we have a valid chat session using centralized session management
    const sessionResult = await SessionService.getOrCreateSession(
      session_id || null,
      "chat",
      userId,
      orgId
    );

    if (!sessionResult.success) {
      return NextResponse.json({ error: sessionResult.error }, { status: 500 });
    }

    const finalSessionId = sessionResult.sessionId!;

    // Prepare request body for streaming API
    const requestBody =
      mode === "agent"
        ? {
            prompt: prompt,
            session_id: finalSessionId,
            user_id: userId,
            context: {
              channel_id: finalSessionId,
              user_id: userId,
              request_type: "chat",
            },
          }
        : {
            query: prompt,
            model: model || "gpt-4o",
            provider: provider || "openai",
            enable_web_search: true,
            session_id: finalSessionId,
          };

    // Determine the appropriate URL based on mode
    const agentApiUrl = process.env.AGENT_API_URL || "https://agents.grovio.ai";
    const streamingUrl =
      mode === "agent"
        ? `${agentApiUrl}/chat`
        : "https://agents.grovio.ai/chat_bot/chatmode";

    console.log("Streaming Mode - Sending to Grovio API:", {
      url: streamingUrl,
      body: requestBody,
    });

    // Create a ReadableStream that will handle the SSE response
    const stream = new ReadableStream({
      async start(controller) {
        let isControllerClosed = false;
        let fullResponse = "";
        let isFirstMessage = true;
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

        const sendError = (message: string) => {
          console.error(`Streaming Error: ${message}`);
          const errorPayload = {
            type: "error",
            error: message || "Unknown error",
            timestamp: new Date().toISOString(),
          };
          safeEnqueue(
            new TextEncoder().encode(
              `data: ${JSON.stringify(errorPayload)}\n\n`
            )
          );
        };

        try {
          // Heartbeat to keep long-lived connections open through proxies
          heartbeatInterval = setInterval(() => {
            if (!isControllerClosed) {
              const heartbeat = {
                type: "progress",
                heartbeat: true,
                timestamp: new Date().toISOString(),
              };
              safeEnqueue(
                new TextEncoder().encode(
                  `data: ${JSON.stringify(heartbeat)}\n\n`
                )
              );
            }
          }, HEARTBEAT_MS);

          // Call the streaming endpoint
          const response = await fetch(streamingUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
              Accept:
                mode === "agent" ? "application/json" : "text/event-stream",
            },
            body: JSON.stringify(requestBody),
          });

          if (!response.ok) {
            const errorText = await response.text();
            console.error("Grovio Streaming API error:", errorText);

            const errorData = {
              type: "error",
              error: `Grovio API error (${response.status}): ${errorText}`,
              timestamp: new Date().toISOString(),
            };

            safeEnqueue(
              new TextEncoder().encode(`data: ${JSON.stringify(errorData)}\n\n`)
            );
            safeClose();
            return;
          }

          // Check if response is actually streaming
          if (!response.body) {
            const errorData = {
              type: "error",
              error: "No response body",
              timestamp: new Date().toISOString(),
            };
            safeEnqueue(
              new TextEncoder().encode(`data: ${JSON.stringify(errorData)}\n\n`)
            );
            safeClose();
            return;
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          const processStream = async () => {
            while (true) {
              if (isControllerClosed) {
                console.log("Controller closed, stopping stream processing");
                break;
              }
              try {
                const { done, value } = await reader.read();

                if (done) {
                  if (buffer.trim()) {
                    safeEnqueue(new TextEncoder().encode(buffer));
                  }
                  break;
                }

                buffer += decoder.decode(value, { stream: true });

                let newlineIndex;
                while ((newlineIndex = buffer.indexOf("\n")) !== -1) {
                  const line = buffer.slice(0, newlineIndex).trim();
                  buffer = buffer.slice(newlineIndex + 1);

                  if (line) {
                    // Check if this is a data: line with JSON
                    if (line.startsWith("data: ")) {
                      const dataStr = line.substring(6).trim();

                      if (dataStr === "[DONE]") {
                        safeEnqueue(
                          new TextEncoder().encode(
                            `data: ${JSON.stringify({ type: "done" })}\n\n`
                          )
                        );
                        continue;
                      }

                      try {
                        const data = JSON.parse(dataStr);

                        // Handle different message types
                        if (data.type === "start") {
                          safeEnqueue(
                            new TextEncoder().encode(
                              `data: ${JSON.stringify({ type: "start" })}\n\n`
                            )
                          );
                          continue;
                        }

                        if (data.type === "done") {
                          safeEnqueue(
                            new TextEncoder().encode(
                              `data: ${JSON.stringify({ type: "done" })}\n\n`
                            )
                          );
                          continue;
                        }

                        // Extract content from different possible formats
                        let actualContent =
                          data.content || data.delta || data.response || "";

                        if (
                          actualContent &&
                          typeof actualContent === "string"
                        ) {
                          // Accumulate the full response
                          fullResponse += actualContent;

                          // Send the content in the proper SSE format
                          const streamMessage = {
                            type: "chunk",
                            content: actualContent,
                          };

                          const streamLine = `data: ${JSON.stringify(
                            streamMessage
                          )}\n\n`;
                          safeEnqueue(new TextEncoder().encode(streamLine));

                          // Add delay for smoother streaming
                          await new Promise((resolve) =>
                            setTimeout(resolve, STREAM_DELAY_MS / 2)
                          );
                          continue;
                        }
                      } catch (parseError) {
                        // If not JSON, treat as plain text content
                        if (dataStr.trim()) {
                          const streamMessage = {
                            type: "chunk",
                            content: dataStr,
                          };
                          const streamLine = `data: ${JSON.stringify(
                            streamMessage
                          )}\n\n`;
                          safeEnqueue(new TextEncoder().encode(streamLine));
                        }
                      }
                    } else {
                      // For non-data lines, treat as direct content
                      if (line.trim()) {
                        const streamMessage = {
                          type: "chunk",
                          content: line,
                        };
                        const streamLine = `data: ${JSON.stringify(
                          streamMessage
                        )}\n\n`;
                        safeEnqueue(new TextEncoder().encode(streamLine));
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
                userQuery: prompt,
                aiResponse: fullResponse,
                mode: mode || "chat",
                model: model || "gpt-4o-mini",
                provider: provider || "openai",
                metadata: { enable_web_search, enable_memory },
              });

              if (!result.success) {
                console.error("Failed to save messages:", result.error);
              }
            } catch (dbError) {
              console.error("Error saving messages to database:", dbError);
            }

            safeClose();
          };

          processStream();
        } catch (error) {
          sendError(`Error during Grovio API call: ${error}`);
          safeClose();
        }
      },
    });

    // Return the streaming response
    return new Response(stream, {
      headers: {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache, no-transform",
        Connection: "keep-alive",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Allow-Methods": "POST, GET, OPTIONS",
        "Access-Control-Allow-Headers": "Content-Type, Authorization",
        "X-Accel-Buffering": "no",
      },
    });
  } catch (error) {
    console.error("Streaming API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process streaming request",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
