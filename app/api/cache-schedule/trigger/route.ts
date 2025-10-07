import { NextRequest, NextResponse } from "next/server";
import CacheSchedulerService from "@/lib/services/CacheSchedulerService";

// GET - Manually trigger schedule check (for testing and manual execution)
export async function GET(request: NextRequest) {
  try {
    // Allow internal calls without auth
    const internalSecret =
      process.env.INTERNAL_SCHEDULER_SECRET || "internal_scheduler_secret_2024";
    const providedSecret = request.headers.get("x-internal-secret");

    if (!providedSecret || providedSecret !== internalSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("🚀 Manual schedule trigger called");

    // Manually trigger the schedule check
    const results = await CacheSchedulerService.checkSchedules();

    return NextResponse.json({
      success: true,
      message: "Schedule check completed",
      results: results.length,
      schedules_processed: results,
    });
  } catch (error) {
    console.error("Manual trigger error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to trigger schedule check",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST - Set up periodic trigger (for production use with external cron)
export async function POST(request: NextRequest) {
  try {
    const internalSecret =
      process.env.INTERNAL_SCHEDULER_SECRET || "internal_scheduler_secret_2024";
    const providedSecret = request.headers.get("x-internal-secret");

    if (!providedSecret || providedSecret !== internalSecret) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === "check") {
      console.log("🔄 Periodic schedule check triggered");
      const results = await CacheSchedulerService.checkSchedules();

      return NextResponse.json({
        success: true,
        message: "Periodic check completed",
        results: results.length,
        schedules_processed: results,
      });
    }

    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  } catch (error) {
    console.error("Periodic trigger error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to process periodic trigger",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
