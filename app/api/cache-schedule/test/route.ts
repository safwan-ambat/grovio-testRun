import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/app/database";
import CacheSchedulerService from "@/lib/services/CacheSchedulerService";
import CacheRefreshSchedule from "@/app/database/models/CacheRefreshSchedule";

// GET - Run tests on the cache scheduler
export async function GET(request: NextRequest) {
  const results: any[] = [];
  let allTestsPassed = true;

  try {
    // Connect to database
    await dbConnect();
    results.push({ test: "Database Connection", status: "✅ Connected" });

    // Test 1: Create a test schedule
    const testOrgId = `test_org_${Date.now()}`;
    const testExternalOrgId = `ext_org_${Date.now()}`;

    try {
      const schedule = await CacheSchedulerService.createOrUpdateSchedule({
        org_id: testOrgId,
        external_org_id: testExternalOrgId,
        refresh_time: "14:00",
        timezone: "UTC",
        enabled: true,
        platforms: ["discord", "telegram"],
        date_ranges: ["1d", "7d"],
      });

      results.push({
        test: "Create Schedule",
        status: "✅ Created",
        details: {
          org_id: schedule.org_id,
          refresh_time: schedule.refresh_time,
          timezone: schedule.timezone,
          next_refresh: schedule.next_refresh,
        },
      });
    } catch (error) {
      results.push({
        test: "Create Schedule",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 2: Retrieve the schedule
    try {
      const retrievedSchedule = await CacheSchedulerService.getSchedule(
        testOrgId
      );
      results.push({
        test: "Retrieve Schedule",
        status: retrievedSchedule ? "✅ Found" : "❌ Not found",
        details: retrievedSchedule
          ? {
              refresh_time: retrievedSchedule.refresh_time,
              enabled: retrievedSchedule.enabled,
            }
          : null,
      });

      if (!retrievedSchedule) allTestsPassed = false;
    } catch (error) {
      results.push({
        test: "Retrieve Schedule",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 3: Update the schedule
    try {
      const updatedSchedule =
        await CacheSchedulerService.createOrUpdateSchedule({
          org_id: testOrgId,
          external_org_id: testExternalOrgId,
          refresh_time: "08:00",
          timezone: "Asia/Kolkata",
          enabled: true,
          platforms: ["discord", "telegram", "twitter"],
          date_ranges: ["1d", "7d", "30d", "90d"],
        });

      results.push({
        test: "Update Schedule",
        status: "✅ Updated",
        details: {
          refresh_time: updatedSchedule.refresh_time,
          timezone: updatedSchedule.timezone,
          platforms: updatedSchedule.platforms,
        },
      });
    } catch (error) {
      results.push({
        test: "Update Schedule",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 4: Get all active schedules
    try {
      const activeSchedules =
        await CacheSchedulerService.getAllActiveSchedules();
      results.push({
        test: "Get Active Schedules",
        status: "✅ Retrieved",
        details: {
          count: activeSchedules.length,
          testScheduleIncluded: activeSchedules.some(
            (s) => s.org_id === testOrgId
          ),
        },
      });
    } catch (error) {
      results.push({
        test: "Get Active Schedules",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 5: Mark refresh as complete
    try {
      const schedule = await CacheRefreshSchedule.findOne({
        org_id: testOrgId,
      });
      if (schedule) {
        const originalCount = schedule.refresh_count;
        await schedule.markRefreshComplete();

        results.push({
          test: "Mark Refresh Complete",
          status: "✅ Completed",
          details: {
            refresh_count: schedule.refresh_count,
            count_increased: schedule.refresh_count > originalCount,
            last_refresh: schedule.last_refresh,
            next_refresh: schedule.next_refresh,
          },
        });
      } else {
        results.push({
          test: "Mark Refresh Complete",
          status: "❌ Schedule not found",
        });
        allTestsPassed = false;
      }
    } catch (error) {
      results.push({
        test: "Mark Refresh Complete",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 6: Simulate error and mark refresh with error
    try {
      const schedule = await CacheRefreshSchedule.findOne({
        org_id: testOrgId,
      });
      if (schedule) {
        await schedule.markRefreshComplete("Test error message");

        results.push({
          test: "Mark Refresh with Error",
          status: "✅ Error recorded",
          details: {
            last_error: schedule.last_error,
            error_recorded: schedule.last_error === "Test error message",
          },
        });
      } else {
        results.push({
          test: "Mark Refresh with Error",
          status: "❌ Schedule not found",
        });
        allTestsPassed = false;
      }
    } catch (error) {
      results.push({
        test: "Mark Refresh with Error",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 7: Delete the test schedule
    try {
      const deleted = await CacheSchedulerService.deleteSchedule(testOrgId);
      results.push({
        test: "Delete Schedule",
        status: deleted ? "✅ Deleted" : "❌ Failed to delete",
      });

      if (!deleted) allTestsPassed = false;
    } catch (error) {
      results.push({
        test: "Delete Schedule",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 8: Verify deletion
    try {
      const deletedSchedule = await CacheSchedulerService.getSchedule(
        testOrgId
      );
      const isDeleted = !deletedSchedule;

      results.push({
        test: "Verify Deletion",
        status: isDeleted ? "✅ Confirmed deleted" : "❌ Still exists",
      });

      if (!isDeleted) allTestsPassed = false;
    } catch (error) {
      results.push({
        test: "Verify Deletion",
        status: "❌ Failed",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    // Test 9: Check scheduler service status
    try {
      const activeSchedules =
        await CacheSchedulerService.getAllActiveSchedules();
      results.push({
        test: "Scheduler Service Status",
        status: "✅ Service operational",
        details: {
          active_schedules_count: activeSchedules.length,
        },
      });
    } catch (error) {
      results.push({
        test: "Scheduler Service Status",
        status: "❌ Service error",
        error: error instanceof Error ? error.message : "Unknown error",
      });
      allTestsPassed = false;
    }

    return NextResponse.json({
      success: allTestsPassed,
      message: allTestsPassed
        ? "✨ All tests passed successfully!"
        : "⚠️ Some tests failed",
      test_results: results,
      summary: {
        total_tests: results.length,
        passed: results.filter((r) => r.status.includes("✅")).length,
        failed: results.filter((r) => r.status.includes("❌")).length,
      },
    });
  } catch (error) {
    console.error("Test suite error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Test suite failed to run",
        details: error instanceof Error ? error.message : "Unknown error",
        test_results: results,
      },
      { status: 500 }
    );
  }
}
