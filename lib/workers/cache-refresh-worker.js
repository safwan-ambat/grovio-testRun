const { parentPort, workerData } = require("worker_threads");
const { MongoClient } = require("mongodb");

const workerId = workerData.workerId;

console.log(`Cache Worker ${workerId}: Started`);

// Worker function to refresh cache for an organization
async function refreshCacheForOrganization(task) {
  const result = {
    org_id: task.org_id,
    success: false,
    refreshed_at: new Date(),
    platforms_refreshed: [],
    date_ranges_refreshed: [],
    worker_id: workerId,
  };

  try {
    console.log(`Cache Worker ${workerId}: Processing org ${task.org_id}`);

    // Connect to MongoDB
    const mongoUri = process.env.MONGO_URI;
    if (!mongoUri) {
      throw new Error("MONGO_URI not found in environment");
    }

    const client = new MongoClient(mongoUri, {
      // SSL/TLS Configuration
      ssl: true,
      retryWrites: true,
      // Connection timeout settings
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      // Additional stability options
      maxPoolSize: 10,
      minPoolSize: 1,
    });
    await client.connect();
    const db = client.db("Grovio_MAIN_DB");

    // Get organization details
    const organization = await db
      .collection("organizations")
      .findOne({ g_id: task.org_id });
    if (!organization) {
      throw new Error("Organization not found");
    }

    // Get social connections
    const social = await db
      .collection("socials")
      .findOne({ orgId: organization.g_id });
    if (!social || !social.social_id || social.social_id.length === 0) {
      throw new Error("No social connections found");
    }

    // Generate token
    const TokenEncoder =
      require("../../app/api/moderation/token/index.ts").default;
    const encoder = new TokenEncoder(
      process.env.GID_SECRET_KEY || "default_secret_key_2024"
    );
    const token = encoder.encodeToken(organization.g_id, 3600, "g_id");

    // Process each platform
    for (const platformData of social.social_id) {
      const platform = getPlatformFromId(platformData.platform_id);

      if (!task.platforms.includes(platform)) {
        continue;
      }

      const serverId = platformData.server_id;

      // Clear existing cache for this platform
      console.log(`Cache Worker ${workerId}: Clearing cache for ${platform}`);
      await clearPlatformCache(platform, organization.g_id);

      // Refresh each date range
      for (const dateRange of task.date_ranges) {
        try {
          console.log(
            `Cache Worker ${workerId}: Refreshing ${platform}/${dateRange}`
          );

          await callAnalyticsAPI({
            token,
            serverId,
            platform,
            dateRange,
            orgGid: organization.g_id,
          });

          if (!result.platforms_refreshed.includes(platform)) {
            result.platforms_refreshed.push(platform);
          }
          if (!result.date_ranges_refreshed.includes(dateRange)) {
            result.date_ranges_refreshed.push(dateRange);
          }
        } catch (error) {
          console.error(
            `Cache Worker ${workerId}: Error refreshing ${platform}/${dateRange}:`,
            error.message
          );
        }
      }

      // Small delay between platforms
      await new Promise((resolve) => setTimeout(resolve, 2000));
    }

    // Refresh dashboard data
    await refreshDashboardData(token, social, organization.g_id);

    // Mark schedule as complete
    await db.collection("cacherefreshschedules").updateOne(
      { org_id: task.org_id },
      {
        $set: {
          last_refresh: new Date(),
          refresh_count: { $inc: 1 },
          last_error: null,
          next_refresh: calculateNextRefresh(task.refresh_time, task.timezone),
        },
      }
    );

    result.success = true;
    console.log(
      `Cache Worker ${workerId}: ✅ Successfully completed refresh for org ${task.org_id}`
    );

    await client.close();
  } catch (error) {
    result.error = error.message;
    console.error(
      `Cache Worker ${workerId}: ❌ Failed to refresh org ${task.org_id}:`,
      error.message
    );
  }

  return result;
}

// Helper functions
function getPlatformFromId(platformId) {
  if (platformId.startsWith("D")) return "discord";
  if (platformId.startsWith("T")) return "telegram";
  if (platformId.startsWith("X") || platformId.startsWith("TW"))
    return "twitter";
  return "discord";
}

async function clearPlatformCache(platform, orgId) {
  // Use Redis to clear cache - simplified version
  try {
    const redis = require("../../lib/redis.ts").default;
    const pattern = `analytics:${platform}:*:${orgId}:*`;
    const keys = await redis.keys(pattern);
    if (keys.length > 0) {
      await redis.del(keys);
      console.log(
        `Cache Worker ${workerId}: Cleared ${keys.length} cache keys for ${platform}`
      );
    }
  } catch (error) {
    console.error(
      `Cache Worker ${workerId}: Error clearing cache:`,
      error.message
    );
  }
}

async function callAnalyticsAPI(params) {
  const { token, serverId, platform, dateRange, orgGid } = params;

  // Make direct HTTP call to analytics API
  const response = await fetch("http://localhost:3000/api/analytics/parallel", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
      "x-internal-secret":
        process.env.INTERNAL_SCHEDULER_SECRET ||
        "internal_scheduler_secret_2024",
    },
    body: JSON.stringify({
      server_id: serverId,
      platform,
      date_range: dateRange,
      force_refresh: true,
      include_ai_metrics: false,
      background_warm: false,
      org_gid: orgGid,
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Analytics API failed: ${errorText}`);
  }

  const result = await response.json();

  if (!result.success) {
    throw new Error(result.error || "Analytics API returned error");
  }

  console.log(
    `Cache Worker ${workerId}: ✅ Analytics refreshed for ${platform}/${dateRange}`
  );
}

async function refreshDashboardData(token, social, orgGid) {
  for (const platformData of social.social_id) {
    try {
      const response = await fetch("http://localhost:3000/api/dashboard", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
          "x-internal-secret":
            process.env.INTERNAL_SCHEDULER_SECRET ||
            "internal_scheduler_secret_2024",
        },
        body: JSON.stringify({
          server_id: platformData.server_id,
          force_refresh: true,
          org_gid: orgGid,
        }),
      });

      if (response.ok) {
        console.log(
          `Cache Worker ${workerId}: ✅ Dashboard refreshed for ${platformData.platform_id}`
        );
      }
    } catch (error) {
      console.error(
        `Cache Worker ${workerId}: Dashboard refresh failed for ${platformData.platform_id}:`,
        error.message
      );
    }
  }
}

function calculateNextRefresh(refreshTime, timezone) {
  const [hours, minutes] = refreshTime.split(":").map(Number);
  const nextRefresh = new Date();
  nextRefresh.setHours(hours, minutes, 0, 0);

  // If time has passed today, set for tomorrow
  if (nextRefresh <= new Date()) {
    nextRefresh.setDate(nextRefresh.getDate() + 1);
  }

  return nextRefresh;
}

// Listen for tasks from main thread
parentPort.on("message", async (task) => {
  console.log(`Cache Worker ${workerId}: Received task for org ${task.org_id}`);

  try {
    const result = await refreshCacheForOrganization(task);
    parentPort.postMessage(result);
  } catch (error) {
    parentPort.postMessage({
      org_id: task.org_id,
      success: false,
      error: error.message,
      refreshed_at: new Date(),
      platforms_refreshed: [],
      date_ranges_refreshed: [],
      worker_id: workerId,
    });
  }
});

console.log(`Cache Worker ${workerId}: Ready for tasks`);
