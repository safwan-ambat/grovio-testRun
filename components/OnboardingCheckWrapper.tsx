import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getOnboardingData } from "@/action/getOnboardingStatus";

interface OnboardingCheckWrapperProps {
  children: React.ReactNode;
  redirectTo?: string;
}

// Paths that should skip onboarding checks
const SKIP_ONBOARDING_CHECK_PATHS = [
  "/moderation",
  "/analytics",
  "/insights",
  "/memory",
  "/settings",
  "/vio-mode",
];

export async function OnboardingCheckWrapper({
  children,
  redirectTo = "/onboarding",
}: OnboardingCheckWrapperProps) {
  // Get the current pathname from headers
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") || "";

  // Skip onboarding check for certain paths
  const shouldSkipCheck = SKIP_ONBOARDING_CHECK_PATHS.some((path) =>
    pathname.startsWith(path)
  );

  if (shouldSkipCheck) {
    console.log(`Skipping onboarding check for path: ${pathname}`);
    return <>{children}</>;
  }

  const isOnboardingCompleted = await getOnboardingData();

  console.log("=== OnboardingCheckWrapper Debug ===");
  console.log("Current pathname:", pathname);
  console.log("isOnboardingCompleted:", isOnboardingCompleted);
  console.log("Type of isOnboardingCompleted:", typeof isOnboardingCompleted);
  console.log("!isOnboardingCompleted:", !isOnboardingCompleted);
  console.log("redirectTo:", redirectTo);
  console.log("pathname === '/onboarding':", pathname === "/onboarding");
  console.log(
    "pathname includes 'onboarding':",
    pathname.includes("onboarding")
  );
  console.log("================================");

  // If user has completed onboarding and is trying to access onboarding page,
  // redirect them to dashboard
  if (isOnboardingCompleted && pathname === "/onboarding") {
    console.log("User has completed onboarding, redirecting to dashboard");
    redirect("/dashboard");
  }

  // If user hasn't completed onboarding and is NOT on the onboarding page,
  // redirect them to onboarding
  if (!isOnboardingCompleted && pathname !== "/onboarding") {
    console.log("Redirecting to:", redirectTo);
    redirect(redirectTo);
  }

  console.log("Returning children");
  return <>{children}</>;
}
