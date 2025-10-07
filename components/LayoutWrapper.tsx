"use client";

import { usePathname } from "next/navigation";
import { AppSidebar } from "@/components/app-sidebar";
import { Toaster } from "@/components/ui/toaster";

interface LayoutWrapperProps {
  children: React.ReactNode;
  userId: string | null;
}

export function LayoutWrapper({ children, userId }: LayoutWrapperProps) {
  const pathname = usePathname();

  // Check if we're on the onboarding page
  const isOnboarding = pathname?.includes("/onboarding");

  // Don't show sidebar on onboarding page
  if (isOnboarding) {
    return (
      <div className="flex min-h-screen bg-[#1E1E1E]">
        <div className="flex-1 min-w-0 min-h-screen transition-all duration-300 ease-out">
          {children}
        </div>
      </div>
    );
  }

  // Show sidebar for all other authenticated pages
  return (
    <div className="relative flex min-h-screen bg-[#1E1E1E]">
      <AppSidebar defaultExpanded={true} currentPath={pathname} />

      {/* Page content wrapper with responsive margin based on sidebar state */}
      <main
        className="flex-1 min-w-0 min-h-screen transition-all duration-300 ease-out"
        style={{ marginLeft: "var(--sidebar-width, 256px)" }}
      >
        {/* Content container - flexible for both scrollable and full-height layouts */}
        <div className="w-full">{children}</div>
        <Toaster />
      </main>
    </div>
  );
}
