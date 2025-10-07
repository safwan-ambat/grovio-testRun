import { v4 as uuidv4 } from "uuid";
import dbConnect from "@/app/database";
import ChatSession from "@/app/database/models/ChatSession";
import ChatMessage from "@/app/database/models/ChatMessage";
import Organization from "@/app/database/models/Organization";
import { auth } from "@clerk/nextjs/server";

export interface SessionCreateRequest {
  mode: "chat" | "agent";
  userId: string;
  orgId: string;
  metadata?: Record<string, any>;
}

export interface SessionValidationResult {
  isValid: boolean;
  session?: any;
  organization?: any;
  error?: string;
}

export interface MessageSaveRequest {
  sessionId: string;
  userId: string;
  userQuery: string;
  aiResponse: string;
  mode: "chat" | "agent";
  model: string;
  provider?: string;
  metadata?: Record<string, any>;
}

export class SessionService {
  /**
   * Validate user authentication and get organization
   */
  static async validateUserAndOrg(
    userId?: string,
    orgId?: string
  ): Promise<{
    isValid: boolean;
    organization?: any;
    error?: string;
  }> {
    try {
      // If not provided, get from auth
      if (!userId || !orgId) {
        const authResult = await auth();
        userId = authResult.userId || userId;
        orgId = authResult.orgId || orgId;
      }

      if (!userId) {
        return { isValid: false, error: "Unauthorized - no user ID" };
      }

      await dbConnect();

      // Find organization by external org ID
      const organization = await Organization.findOne({ externalOrgId: orgId });

      if (!organization || !organization.g_id) {
        return {
          isValid: false,
          error: "Organization not found or G_ID not available",
        };
      }

      return { isValid: true, organization };
    } catch (error) {
      console.error("Error validating user and organization:", error);
      return { isValid: false, error: "Authentication validation failed" };
    }
  }

  /**
   * Create a new session with unified logic for both chat and agent modes
   */
  static async createSession({
    mode,
    userId,
    orgId,
    metadata = {},
  }: SessionCreateRequest): Promise<{
    success: boolean;
    sessionId?: string;
    session?: any;
    error?: string;
  }> {
    try {
      // Validate user and organization
      const validation = await this.validateUserAndOrg(userId, orgId);
      if (!validation.isValid) {
        return { success: false, error: validation.error };
      }

      const { organization } = validation;

      // Generate session ID with mode prefix
      const sessionId =
        mode === "agent" ? `agent_${uuidv4()}` : `session_${uuidv4()}`;

      // Determine AI model based on mode
      const aiModel = mode === "agent" ? "grovio-agent" : "gpt-4o-mini";

      // Create session document
      const sessionData = {
        session_id: sessionId,
        user_id: userId,
        created_at: new Date(),
        last_activity: new Date(),
        total_messages: 0,
        user_messages: 0,
        ai_responses: 0,
        system_messages: 0,
        conversation_turns: 0,
        mode,
        ai_model: aiModel,
        is_active: true,
        ...metadata, // Allow additional metadata
      };

      const session = new ChatSession(sessionData);
      await session.save();

      console.log(
        `✅ New ${mode} session created: ${sessionId} for User ID: ${userId}`
      );

      return {
        success: true,
        sessionId,
        session: {
          session_id: sessionId,
          g_id: organization.g_id,
          created_at: session.created_at,
          mode,
          ai_model: aiModel,
        },
      };
    } catch (error) {
      console.error(`Error creating ${mode} session:`, error);
      return {
        success: false,
        error: `Failed to create ${mode} session: ${
          error instanceof Error ? error.message : String(error)
        }`,
      };
    }
  }

  /**
   * Validate that a session exists and user has access
   */
  static async validateSession(
    sessionId: string,
    userId?: string,
    orgId?: string
  ): Promise<SessionValidationResult> {
    try {
      // Validate user and organization
      const validation = await this.validateUserAndOrg(userId, orgId);
      if (!validation.isValid) {
        return { isValid: false, error: validation.error };
      }

      const { organization } = validation;

      // Find session
      const session = await ChatSession.findOne({
        session_id: sessionId,
        user_id: userId,
        is_active: true,
      });

      if (!session) {
        return {
          isValid: false,
          error: "Session not found or access denied",
        };
      }

      return {
        isValid: true,
        session,
        organization,
      };
    } catch (error) {
      console.error("Error validating session:", error);
      return { isValid: false, error: "Session validation failed" };
    }
  }

