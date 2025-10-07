'use client'
import { useState } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import ContentPipelineCard from "@/components/dashboard-components2/cards/ContentPipelineCard";
import ActiveTasksCard from "@/components/dashboard-components2/cards/ActiveTasksCard";
import LiveMetricsCard from "@/components/dashboard-components2/cards/LiveMetricsCard";
import SystemHealthCard from "@/components/dashboard-components2/cards/SystemHealthCard";
import ExecutionLogsCard from "@/components/dashboard-components2/cards/ExecutionLogsCard";
import AIInsightsCard from "@/components/dashboard-components2/cards/AIInsightsCard";
import ChannelPerformanceCard from "@/components/dashboard-components2/cards/ChannelPerformanceCard";
import ContentPipelineModal from "@/components/dashboard-components2/modals/ContentPipelineModal";
import TaskManagementModal from "@/components/dashboard-components2/modals/TaskManagementModal";
import LiveMetricsModal from "@/components/dashboard-components2/modals/LiveMetricsModal";
import SystemHealthModal from "@/components/dashboard-components2/modals/SystemHealthModal";
import ExecutionLogsModal from "@/components/dashboard-components2/modals/ExecutionLogsModal";
import AIInsightsModal from "@/components/dashboard-components2/modals/AIInsightsModal";
import ChannelPerformanceModal from "@/components/dashboard-components2/modals/ChannelPerformanceModal";
import ContentCalendarModal from "@/components/dashboard-components2/modals/ContentCalendarModal";



const Dashboard = () => {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState(new Date());

  const handleRefresh = () => {
    setIsRefreshing(true);
    setTimeout(() => {
      setLastUpdated(new Date());
      setIsRefreshing(false);
    }, 1000);
  };

  return (
    <div className="min-h-screen flex w-full bg-background">
      <main className="flex-1 p-4 md:p-6 lg:p-8 max-w-[1800px] mx-auto">
        {/* Dashboard Header */}
        <div className="pb-6 border-b border-border mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold mb-2 bg-gradient-to-r from-primary to-gblue bg-clip-text text-transparent">
                Operational Overview
              </h1>
              <p className="text-sm text-muted-foreground">
                Monitor your community operations and automation in real-time
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-accent rounded-lg">
                <div className="w-2 h-2 rounded-full bg-ggreen animate-pulse" />
                <span className="text-xs text-muted-foreground">
                  {lastUpdated.toLocaleTimeString()}
                </span>
              </div>
              
              <button
                onClick={handleRefresh}
                className="p-2.5 hover:bg-accent rounded-lg transition-colors border border-border"
                aria-label="Refresh dashboard"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Alert Banner */}
        <div className="mb-6 p-4 bg-[#F59E0B]/10 border  border-[#F59E0B] rounded-lg flex items-start gap-3 shadow-sm">
          <AlertCircle className="w-5 h-5 text-[#F59E0B] flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="text-sm">
              <span className="font-semibold">Discord API rate limit approaching</span> - 847/1000 requests used this hour
            </p>
          </div>
        </div>
        
        {/* First Row - Content Pipeline and Active Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 pb-6">
          <ContentPipelineCard 
            onOpenModal={() => setActiveModal("content-pipeline")} 
            onOpenCalendar={() => setActiveModal("calendar")} 
          />
          <ActiveTasksCard onOpenModal={() => setActiveModal("tasks")} />
        </div>
        
        {/* Second Row - Live Metrics and System Health */}
        <div className="grid grid-cols-1 md:grid-cols-8 gap-4 mb-4 pb-6">
          <LiveMetricsCard onOpenModal={() => setActiveModal("metrics")} />
          <SystemHealthCard onOpenModal={() => setActiveModal("system")} />
        </div>
        
        {/* Third Row - Execution Logs and AI Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 pb-6">
          <ExecutionLogsCard onOpenModal={() => setActiveModal("logs")} />
          <AIInsightsCard onOpenModal={() => setActiveModal("insights")} />
        </div>
        
        {/* Channel Performance Card */}
        <ChannelPerformanceCard onOpenModal={() => setActiveModal("channels")} />
        
        {/* Footer spacing */}
        <div className="h-8"></div>
      </main>

      {/* Modals */}
      {activeModal === "content-pipeline" && (
        <ContentPipelineModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "calendar" && (
        <ContentCalendarModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "tasks" && (
        <TaskManagementModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "metrics" && (
        <LiveMetricsModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "system" && (
        <SystemHealthModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "logs" && (
        <ExecutionLogsModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "insights" && (
        <AIInsightsModal onClose={() => setActiveModal(null)} />
      )}
      {activeModal === "channels" && (
        <ChannelPerformanceModal onClose={() => setActiveModal(null)} />
      )}
    </div>
  );
};

export default Dashboard;