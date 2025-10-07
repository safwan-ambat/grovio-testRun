import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { SessionService } from "@/lib/services/SessionService";

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 User sessions API called");

    // Get the current user from Clerk
    const { userId, orgId } = await auth();
    console.log("Auth result:", { userId, orgId });

    if (!userId) {
      console.log("❌ No userId found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const limit = parseInt(searchParams.get("limit") || "20");
    const activeDays = parseInt(searchParams.get("active_days") || "30");
    const mode = searchParams.get("mode") as "chat" | "agent" | null;

    console.log("🎯 Query params:", { limit, activeDays, mode });

    // Use optimized SessionService to get sessions
    const result = await SessionService.getUserSessions(userId, orgId, {
      mode: mode || undefined,
      limit,
      activeDays,
    });

    if (!result.success) {
      console.error("❌ SessionService error:", result.error);
      return NextResponse.json(
        {
          success: false,
          error: result.error,
          error_code: "USER_SESSIONS_ERROR",
        },
        { status: 500 }
      );
    }

    console.log("✅ Sessions retrieved:", result.sessions?.length);

    return NextResponse.json({
      success: true,
      sessions: result.sessions,
      count: result.sessions?.length || 0,
      limit,
      active_days: activeDays,
      mode_filter: mode,
    });
  } catch (error) {
    console.error("❌ Error retrieving user sessions:", error);
    console.error("Error stack:", (error as Error).stack);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to retrieve user sessions",
        error_code: "USER_SESSIONS_ERROR",
        details: (error as Error).message,
      },
      { status: 500 }
    );
  }
}