  /**
   * Get or create session - validates existing or creates new one
   */
  static async getOrCreateSession(
    sessionId: string | null,
    mode: "chat" | "agent",
    userId?: string,
    orgId?: string
  ): Promise<{
    success: boolean;
    sessionId?: string;
    session?: any;
    organization?: any;
    error?: string;
  }> {
    try {
      // Validate user and organization first
      const validation = await this.validateUserAndOrg(userId, orgId);
      if (!validation.isValid) {
        return { success: false, error: validation.error };
      }

      const { organization } = validation;

      if (!sessionId) {
        // Create new session
        const result = await this.createSession({
          mode,
          userId: userId!,
          orgId: orgId!,
        });

        if (result.success) {
          return {
            success: true,
            sessionId: result.sessionId,
            session: result.session,
            organization,
          };
        } else {
          return { success: false, error: result.error };
        }
      } else {
        // Validate existing session
        const sessionValidation = await this.validateSession(
          sessionId,
          userId,
          orgId
        );

        if (sessionValidation.isValid) {
          return {
            success: true,
            sessionId,
            session: sessionValidation.session,
            organization,
          };
        } else {
          // Session invalid, create new one
          console.warn(`⚠️ Invalid session ${sessionId}, creating new one`);
          const result = await this.createSession({
            mode,
            userId: userId!,
            orgId: orgId!,
          });

          if (result.success) {
            return {
              success: true,
              sessionId: result.sessionId,
              session: result.session,
              organization,
            };
          } else {
            return { success: false, error: result.error };
          }
        }
      }
    } catch (error) {
      console.error("Error in getOrCreateSession:", error);
      return { success: false, error: "Session management failed" };
    }
  }

  /**
   * Save messages to database with atomic transaction
   */
  static async saveMessages({
    sessionId,
    userId,
    userQuery,
    aiResponse,
    mode,
    model,
    provider = "grovio",
    metadata = {},
  }: MessageSaveRequest): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      await dbConnect();

      // Start transaction for atomic operations
      const session = await ChatSession.startSession();
      session.startTransaction();

