import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import CacheSchedulerService from "@/lib/services/CacheSchedulerService";

// GET - Get current schedule for the organization
export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    // Get schedule
    const schedule = await CacheSchedulerService.getSchedule(organization.g_id);

    if (!schedule) {
      return NextResponse.json(
        {
          success: false,
          message: "No schedule found for this organization",
          schedule: null,
        },
        { status: 200 }
      );
    }

    return NextResponse.json({
      success: true,
      schedule: {
        refresh_time: schedule.refresh_time,
        timezone: schedule.timezone,
        enabled: schedule.enabled,
        platforms: schedule.platforms,
        date_ranges: schedule.date_ranges,
        last_refresh: schedule.last_refresh,
        next_refresh: schedule.next_refresh,
        refresh_count: schedule.total_refreshes,
        last_error: schedule.last_refresh_error,
      },
    });
  } catch (error) {
    console.error("GET cache schedule error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch cache schedule",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST - Create or update schedule
export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const {
      refresh_time,
      timezone,
      enabled = true,
      platforms = ["discord", "telegram", "twitter"],
      date_ranges = ["1d", "7d", "30d", "90d"],
    } = body;

    // Validate required fields
    if (!refresh_time || !timezone) {
      return NextResponse.json(
        { error: "refresh_time and timezone are required" },
        { status: 400 }
      );
    }

    // Validate time format
    if (!/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/.test(refresh_time)) {
      return NextResponse.json(
        { error: "refresh_time must be in HH:MM format (24-hour)" },
        { status: 400 }
      );
    }

    // Create or update schedule
    const schedule = await CacheSchedulerService.createOrUpdateSchedule({
      org_id: organization.g_id,
      external_org_id: orgId || "",
      refresh_time,
      timezone,
      enabled,
      platforms,
      date_ranges,
    });

    return NextResponse.json({
      success: true,
      message: "Cache schedule saved successfully",
      schedule: {
        refresh_time: schedule.refresh_time,
        timezone: schedule.timezone,
        enabled: schedule.enabled,
        platforms: schedule.platforms,
        date_ranges: schedule.date_ranges,
        next_refresh: schedule.next_refresh,
      },
    });
  } catch (error) {
    console.error("POST cache schedule error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to save cache schedule",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// DELETE - Remove schedule
export async function DELETE(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    // Delete schedule
    const deleted = await CacheSchedulerService.deleteSchedule(
      organization.g_id
    );

    if (!deleted) {
      return NextResponse.json(
        { error: "No schedule found to delete" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Cache schedule deleted successfully",
    });
  } catch (error) {
    console.error("DELETE cache schedule error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete cache schedule",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// PATCH - Toggle schedule enabled/disabled
export async function PATCH(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { enabled } = body;

    if (typeof enabled !== "boolean") {
      return NextResponse.json(
        { error: "enabled must be a boolean value" },
        { status: 400 }
      );
    }

    // Get existing schedule
    const schedule = await CacheSchedulerService.getSchedule(organization.g_id);

    if (!schedule) {
      return NextResponse.json(
        { error: "No schedule found to update" },
        { status: 404 }
      );
    }

    // Update schedule
    schedule.enabled = enabled;
    await schedule.save();

    return NextResponse.json({
      success: true,
      message: `Cache schedule ${
        enabled ? "enabled" : "disabled"
      } successfully`,
      enabled,
    });
  } catch (error) {
    console.error("PATCH cache schedule error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to update cache schedule",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
