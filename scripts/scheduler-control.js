#!/usr/bin/env node

/**
 * Simple script to control the cache scheduler
 * Usage: node scripts/scheduler-control.js [start|stop|status|test]
 */

const action = process.argv[2] || "status";

async function controlScheduler() {
  const baseUrl = "http://localhost:3000";

  try {
    switch (action) {
      case "stop":
        console.log("🛑 Stopping cache scheduler...");
        const stopResponse = await fetch(`${baseUrl}/api/cache-schedule/init`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "stop" }),
        });
        const stopData = await stopResponse.json();
        console.log("✅", stopData.message);
        break;

      case "start":
        console.log("🚀 Starting cache scheduler...");
        const startResponse = await fetch(
          `${baseUrl}/api/cache-schedule/init`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ action: "start" }),
          }
        );
        const startData = await startResponse.json();
        console.log("✅", startData.message);
        break;

      case "status":
        console.log("📊 Checking scheduler status...");
        const statusResponse = await fetch(
          `${baseUrl}/api/cache-schedule/init`
        );
        const statusData = await statusResponse.json();
        console.log("Status:", statusData.status);
        console.log("Message:", statusData.message);
        break;

      case "test":
        console.log("🧪 Running scheduler tests...");
        const testResponse = await fetch(`${baseUrl}/api/cache-schedule/test`);
        const testData = await testResponse.json();

        if (testData.success) {
          console.log("✅ All tests passed!");
          console.log(
            `📊 Results: ${testData.summary.passed}/${testData.summary.total_tests} passed`
          );
        } else {
          console.log("❌ Some tests failed");
          console.log("Details:", testData.error);
        }
        break;

      default:
        console.log(
          "Usage: node scripts/scheduler-control.js [start|stop|status|test]"
        );
        console.log("");
        console.log("Commands:");
        console.log("  start  - Start the cache scheduler");
        console.log("  stop   - Stop the cache scheduler");
        console.log("  status - Check scheduler status");
        console.log("  test   - Run scheduler tests");
        break;
    }
  } catch (error) {
    console.error("❌ Error:", error.message);
    console.log("💡 Make sure the server is running: npm run dev");
    process.exit(1);
  }
}

controlScheduler();