      try {
        // Find and update session
        let chatSession = await ChatSession.findOne({
          session_id: sessionId,
          user_id: userId,
        }).session(session);

        if (!chatSession) {
          // Create session if it doesn't exist
          chatSession = new ChatSession({
            session_id: sessionId,
            user_id: userId,
            mode: mode || "chat",
            ai_model: model,
            first_query:
              userQuery.length > 100
                ? userQuery.slice(0, 100) + "..."
                : userQuery,
            title:
              userQuery.length > 50
                ? userQuery.slice(0, 50) + "..."
                : userQuery,
          });
        }

        // Update session statistics
        chatSession.last_activity = new Date();
        chatSession.total_messages += 2; // user query + ai response
        chatSession.user_messages += 1;
        chatSession.ai_responses += 1;
        chatSession.conversation_turns += 1;

        await chatSession.save({ session });

        // Create message documents with proper timestamp ordering
        const baseTimestamp = Date.now();
        const userTimestamp = new Date(baseTimestamp);
        const aiTimestamp = new Date(baseTimestamp + 100); // Add 100ms gap to ensure proper ordering

        // Generate unique IDs with timestamp prefix to ensure ordering
        const timestampPrefix = baseTimestamp.toString();
        const userMessage = new ChatMessage({
          message_id: `${timestampPrefix}_user_${uuidv4()}`,
          session_id: sessionId,
          user_id: userId,
          message_type: "user_query",
          content: userQuery,
          timestamp: userTimestamp,
          metadata: { mode, model, ...metadata, order: 1 },
        });

        const aiMessage = new ChatMessage({
          message_id: `${timestampPrefix}_ai_${uuidv4()}`,
          session_id: sessionId,
          user_id: userId,
          message_type: "ai_response",
          content: aiResponse,
          timestamp: aiTimestamp,
          metadata: { mode, ...metadata, order: 2 },
          response_metadata: {
            model,
            provider,
            query_length: userQuery.length,
            response_length: aiResponse.length,
          },
        });

        // Save messages in order to ensure proper sequencing
        await userMessage.save({ session });
        // Small delay to ensure timestamp difference is preserved in database
        await new Promise((resolve) => setTimeout(resolve, 10));
        await aiMessage.save({ session });

        // Commit transaction
        await session.commitTransaction();

        console.log(
          `✅ Saved messages for session ${sessionId} (${mode} mode)`
        );
        return { success: true };
      } catch (transactionError) {
        // Rollback on error
        await session.abortTransaction();
        throw transactionError;
      } finally {
        await session.endSession();
      }
    } catch (error) {
      console.error("Error saving messages:", error);
      return {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      };
    }
  }

  /**
   * Get user sessions with optimized aggregation
   */
  static async getUserSessions(
    userId: string,
    orgId: string,
    options: {
      mode?: "chat" | "agent";
      limit?: number;
      activeDays?: number;
    } = {}
  ): Promise<{
    success: boolean;
    sessions?: any[];
    error?: string;
  }> {
    try {
      await dbConnect();

      const { mode, limit = 20, activeDays = 30 } = options;

      // Calculate date threshold
      const activeThreshold = new Date();
      activeThreshold.setDate(activeThreshold.getDate() - activeDays);

      // Build aggregation pipeline for optimized queries - filter by userId directly
      const pipeline: any[] = [
        {
          $match: {
            user_id: userId,
            last_activity: { $gte: activeThreshold },
            is_active: true,
            ...(mode && { mode }),
          },
        },
        {
          $sort: { last_activity: -1 },
        },
        {
          $limit: limit,
        },
        {
          $lookup: {
            from: "chat_messages",
            let: { sessionId: "$session_id", userId: "$user_id" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$session_id", "$$sessionId"] },
                      { $eq: ["$user_id", "$$userId"] },
                      { $eq: ["$message_type", "user_query"] },
                    ],
                  },
                },
              },
              { $sort: { timestamp: 1 } },
              { $limit: 1 },
            ],
            as: "firstMessage",
          },
        },
        {
          $addFields: {
            first_query: {
              $arrayElemAt: ["$firstMessage.content", 0],
            },
          },
        },
        {
          $project: {
            session_id: 1,
            created_at: 1,
            last_activity: 1,
            total_messages: 1,
            user_messages: 1,
            ai_responses: 1,
            system_messages: 1,
            mode: 1,
            ai_model: 1,
            first_query: 1,
            title: {
              $cond: {
                if: { $ne: ["$title", null] },
                then: "$title",
                else: {
                  $cond: {
                    if: {
                      $and: [
                        { $ne: ["$first_query", null] },
                        { $ne: ["$first_query", ""] },
                        { $eq: [{ $type: "$first_query" }, "string"] },
                      ],
                    },
                    then: {
                      $cond: {
                        if: { $gt: [{ $strLenCP: "$first_query" }, 50] },
                        then: {
                          $concat: [
                            { $substrCP: ["$first_query", 0, 50] },
                            "...",
                          ],
                        },
                        else: "$first_query",
                      },
                    },
                    else: "New Chat",
                  },
                },
              },
            },
          },
        },
      ];

      const sessions = await ChatSession.aggregate(pipeline);

      return {
        success: true,
        sessions: sessions.map((session) => ({
          session_id: session.session_id,
          created_at: session.created_at,
          last_active: session.last_activity,
          query_count: session.user_messages || 0,
          response_count: session.ai_responses || 0,
          system_count: session.system_messages || 0,
          total_messages: session.total_messages || 0,
          first_query: session.first_query || null,
          title: session.title || "New Chat",
          mode: session.mode || "chat",
          ai_model: session.ai_model || "gpt-4o-mini",
        })),
      };
    } catch (error) {
      console.error("Error getting user sessions:", error);
      return { success: false, error: "Failed to retrieve sessions" };
    }
  }

  /**
   * Update session activity timestamp
   */
  static async updateSessionActivity(
    sessionId: string,
    userId: string
  ): Promise<void> {
    try {
      await ChatSession.updateOne(
        { session_id: sessionId, user_id: userId },
        { last_activity: new Date() }
      );
    } catch (error) {
      console.error("Error updating session activity:", error);
    }
  }

  /**
   * Delete session and all associated messages
   */
  static async deleteSession(
    sessionId: string,
    userId: string,
    orgId: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      // Validate session ownership
      const validation = await this.validateSession(sessionId, userId, orgId);
      if (!validation.isValid) {
        return { success: false, error: validation.error };
      }

      const { organization } = validation;

      // Start transaction for atomic deletion
      const session = await ChatSession.startSession();
      session.startTransaction();

      try {
        // Delete session
        await ChatSession.findOneAndDelete({
          session_id: sessionId,
          user_id: userId,
        }).session(session);

        // Delete all messages
        await ChatMessage.deleteMany({
          session_id: sessionId,
          user_id: userId,
        }).session(session);

        await session.commitTransaction();

        console.log(`✅ Deleted session ${sessionId} and all messages`);
        return { success: true };
      } catch (transactionError) {
        await session.abortTransaction();
        throw transactionError;
      } finally {
        await session.endSession();
      }
    } catch (error) {
      console.error("Error deleting session:", error);
      return { success: false, error: "Failed to delete session" };
    }
  }
}
