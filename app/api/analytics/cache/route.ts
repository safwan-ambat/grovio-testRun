import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import AnalyticsCacheService from "@/lib/services/AnalyticsCacheService";
import { Platform, DateRange } from "@/lib/services/CacheKeyConfig";

export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");

    switch (action) {
      case "stats":
        const stats = await AnalyticsCacheService.getStats();
        return NextResponse.json({
          success: true,
          stats,
        });

      case "keys":
        const platform = searchParams.get("platform") as Platform;
        const dateRange = searchParams.get("dateRange") as DateRange;
        const keys = await AnalyticsCacheService.getKeys({
          platform,
          dateRange,
          orgId: organization.g_id,
        });
        return NextResponse.json({
          success: true,
          keys,
        });

      default:
        return NextResponse.json(
          { error: "Invalid action. Use 'stats' or 'keys'" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Cache management API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to manage cache",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const { searchParams } = new URL(request.url);
    const action = searchParams.get("action");
    const platform = searchParams.get("platform") as Platform;
    const dateRange = searchParams.get("dateRange") as DateRange;
    const serverId = searchParams.get("serverId");

    let deletedCount = 0;

    switch (action) {
      case "clear-all":
        deletedCount = await AnalyticsCacheService.invalidateOrgCache(
          organization.g_id
        );
        break;

      case "clear-platform":
        if (!platform) {
          return NextResponse.json(
            {
              error: "Platform parameter is required for clear-platform action",
            },
            { status: 400 }
          );
        }
        deletedCount = await AnalyticsCacheService.invalidatePlatformCache(
          platform,
          organization.g_id
        );
        break;

      case "clear-daterange":
        if (!dateRange) {
          return NextResponse.json(
            {
              error:
                "DateRange parameter is required for clear-daterange action",
            },
            { status: 400 }
          );
        }
        deletedCount = await AnalyticsCacheService.invalidateDateRangeCache(
          dateRange,
          organization.g_id
        );
        break;

      case "clear-specific":
        if (!platform || !dateRange) {
          return NextResponse.json(
            {
              error:
                "Platform and dateRange parameters are required for clear-specific action",
            },
            { status: 400 }
          );
        }
        await AnalyticsCacheService.delete({
          platform,
          dateRange,
          orgId: organization.g_id,
          serverId: serverId || undefined,
        });
        deletedCount = 1;
        break;

      default:
        return NextResponse.json(
          {
            error:
              "Invalid action. Use 'clear-all', 'clear-platform', 'clear-daterange', or 'clear-specific'",
          },
          { status: 400 }
        );
    }

    return NextResponse.json({
      success: true,
      message: `Successfully invalidated cache`,
      deletedCount,
      action,
      parameters: {
        platform,
        dateRange,
        serverId,
        orgId: organization.g_id,
      },
    });
  } catch (error) {
    console.error("Cache invalidation API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to invalidate cache",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization || !organization.g_id) {
      return NextResponse.json(
        { error: "Organization not found or G_ID not available" },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { action, data, cacheOptions } = body;

    switch (action) {
      case "set":
        if (!data || !cacheOptions) {
          return NextResponse.json(
            { error: "Data and cacheOptions are required for set action" },
            { status: 400 }
          );
        }

        // Ensure orgId matches the authenticated organization
        cacheOptions.orgId = organization.g_id;

        await AnalyticsCacheService.set(data, cacheOptions);

        return NextResponse.json({
          success: true,
          message: "Cache entry created successfully",
          cacheOptions,
        });

      case "set-multiple":
        if (!Array.isArray(data)) {
          return NextResponse.json(
            { error: "Data must be an array for set-multiple action" },
            { status: 400 }
          );
        }

        // Ensure all entries have the correct orgId
        const entries = data.map((entry: any) => ({
          ...entry,
          options: {
            ...entry.options,
            orgId: organization.g_id,
          },
        }));

        await AnalyticsCacheService.setMultiple(entries);

        return NextResponse.json({
          success: true,
          message: `Successfully cached ${entries.length} entries`,
          entriesCount: entries.length,
        });

      default:
        return NextResponse.json(
          { error: "Invalid action. Use 'set' or 'set-multiple'" },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error("Cache management POST API error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Failed to manage cache",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
