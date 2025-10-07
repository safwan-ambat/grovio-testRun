"use client";

import type React from "react";
import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@clerk/nextjs";
import { SignupScreen } from "./onboarding/signup-screen";
import { OrganizationSetupScreen } from "./onboarding/organization-setup-screen";
import { ConnectChannelsScreen } from "./onboarding/connect-channels-screen";
import { MemoryScanScreen } from "./onboarding/memory-scan-screen";
import { ProgressStepper } from "./onboarding/progress-stepper";

export type BrandAsset = {
  originalName: string;
  s3Key: string;
  s3Url: string;
  contentType: string;
  size: number;
};

export type OnboardingData = {
  email: string;
  password: string;
  organizationName: string;
  websiteUrl: string;
  socialLinks: {
    discord?: string;
    telegram?: string;
    x?: string;
    linkedin?: string;
    farcaster?: string;
  };
  mission?: string;
  brandAssets?: BrandAsset[];
  connectedChannels: string[];
  discordServerInfo?: {
    serverId: string;
    serverName: string;
    connected: boolean;
  };
};
const steps = [
  "Organization Setup",
  "Connect Channels",
  "Memory Scan",
  "Complete",
];

export function OnboardingFlow() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { orgId, isLoaded } = useAuth();
  const [currentStep, setCurrentStep] = useState(0);
  const [isCheckingOrg, setIsCheckingOrg] = useState(true);
  const [data, setData] = useState<OnboardingData>({
    email: "",
    password: "",
    organizationName: "",
    websiteUrl: "",
    socialLinks: {},
    connectedChannels: [],
  });

  // Check if organization exists to determine the appropriate step
  const checkOrganizationStatus = async () => {
    // Wait until auth state is loaded to avoid flicker between steps
    if (!isLoaded) {
      setIsCheckingOrg(true);
      return;
    }

    // If there is no organization after auth is loaded, start from step 0
    if (!orgId) {
      setCurrentStep(0);
      setIsCheckingOrg(false);
      return;
    }

    try {
      const response = await fetch(`/api/onboarding`);
      if (response.ok) {
        const data = await response.json();
        if (data.organization && data.organization.organizationName) {
          // Check if organization setup step is completed
          if (data.organization.onboarding_step_completed >= 1) {
            // Organization setup is completed, move to connect channels step
            console.log("[OnboardingFlow] Organization setup completed, moving to step 1");
            setCurrentStep(1);
          } else {
            // Organization exists but setup not completed, start from step 0
            console.log("[OnboardingFlow] Organization exists but setup not completed, starting from step 0");
            setCurrentStep(0);
          }
          // Do not prefill any fields from server
        } else {
          // Organization doesn't exist, start from step 0
          console.log("[OnboardingFlow] Organization doesn't exist, starting from step 0");
          setCurrentStep(0);
        }
      } else {
        // Error checking organization, default to step 0
        console.log("[OnboardingFlow] Error checking organization, defaulting to step 0");
        setCurrentStep(0);
      }
    } catch (error) {
      console.error("[OnboardingFlow] Error checking organization status:", error);
      setCurrentStep(0);
    } finally {
      setIsCheckingOrg(false);
    }
  };

  // Check organization status when auth/org changes and auth is loaded
  useEffect(() => {
    if (!isLoaded) return;
    checkOrganizationStatus();
  }, [orgId, isLoaded]);

  // Handle redirect from Discord with state
  useEffect(() => {
    const step = searchParams.get("step");
    const stateData = searchParams.get("state_data");
    const discordConnected = searchParams.get("discord_connected");

    if (step && stateData) {
      try {
        const parsedStateData = JSON.parse(decodeURIComponent(stateData));
        console.log(
          "[OnboardingFlow] Restored state from Discord:",
          parsedStateData
        );

        // Restore the step
        const stepNumber = parseInt(step, 10);
        if (
          !isNaN(stepNumber) &&
          stepNumber >= 0 &&
          stepNumber < steps.length
        ) {
          setCurrentStep(stepNumber);
        }

        // Restore the data with Discord info
        if (parsedStateData.data) {
          setData((prev) => ({
            ...prev,
            ...parsedStateData.data,
            discordServerInfo:
              parsedStateData.discordServerInfo || prev.discordServerInfo,
            connectedChannels:
              discordConnected === "true"
                ? [...new Set([...prev.connectedChannels, "discord"])]
                : prev.connectedChannels,
          }));
        }

        // Clean up URL
        const newUrl = window.location.pathname;
        window.history.replaceState({}, "", newUrl);
      } catch (error) {
        console.error("[OnboardingFlow] Failed to parse state data:", error);
      }
    }
  }, [searchParams]);

  // Override organization check if Discord redirect is present
  useEffect(() => {
    const step = searchParams.get("step");
    const stateData = searchParams.get("state_data");
    
    if (step && stateData) {
      // Discord redirect takes precedence, stop checking organization
      setIsCheckingOrg(false);
    }
  }, [searchParams]);

  const updateData = (newData: Partial<OnboardingData>) => {
    setData((prev) => ({ ...prev, ...newData }));
  };

  const nextStep = () => {
    setCurrentStep(currentStep + 1);
    if (currentStep === 2) {
      // After memory scan, redirect to dashboard
      router.push("/dashboard");
    }
  };

  const renderStep = (step: number) => {
    const stepProps = {
      data,
      updateData,
      onNext: nextStep,
      currentStep: step,
    };

    switch (step) {
      case 0:
        return <OrganizationSetupScreen {...stepProps} />;
      case 1:
        return <ConnectChannelsScreen {...stepProps} />;
      case 2:
        return <MemoryScanScreen onComplete={nextStep} />;
      default:
        // Step 3 (Complete) and beyond redirect to dashboard page
        return null;
    }
  };

  // Show loading state while checking organization
  if (isCheckingOrg) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {currentStep < 3 && (
        <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
          <div className="container mx-auto px-4 py-6">
            <ProgressStepper steps={steps} currentStep={currentStep} />
          </div>
        </header>
      )}

      <main className="flex-1">
        <div key={currentStep} className="animate-fade-in">
          {renderStep(currentStep)}
        </div>
      </main>
    </div>
  );
}
