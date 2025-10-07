import { auth } from "@clerk/nextjs/server";
import { OnboardingCheckWrapper } from "@/components/OnboardingCheckWrapper";
import { LayoutWrapper } from "@/components/LayoutWrapper";
import { DashboardProvider } from "@/app/contexts/DashboardContext";

export default async function OnboardingLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  return (
    <OnboardingCheckWrapper>
      {/* <DashboardProvider> */}
      {/* <LayoutWrapper userId={userId || ""}> */}
      {children}
      {/* </LayoutWrapper> */}
      {/* </DashboardProvider> */}
    </OnboardingCheckWrapper>
  );
}
