"use client";

import { useEffect, useRef } from "react";

/**
 * Component that periodically triggers schedule checks
 * This is a workaround for serverless environments where intervals don't persist
 */
export function SchedulerTrigger() {
  const intervalRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const triggerScheduleCheck = async () => {
      try {
        const response = await fetch("/api/cache-schedule/trigger", {
          method: "GET",
          headers: {
            "x-internal-secret": "internal_scheduler_secret_2024",
          },
        });

        if (response.ok) {
          const data = await response.json();
          if (data.results > 0) {
            console.log(
              `✅ Schedule check: ${data.results} schedules processed`
            );
          }
        }
      } catch (error) {
        console.error("Schedule trigger error:", error);
      }
    };

    // Trigger immediately
    triggerScheduleCheck();

    // Set up interval to trigger every minute
    intervalRef.current = setInterval(triggerScheduleCheck, 60000);

    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return null; // This component doesn't render anything
}

export default SchedulerTrigger;
