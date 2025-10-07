import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import WorkerCacheSchedulerService from "@/lib/services/WorkerCacheSchedulerService";

// POST - Switch to worker-based scheduler
export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const { action } = body;

    if (action === "enable") {
      // Stop regular scheduler and start worker scheduler
      console.log("Switching to worker-based cache scheduler...");

      try {
        // Import and stop regular scheduler
        const CacheSchedulerService = (
          await import("@/lib/services/CacheSchedulerService")
        ).default;
        CacheSchedulerService.stop();
      } catch (error) {
        console.log("Regular scheduler not running or already stopped");
      }

      // Start worker scheduler
      await WorkerCacheSchedulerService.start();

      return NextResponse.json({
        success: true,
        message: "Worker-based cache scheduler enabled",
        status: "worker-mode",
      });
    } else if (action === "disable") {
      // Stop worker scheduler and start regular scheduler
      console.log("Switching back to regular cache scheduler...");

      await WorkerCacheSchedulerService.stop();

      // Start regular scheduler
      const CacheSchedulerService = (
        await import("@/lib/services/CacheSchedulerService")
      ).default;
      await CacheSchedulerService.start();

      return NextResponse.json({
        success: true,
        message: "Regular cache scheduler restored",
        status: "regular-mode",
      });
    } else {
      return NextResponse.json(
        { error: "Invalid action. Use 'enable' or 'disable'" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Worker scheduler control error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to control worker scheduler",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// GET - Get worker scheduler status
export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if worker threads are supported
    const workerSupported = typeof Worker !== "undefined";

    return NextResponse.json({
      success: true,
      worker_threads_supported: workerSupported,
      max_workers: 3,
      current_mode: "regular", // This would need to be tracked in a global state
      benefits: [
        "Reduced main thread blocking",
        "Better performance under load",
        "Isolated error handling",
        "Parallel cache refresh processing",
      ],
      note: "Worker threads provide better performance for cache refresh operations",
    });
  } catch (error) {
    console.error("Worker scheduler status error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to get worker scheduler status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
