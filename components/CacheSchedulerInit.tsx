"use client";

import { useEffect } from "react";

/**
 * Component to initialize the cache scheduler service when the app starts
 * This should be included in the root layout
 */
export function CacheSchedulerInit() {
  useEffect(() => {
    const initScheduler = async () => {
      try {
        const response = await fetch("/api/cache-schedule/init");
        const data = await response.json();

        if (data.success) {
          console.log("Cache scheduler initialized:", data.message);
        } else {
          console.error("Failed to initialize cache scheduler:", data.error);
        }
      } catch (error) {
        console.error("Error initializing cache scheduler:", error);
      }
    };

    // Initialize scheduler after a short delay to ensure app is ready
    const timeoutId = setTimeout(initScheduler, 2000);

    return () => clearTimeout(timeoutId);
  }, []);

  // This component doesn't render anything
  return null;
}

export default CacheSchedulerInit;
