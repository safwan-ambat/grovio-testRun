import { useState, useCallback } from "react";

export interface ChatSession {
  session_id: string;
  created_at: string;
  last_active: string;
  query_count: number;
  response_count: number;
  system_count: number;
  total_messages: number;
  first_query: string | null;
  title: string;
  mode: string;
  ai_model: string;
}
//

export interface SessionMessage {
  message_id: string;
  session_id: string;
  g_id: string;
  message_type: "user_query" | "ai_response" | "system";
  content: string;
  timestamp: string;
  metadata: any;
  response_metadata?: {
    model?: string;
    provider?: string;
    processing_time?: number;
    format_type?: string;
    query_length?: number;
    response_length?: number;
  };
}

export const useSessionManager = () => {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [currentSessionId, setCurrentSessionId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [creatingSession, setCreatingSession] = useState<string | null>(null); // Track session creation by mode

  // Create a new session with mode support and duplicate prevention
  const createNewSession = useCallback(
    async (mode: "chat" | "agent" = "chat"): Promise<string | null> => {
      // Prevent duplicate session creation for the same mode
      if (creatingSession === mode) {
        console.log(`⏳ Session creation for ${mode} already in progress`);
        return null;
      }

      try {
        setIsLoading(true);
        setCreatingSession(mode);

        const endpoint =
          mode === "agent"
            ? "/api/agent/grovio/new-session"
            : "/api/chat/grovio/new-session";

        const response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
        });

        if (!response.ok) {
          throw new Error(`Failed to create new ${mode} session`);
        }

        const data = await response.json();

        if (data.success) {
          console.log(`New ${mode} session created:`, data.session_id);
          return data.session_id;
        } else {
          throw new Error(data.error || `Failed to create ${mode} session`);
        }
      } catch (error) {
        console.error(`Error creating new ${mode} session:`, error);
        return null;
      } finally {
        setIsLoading(false);
        setCreatingSession(null);
      }
    },
    [creatingSession]
  );

  // Load user sessions with mode filter support
  const loadUserSessions = useCallback(
    async (mode?: "chat" | "agent"): Promise<ChatSession[]> => {
      try {
        setIsLoading(true);
        console.log(
          "📡 Loading user sessions...",
          mode ? `(mode: ${mode})` : "(all modes)"
        );

        const params = mode ? `?mode=${mode}` : "";
        const response = await fetch(
          `/api/chat/grovio/user-sessions${params}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        console.log("📡 Response status:", response.status);

        if (!response.ok) {
          const errorText = await response.text();
          console.error("❌ API Error:", response.status, errorText);
          throw new Error(
            `Failed to load user sessions: ${response.status} ${errorText}`
          );
        }

        const data = await response.json();
        console.log("📡 Response data:", data);

        if (data.success) {
          console.log("✅ Loaded sessions:", data.sessions.length);

          // Remove duplicate sessions with same first_query and timestamp close together
          const deduplicatedSessions = data.sessions.reduce(
            (acc: ChatSession[], session: ChatSession) => {
              const isDuplicate = acc.some((existing) => {
                const timeDiff = Math.abs(
                  new Date(existing.created_at).getTime() -
                    new Date(session.created_at).getTime()
                );
                const sameQuery =
                  existing.first_query &&
                  session.first_query &&
                  existing.first_query.trim() === session.first_query.trim();
                const sameMode = existing.mode === session.mode;

                // Consider it a duplicate if same query, same mode, and created within 10 seconds
                return sameQuery && sameMode && timeDiff < 10000;
              });

              if (!isDuplicate) {
                acc.push(session);
              } else {
                console.log(
                  "🧹 Filtered duplicate session:",
                  session.session_id
                );
              }

              return acc;
            },
            []
          );

          setSessions(deduplicatedSessions);
          return deduplicatedSessions;
        } else {
          throw new Error(data.error || "Failed to load sessions");
        }
      } catch (error) {
        console.error("❌ Error loading user sessions:", error);
        // Set empty sessions array so the app doesn't break
        setSessions([]);
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Load chat history for a session
  const loadChatHistory = useCallback(
    async (
      sessionId: string,
      limit: number = 50,
      offset: number = 0
    ): Promise<SessionMessage[]> => {
      try {
        setIsLoading(true);

        const params = new URLSearchParams({
          limit: limit.toString(),
          offset: offset.toString(),
        });

        const normalizeConversationResponse = (data: any): SessionMessage[] => {
          if (!data) return [];

          const conversations = Array.isArray(data.conversations)
            ? data.conversations
            : [];
          if (conversations.length === 0) {
            return [];
          }

          const normalized: SessionMessage[] = [];
          const responseUserId =
            typeof data.user_id === "string" ? data.user_id : "";

          conversations.forEach((turn: any, index: number) => {
            if (!turn) return;

            const baseTimestamp = turn.timestamp
              ? new Date(turn.timestamp).getTime()
              : Date.now() + index * 200;
            const userTimestamp = new Date(baseTimestamp).toISOString();
            const aiTimestamp = new Date(baseTimestamp + 100).toISOString();

            if (turn.user) {
              const userMetadata: Record<string, unknown> = {
                turn_index: index,
              };

              if (turn.image) {
                userMetadata.image = turn.image;
              }
              if (Array.isArray(turn.images) && turn.images.length > 0) {
                userMetadata.images = turn.images;
              }
              if (turn.attachments) {
                userMetadata.attachments = turn.attachments;
              }

              normalized.push({
                message_id: `${sessionId}_user_${index}`,
                session_id: sessionId,
                g_id: responseUserId,
                message_type: "user_query",
                content: String(turn.user),
                timestamp: userTimestamp,
                metadata: userMetadata,
              });
            }

            if (turn.ai) {
              const aiMetadata: Record<string, unknown> = {
                turn_index: index,
              };

              if (turn.ai_metadata) {
                Object.assign(aiMetadata, turn.ai_metadata);
              }

              normalized.push({
                message_id: `${sessionId}_ai_${index}`,
                session_id: sessionId,
                g_id: responseUserId,
                message_type: "ai_response",
                content: String(turn.ai),
                timestamp: aiTimestamp,
                metadata: aiMetadata,
              });
            }
          });

          return normalized;
        };

        // Attempt to load from conversation endpoint (supports multiple images)
        try {
          const conversationResponse = await fetch(
            `/api/chat/grovio/conversation/${sessionId}?${params}`,
            {
              method: "GET",
              headers: {
                "Content-Type": "application/json",
              },
            }
          );

          if (conversationResponse.ok) {
            const conversationData = await conversationResponse.json();
            if (conversationData?.success) {
              const normalized =
                normalizeConversationResponse(conversationData);
              if (normalized.length > 0) {
                return normalized;
              }
            }
          } else {
            console.warn(
              "Conversation endpoint returned status",
              conversationResponse.status
            );
          }
        } catch (conversationError) {
          console.error(
            "Error loading conversation endpoint:",
            conversationError
          );
        }

        // Fallback to legacy chat history API
        const response = await fetch(
          `/api/chat/grovio/chat-history/${sessionId}?${params}`,
          {
            method: "GET",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to load chat history");
        }

        const data = await response.json();

        if (data.success) {
          return data.messages;
        } else {
          throw new Error(data.error || "Failed to load chat history");
        }
      } catch (error) {
        console.error("Error loading chat history:", error);
        return [];
      } finally {
        setIsLoading(false);
      }
    },
    []
  );

  // Delete a session
  const deleteSession = useCallback(
    async (sessionId: string): Promise<boolean> => {
      try {
        setIsLoading(true);

        const response = await fetch(
          `/api/chat/grovio/chat-history/${sessionId}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
          }
        );

        if (!response.ok) {
          throw new Error("Failed to delete session");
        }

        const data = await response.json();

        if (data.success) {
          // Remove from local sessions state
          setSessions((prev) => prev.filter((s) => s.session_id !== sessionId));

          // Clear current session if it was deleted
          if (currentSessionId === sessionId) {
            setCurrentSessionId(null);
          }

          return true;
        } else {
          throw new Error(data.error || "Failed to delete session");
        }
      } catch (error) {
        console.error("Error deleting session:", error);
        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [currentSessionId]
  );

  // Set current session
  const setCurrentSession = useCallback((sessionId: string | null) => {
    setCurrentSessionId(sessionId);
  }, []);

  return {
    sessions,
    currentSessionId,
    isLoading,
    createNewSession,
    loadUserSessions,
    loadChatHistory,
    deleteSession,
    setCurrentSession,
    setSessions,
  };
};
