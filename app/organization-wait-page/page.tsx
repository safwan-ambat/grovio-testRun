"use client";

import React, { useEffect, useState } from "react";
import { useAuth, useOrganizationList, useUser } from "@clerk/nextjs";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

const OrganizationWaitPage = () => {
  const { userId, orgId, isLoaded: authLoaded, isSignedIn } = useAuth();
  const { isLoaded: userLoaded } = useUser();
  const router = useRouter();
  const [isSettingOrg, setIsSettingOrg] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadingTimeout, setLoadingTimeout] = useState(false);

  const organizationList = useOrganizationList({
    userMemberships: {
      infinite: true,
    },
  });
  const {
    isLoaded: orgListLoaded,
    userMemberships,
    setActive,
  } = organizationList;

  // Set a timeout for loading
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!orgListLoaded) {
        console.log("Organization list loading timeout");
        setLoadingTimeout(true);
      }
    }, 5000); // 5 second timeout

    return () => clearTimeout(timer);
  }, [orgListLoaded]);

  // Check if we should consider it loaded (either actually loaded or timed out)
  const isEffectivelyLoaded =
    authLoaded && userLoaded && (orgListLoaded || loadingTimeout);

  // Function to set active organization
  const handleSetActiveOrg = async (organizationId: string) => {
    if (!setActive) {
      setError("setActive function not available");
      return;
    }

    setIsSettingOrg(true);
    setError(null);

    try {
      console.log("Setting active organization:", organizationId);
      await setActive({ organization: organizationId });
      console.log("Active organization set successfully");

      // Force a full page reload to ensure session is refreshed
      window.location.href = "/dashboard";
    } catch (err: any) {
      console.error("Error setting active organization:", err);
      setError(err.message || "Failed to set active organization");
      setIsSettingOrg(false);
    }
  };

  // Auto-set organization if user has exactly one membership
  useEffect(() => {
    if (!isEffectivelyLoaded || !isSignedIn || orgId) return;

    // Only auto-set if org list actually loaded (not timed out)
    if (
      orgListLoaded &&
      userMemberships.data &&
      userMemberships.data.length === 1
    ) {
      console.log("User has one membership, auto-setting as active");
      handleSetActiveOrg(userMemberships.data[0].organization.id);
    }
  }, [
    isEffectivelyLoaded,
    isSignedIn,
    orgId,
    orgListLoaded,
    userMemberships.data,
  ]);

  // If user already has an active org, redirect to dashboard
  useEffect(() => {
    if (authLoaded && orgId) {
      console.log("User already has active org, redirecting to dashboard");
      router.push("/dashboard");
    }
  }, [authLoaded, orgId, router]);

  // Function to force continue without setting org
  const forceContinue = () => {
    console.log("Force continuing to dashboard without setting org");
    window.location.href = "/dashboard";
  };

  // Show loading state only for a reasonable time
  if (!isEffectivelyLoaded && !loadingTimeout) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
        <div className="max-w-md w-full text-center">
          <div className="flex justify-center mb-6">
            <svg
              className="animate-spin h-10 w-10 text-primary"
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              ></circle>
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              ></path>
            </svg>
          </div>
          <h1 className="text-2xl font-bold mb-2">Loading...</h1>
          <p className="text-muted-foreground">
            Checking organization status...
          </p>
        </div>
      </div>
    );
  }

  // Check if user is not signed in
  if (!isSignedIn && authLoaded) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
        <div className="max-w-md w-full text-center">
          <h1 className="text-2xl font-bold mb-2">Not Signed In</h1>
          <p className="text-muted-foreground mb-4">
            Please sign in to continue.
          </p>
          <Button onClick={() => router.push("/")} variant="default">
            Go to Sign In
          </Button>
        </div>
      </div>
    );
  }

  const hasMemberships =
    orgListLoaded && userMemberships.data && userMemberships.data.length > 0;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background px-4">
      <div className="max-w-md w-full text-center">
        {!hasMemberships ? (
          <>
            <div className="flex justify-center mb-6">
              <svg
                className="animate-spin h-10 w-10 text-primary"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
                ></path>
              </svg>
            </div>
            <h1 className="text-2xl font-bold mb-2">
              Waiting for Organization Access
            </h1>
            <p className="text-muted-foreground mb-4">
              You&apos;ve successfully signed up! Please wait while an admin
              adds you to an organization.
            </p>
            <p className="text-sm text-muted-foreground mb-6">
              This page will automatically refresh every few seconds.
            </p>

            {/* Force continue button for edge cases */}
            {loadingTimeout && (
              <Button
                onClick={forceContinue}
                variant="outline"
                className="mb-4"
              >
                Continue Anyway →
              </Button>
            )}
          </>
        ) : (
          <>
            <h1 className="text-2xl font-bold mb-2">
              Select Your Organization
            </h1>
            <p className="text-muted-foreground mb-6">
              Please select an organization to continue:
            </p>

            {error && (
              <div className="mb-4 p-3 bg-red-900/50 border border-red-700 rounded">
                <p className="text-red-300 text-sm">{error}</p>
              </div>
            )}

            <div className="space-y-2">
              {userMemberships.data?.map((membership) => (
                <Button
                  key={membership.id}
                  onClick={() => handleSetActiveOrg(membership.organization.id)}
                  disabled={isSettingOrg}
                  variant="outline"
                  className="w-full justify-between"
                >
                  <span>{membership.organization.name}</span>
                  <span className="text-xs text-muted-foreground">
                    {membership.role}
                  </span>
                </Button>
              ))}
            </div>

            {isSettingOrg && (
              <p className="mt-4 text-sm text-muted-foreground">
                Setting organization, please wait...
              </p>
            )}
          </>
        )}

        {/* Manual refresh action */}
        <div className="mt-8 flex justify-center">
          <Button
            onClick={() => {
              userMemberships.revalidate?.();
              router.refresh();
            }}
            variant="outline"
            size="sm"
          >
            Refresh
          </Button>
        </div>
      </div>
    </div>
  );
};

export default OrganizationWaitPage;
