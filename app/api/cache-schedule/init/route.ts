import { NextRequest, NextResponse } from "next/server";
import CacheSchedulerService from "@/lib/services/CacheSchedulerService";

// This endpoint initializes the cache scheduler service
// It should be called when the application starts

let isInitialized = false;

export async function GET(request: NextRequest) {
  try {
    if (isInitialized) {
      return NextResponse.json({
        success: true,
        message: "Cache scheduler already initialized",
        status: "running",
      });
    }

    // Start the scheduler service
    await CacheSchedulerService.start();
    isInitialized = true;

    console.log("Cache Scheduler initialized via API endpoint");

    return NextResponse.json({
      success: true,
      message: "Cache scheduler initialized successfully",
      status: "running",
    });
  } catch (error) {
    console.error("Failed to initialize cache scheduler:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to initialize cache scheduler",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST - Stop the scheduler (for maintenance)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === "stop") {
      CacheSchedulerService.stop();
      isInitialized = false;

      return NextResponse.json({
        success: true,
        message: "Cache scheduler stopped",
        status: "stopped",
      });
    } else if (action === "start") {
      if (!isInitialized) {
        await CacheSchedulerService.start();
        isInitialized = true;
      }

      return NextResponse.json({
        success: true,
        message: "Cache scheduler started",
        status: "running",
      });
    } else {
      return NextResponse.json(
        { error: "Invalid action. Use 'start' or 'stop'" },
        { status: 400 }
      );
    }
  } catch (error) {
    console.error("Cache scheduler control error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to control cache scheduler",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
