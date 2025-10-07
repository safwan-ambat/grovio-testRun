import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import ChatSession from "@/app/database/models/ChatSession";
import ChatMessage from "@/app/database/models/ChatMessage";
import dbConnect from "@/app/database";
import { SessionService } from "@/lib/services/SessionService";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;

    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Verify session ownership by querying session directly with userId
    const session = await ChatSession.findOne({
      session_id: sessionId,
      user_id: userId,
    });

    if (!session) {
      return NextResponse.json(
        {
          success: false,
          error: "Session not found or access denied",
          error_code: "SESSION_ACCESS_DENIED",
        },
        { status: 403 }
      );
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "50");
    const offset = parseInt(searchParams.get("offset") || "0");
    const messageType = searchParams.get("message_type");

    // Build query filter
    const messageQuery: any = {
      session_id: sessionId,
      user_id: userId,
    };

    if (
      messageType &&
      ["user_query", "ai_response", "system"].includes(messageType)
    ) {
      messageQuery.message_type = messageType;
    }

    // Get messages with pagination - use multiple sort criteria to ensure consistent ordering
    const messages = await ChatMessage.find(messageQuery)
      .sort({
        timestamp: 1, // Primary: chronological order
        "metadata.order": 1, // Secondary: explicit order (1 for user, 2 for AI)
        message_type: -1, // Tertiary: user_query before ai_response
        message_id: 1, // Quaternary: by ID as final tiebreaker
      })
      .skip(offset)
      .limit(limit)
      .lean();

    // Get session info
    const sessionInfo = {
      session_id: session.session_id,
      user_id: session.user_id,
      total_messages: session.total_messages,
      user_messages: session.user_messages,
      ai_responses: session.ai_responses,
      system_messages: session.system_messages,
      conversation_turns: session.conversation_turns,
      created_at: session.created_at,
      last_activity: session.last_activity,
    };

    return NextResponse.json({
      success: true,
      session_id: sessionId,
      messages: messages.map((msg) => ({
        message_id: msg.message_id,
        session_id: msg.session_id,
        user_id: msg.user_id,
        message_type: msg.message_type,
        content: msg.content,
        timestamp: msg.timestamp,
        metadata: msg.metadata,
        ...(msg.response_metadata && {
          response_metadata: msg.response_metadata,
        }),
      })),
      count: messages.length,
      offset,
      limit,
      message_type: messageType,
      session_info: sessionInfo,
    });
  } catch (error) {
    console.error("Error retrieving chat history:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to retrieve chat history",
        error_code: "CHAT_HISTORY_ERROR",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ sessionId: string }> }
) {
  try {
    const { sessionId } = await params;

    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Use centralized service to delete session
    const result = await SessionService.deleteSession(
      sessionId,
      userId,
      orgId!
    );

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          error_code: "SESSION_DELETE_FAILED",
        },
        { status: 403 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Chat session deleted successfully",
      session_id: sessionId,
    });
  } catch (error) {
    console.error("Error deleting session:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Session deletion failed",
        error_code: "SESSION_DELETE_ERROR",
      },
      { status: 500 }
    );
  }
}
