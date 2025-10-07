import { auth } from "@clerk/nextjs/server";
import { OnboardingCheckWrapper } from "@/components/OnboardingCheckWrapper";
import { LayoutWrapper } from "@/components/LayoutWrapper";
import { DashboardProvider } from "@/app/contexts/DashboardContext";
import { GrovioProvider } from "@/context/CreateContext";
export default async function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { userId } = await auth();

  return (
    <OnboardingCheckWrapper>
      <GrovioProvider>
        <DashboardProvider>
          <LayoutWrapper userId={userId}>{children}</LayoutWrapper>
        </DashboardProvider>
      </GrovioProvider>
    </OnboardingCheckWrapper>
  );
}
