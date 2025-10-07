import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import redis from "@/lib/redis";

export async function POST(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse the request body
    const body = await request.json().catch(() => ({}));
    const { pattern = "analytics:*", clearAll = false } = body;

    console.log("🗑️ Clear cache request:", { pattern, clearAll, userId });

    // Connect to Redis if not connected
    if (!redis.isOpen) {
      await redis.connect();
    }

    let deletedCount = 0;

    if (clearAll) {
      // Clear ALL Redis keys (use with caution!)
      await redis.flushAll();
      console.log("⚠️ Cleared ALL Redis keys");
      deletedCount = -1; // Special indicator for "all"
    } else {
      // Get keys matching the pattern
      const keys = await redis.keys(pattern);
      console.log(`Found ${keys.length} keys matching pattern: ${pattern}`);

      if (keys.length > 0) {
        // Delete the keys
        deletedCount = await redis.del(keys);
        console.log(`Deleted ${deletedCount} keys`);

        // Log sample of deleted keys
        console.log("Sample deleted keys:", keys.slice(0, 5));
      }
    }

    // Get remaining count
    const remainingKeys = await redis.keys("*");
    const remainingAnalyticsKeys = await redis.keys("analytics:*");

    return NextResponse.json({
      success: true,
      deleted: deletedCount,
      pattern,
      clearAll,
      remaining: {
        total: remainingKeys.length,
        analytics: remainingAnalyticsKeys.length,
      },
    });
  } catch (error) {
    console.error("Clear cache error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to clear cache",
      },
      { status: 500 }
    );
  }
}

// Optional: GET endpoint to check cache status
export async function GET(request: NextRequest) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Connect to Redis if not connected
    if (!redis.isOpen) {
      await redis.connect();
    }

    const analyticsKeys = await redis.keys("analytics:*");
    const allKeys = await redis.keys("*");

    // Group analytics keys by type
    const keysByType: Record<string, number> = {};
    analyticsKeys.forEach((key) => {
      const parts = key.split(":");
      if (parts.length >= 3) {
        const platform = parts[1];
        const dateRange = parts[2];
        const type = `${platform}:${dateRange}`;
        keysByType[type] = (keysByType[type] || 0) + 1;
      }
    });

    return NextResponse.json({
      success: true,
      cache: {
        total: allKeys.length,
        analytics: analyticsKeys.length,
        byType: keysByType,
      },
    });
  } catch (error) {
    console.error("Get cache status error:", error);
    return NextResponse.json(
      {
        success: false,
        error:
          error instanceof Error ? error.message : "Failed to get cache status",
      },
      { status: 500 }
    );
  }
}
