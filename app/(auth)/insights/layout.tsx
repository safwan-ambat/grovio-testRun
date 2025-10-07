import type React from "react";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { DashboardProvider } from "@/app/contexts/DashboardContext";

export default function InsightsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <SidebarProvider>
      {/* <DashboardProvider> */}
      <SidebarInset className="flex flex-col">{children}</SidebarInset>
      {/* </DashboardProvider> */}
    </SidebarProvider>
  );
}
