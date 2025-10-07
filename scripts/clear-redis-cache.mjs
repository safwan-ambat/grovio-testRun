#!/usr/bin/env node

import { createClient } from "redis";
import { readFileSync } from "fs";
import { resolve } from "path";

// Simple env loader
function loadEnv() {
  const envFiles = [".env.local", ".env"];
  const env = {};

  for (const file of envFiles) {
    try {
      const path = resolve(process.cwd(), file);
      const content = readFileSync(path, "utf-8");
      content.split("\n").forEach((line) => {
        const [key, ...valueParts] = line.split("=");
        if (key && !key.startsWith("#")) {
          const value = valueParts.join("=").trim();
          // Remove quotes if present
          env[key.trim()] = value.replace(/^["']|["']$/g, "");
        }
      });
    } catch (e) {
      // File doesn't exist, skip
    }
  }

  // Apply to process.env
  Object.entries(env).forEach(([key, value]) => {
    if (!process.env[key]) {
      process.env[key] = value;
    }
  });
}

async function clearRedisCache() {
  // Load environment variables
  loadEnv();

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

    // Check for --all flag
    if (process.argv.includes("--all")) {
      console.log("\n⚠️  --all flag detected: Clearing ALL Redis keys...");
      await client.flushAll();
      console.log("✅ All Redis keys cleared");
    }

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
