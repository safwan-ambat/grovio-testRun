import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import CacheSchedulerService from "@/lib/services/CacheSchedulerService";
import CacheRefreshSchedule from "@/app/database/models/CacheRefreshSchedule";

// GET - Get status of all cache schedules (admin endpoint)
export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get query parameters
    const searchParams = request.nextUrl.searchParams;
    const showAll = searchParams.get("all") === "true";
    const limit = parseInt(searchParams.get("limit") || "10");

    let schedules;

    if (showAll) {
      // Get all schedules (admin view)
      schedules = await CacheRefreshSchedule.find({})
        .sort({ next_refresh: 1 })
        .limit(limit);
    } else {
      // Get only active schedules
      schedules = await CacheSchedulerService.getAllActiveSchedules();
    }

    // Calculate statistics
    const now = new Date();
    const stats = {
      total_schedules: schedules.length,
      active_schedules: schedules.filter((s: any) => s.enabled).length,
      upcoming_refreshes: schedules.filter(
        (s: any) =>
          s.enabled &&
          s.next_refresh > now &&
          s.next_refresh < new Date(now.getTime() + 60 * 60 * 1000)
      ).length, // Schedules due in next hour
      failed_refreshes: schedules.filter((s: any) => s.last_error).length,
      total_refreshes: schedules.reduce(
        (sum: number, s: any) => sum + s.refresh_count,
        0
      ),
    };

    // Format schedules for response
    const formattedSchedules = schedules.map((schedule: any) => ({
      org_id: schedule.org_id,
      refresh_time: schedule.refresh_time,
      timezone: schedule.timezone,
      enabled: schedule.enabled,
      platforms: schedule.platforms,
      date_ranges: schedule.date_ranges,
      last_refresh: schedule.last_refresh,
      next_refresh: schedule.next_refresh,
      refresh_count: schedule.refresh_count,
      last_error: schedule.last_error,
      time_until_refresh: schedule.enabled
        ? Math.max(
            0,
            Math.floor(
              (new Date(schedule.next_refresh).getTime() - now.getTime()) /
                60000
            )
          )
        : null, // Minutes until refresh
    }));

    return NextResponse.json({
      success: true,
      stats,
      schedules: formattedSchedules,
      server_time: now.toISOString(),
    });
  } catch (error) {
    console.error("GET cache schedule status error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch cache schedule status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
