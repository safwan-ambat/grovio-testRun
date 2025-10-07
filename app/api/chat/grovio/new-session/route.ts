import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { SessionService } from "@/lib/services/SessionService";

export async function POST(request: NextRequest) {
  try {
    // Get the current user from Clerk
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Create chat session using centralized service
    const result = await SessionService.createSession({
      mode: "chat",
      userId,
      orgId: orgId || "",
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          error_code: "SESSION_CREATION_ERROR",
        },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      session_id: result.sessionId,
      user_id: result.session?.user_id,
      created_at: result.session?.created_at,
      mode: "chat",
      message: "New chat session created successfully",
    });
  } catch (error) {
    console.error("Error creating new chat session:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to create new chat session",
        error_code: "SESSION_CREATION_ERROR",
      },
      { status: 500 }
    );
  }
}
