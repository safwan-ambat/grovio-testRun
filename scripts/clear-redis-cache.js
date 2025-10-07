#!/usr/bin/env node

const { createClient } = require("redis");
const dotenv = require("dotenv");
const path = require("path");

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });
dotenv.config({ path: path.resolve(process.cwd(), ".env") });

async function clearRedisCache() {
  console.log("🔄 Connecting to Redis...");

  const redisUrl = process.env.REDIS_URL || "redis://localhost:6379";
  console.log("📍 Redis URL:", redisUrl.replace(/:[^:@]*@/, ":****@")); // Hide password in logs

  const client = createClient({
    url: redisUrl,
  });

  client.on("error", (err) => {
    console.error("❌ Redis Client Error:", err);
  });

  try {
    await client.connect();
    console.log("✅ Connected to Redis");

    // Get all analytics keys
    console.log("\n🔍 Searching for analytics cache keys...");
    const analyticsKeys = await client.keys("analytics:*");
    console.log(`📊 Found ${analyticsKeys.length} analytics cache keys`);

    if (analyticsKeys.length > 0) {
      // Show sample of keys to be deleted
      console.log("\n📋 Sample keys to be deleted:");
      analyticsKeys.slice(0, 5).forEach((key) => {
        console.log(`  - ${key}`);
      });
      if (analyticsKeys.length > 5) {
        console.log(`  ... and ${analyticsKeys.length - 5} more`);
      }

      // Delete all analytics keys
      console.log("\n🗑️  Deleting analytics cache keys...");
      const deleteResult = await client.del(analyticsKeys);
      console.log(`✅ Deleted ${deleteResult} keys`);
    } else {
      console.log("ℹ️  No analytics cache keys found");
    }

    // Optional: Clear ALL Redis keys (uncomment if needed)
    // console.log("\n⚠️  Clearing ALL Redis keys...");
    // await client.flushAll();
    // console.log("✅ All Redis keys cleared");

    // Show remaining keys count
    const remainingKeys = await client.keys("*");
    console.log(`\n📊 Total keys remaining in Redis: ${remainingKeys.length}`);
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  } finally {
    await client.disconnect();
    console.log("\n👋 Disconnected from Redis");
  }
}

// Run the script
clearRedisCache().then(() => {
  console.log("\n✨ Cache clearing complete!");
  process.exit(0);
});
