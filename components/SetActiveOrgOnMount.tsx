"use client";

import { useEffect, useState } from "react";
import { useAuth, useOrganizationList } from "@clerk/nextjs";
import { useRouter } from "next/navigation";

export function SetActiveOrgOnMount() {
  const { orgId, isLoaded: authLoaded } = useAuth();
  const router = useRouter();
  const [hasAttempted, setHasAttempted] = useState(false);
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  const { isLoaded, userMemberships, setActive } = useOrganizationList({
    userMemberships: {
      infinite: true,
    },
  });

  // Set a timeout for organization list loading
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!isLoaded) {
        console.log("Organization list loading timeout in SetActiveOrgOnMount");
        setLoadingTimeout(true);
      }
    }, 5000); // 5 second timeout

    return () => clearTimeout(timer);
  }, [isLoaded]);

  useEffect(() => {
    // Wait for auth to load first
    if (!authLoaded) return;

    // If already has attempted or has an orgId, don't retry
    if (hasAttempted || orgId) return;

    // If loading timed out and still no org list, redirect to wait page
    if (loadingTimeout && !isLoaded) {
      console.log("Organization list failed to load, redirecting to wait page");
      router.push("/organization-wait-page");
      setHasAttempted(true);
      return;
    }

    // Wait for org list to load (unless timed out)
    if (!isLoaded && !loadingTimeout) return;

    async function trySetActiveOrg() {
      // If no orgId but user has memberships
      if (
        !orgId &&
        userMemberships.data &&
        userMemberships.data.length > 0 &&
        setActive
      ) {
        console.log(
          "No active org but user has memberships, setting first org as active..."
        );

        try {
          const firstOrg = userMemberships.data[0].organization;
          await setActive({ organization: firstOrg.id });
          console.log("Successfully set active organization");

          // Reload the page to get fresh session
          window.location.reload();
        } catch (error) {
          console.error("Failed to set active organization:", error);
          // If we can't set active org, redirect to wait page
          router.push("/organization-wait-page");
        }
      } else if (
        !orgId &&
        userMemberships.data &&
        userMemberships.data.length === 0
      ) {
        // No memberships, redirect to wait page
        console.log(
          "No organization memberships found, redirecting to wait page"
        );
        router.push("/organization-wait-page");
      } else if (!orgId && (!userMemberships.data || !setActive)) {
        // Organization data not available, redirect to wait page
        console.log(
          "Organization data not available, redirecting to wait page"
        );
        router.push("/organization-wait-page");
      }

      setHasAttempted(true);
    }

    trySetActiveOrg();
  }, [
    authLoaded,
    isLoaded,
    loadingTimeout,
    orgId,
    userMemberships.data,
    setActive,
    router,
    hasAttempted,
  ]);

  return null;
}
