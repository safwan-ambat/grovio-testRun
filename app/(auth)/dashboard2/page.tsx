'use client'
import { useState, useEffect } from "react";
import { RefreshCw, AlertCircle } from "lucide-react";
import ContentPipelineCard from "@/components/dashboard-components2/cards/ContentPipelineCard";
import ActiveTasksCard from "@/components/dashboard-components2/cards/ActiveTasksCard";
import LiveMetricsCard from "@/components/dashboard-components2/cards/LiveMetricsCard";
import ExecutionLogsCard from "@/components/dashboard-components2/cards/ExecutionLogsCard";
import AIInsightsCard from "@/components/dashboard-components2/cards/AIInsightsCard";
import ChannelPerformanceCard from "@/components/dashboard-components2/cards/ChannelPerformanceCard";
import ContentPipelineModal from "@/components/dashboard-components2/modals/ContentPipelineModal";
import TaskManagementModal from "@/components/dashboard-components2/modals/TaskManagementModal";
import LiveMetricsModal from "@/components/dashboard-components2/modals/LiveMetricsModal";

import ExecutionLogsModal from "@/components/dashboard-components2/modals/ExecutionLogsModal";
import AIInsightsModal from "@/components/dashboard-components2/modals/AIInsightsModal";
import ChannelPerformanceModal from "@/components/dashboard-components2/modals/ChannelPerformanceModal";
import ContentCalendarModal from "@/components/dashboard-components2/modals/ContentCalendarModal";

import { DashboardData } from "./types";
import { fetchDashboardData } from "./sampleData";

const Dashboard = () => {
  const [activeModal, setActiveModal] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Load initial data
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const data = await fetchDashboardData();
      setDashboardData(data);
    } catch (error) {
      console.error('Failed to load dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      const data = await fetchDashboardData();
      setDashboardData(data);
    } catch (error) {
      console.error('Failed to refresh dashboard:', error);
    } finally {
      setIsRefreshing(false);
    }
  };

  // Get the most recent alert with type 'warning' or 'error'
  const activeAlert = dashboardData?.alerts.find(
    alert => alert.type === 'warning' || alert.type === 'error'
  );

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4 text-primary" />
          <p className="text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (!dashboardData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center">
          <AlertCircle className="w-8 h-8 mx-auto mb-4 text-destructive" />
          <p className="text-muted-foreground">Failed to load dashboard data</p>
          <button
            onClick={loadDashboardData}
            className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex w-full bg-background mx-auto">
      <main className="flex-1 max-w-5xl mx-auto pt-6">
        {/* Dashboard Header */}
        <div className="pb-6 border-b border-border mb-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-muted-foreground">
                Monitor your community operations and automation in real-time
              </p>
            </div>
            
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2 px-3 py-2 bg-accent rounded-lg">
                <div className="w-2 h-2 rounded-full bg-ggreen animate-pulse" />
                <span className="text-xs text-muted-foreground">
                  {dashboardData.lastUpdated.toLocaleTimeString()}
                </span>
              </div>
              
              <button
                onClick={handleRefresh}
                disabled={isRefreshing}
                className="p-2.5 hover:bg-accent rounded-lg transition-colors border border-border disabled:opacity-50"
                aria-label="Refresh dashboard"
              >
                <RefreshCw className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`} />
              </button>
            </div>
          </div>
        </div>

        {/* Alert Banner - Only show if there's an active warning/error */}
        {activeAlert && (
          <div className={`mb-6 p-4 bg-[#F59E0B]/10 border border-[#F59E0B] rounded-lg flex items-start gap-3 shadow-sm ${
            activeAlert.type === 'error' ? 'bg-destructive/10 border-destructive' : ''
          }`}>
            <AlertCircle className={`w-5 h-5 flex-shrink-0 mt-0.5 ${
              activeAlert.type === 'error' ? 'text-destructive' : 'text-[#F59E0B]'
            }`} />
            <div className="flex-1">
              <p className="text-sm">
                <span className="font-semibold">{activeAlert.title}</span> - {activeAlert.message}
              </p>
            </div>
          </div>
        )}
        
        {/* First Row - Content Pipeline and Active Tasks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 pb-6">
          <ContentPipelineCard 
            data={dashboardData.contentPipeline}
            onOpenModal={() => setActiveModal("content-pipeline")} 
            onOpenCalendar={() => setActiveModal("calendar")} 
          />
          <ActiveTasksCard 
            data={dashboardData.tasks}
            onOpenModal={() => setActiveModal("tasks")} 
          />
        </div>
        
        {/* Second Row - Live Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-8 gap-4 mb-4 pb-6">
          <LiveMetricsCard 
            data={dashboardData.liveMetrics}
            onOpenModal={() => setActiveModal("metrics")} 
          />
        </div>
        
        {/* Third Row - Execution Logs and AI Insights */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4 pb-6">
          <ExecutionLogsCard 
            data={dashboardData.executionLogs}
            onOpenModal={() => setActiveModal("logs")} 
          />
          <AIInsightsCard 
            data={dashboardData.aiInsights}
            onOpenModal={() => setActiveModal("insights")} 
          />
        </div>
        
        {/* Channel Performance Card */}
        <ChannelPerformanceCard 
          data={dashboardData.channelPerformance}
          onOpenModal={() => setActiveModal("channels")} 
        />
        
        {/* Footer spacing */}
        <div className="h-8"></div>
      </main>

      {/* Modals */}
      {activeModal === "content-pipeline" && (
        <ContentPipelineModal 
          data={dashboardData.contentPipeline}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "calendar" && (
        <ContentCalendarModal 
          data={dashboardData.contentPipeline}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "tasks" && (
        <TaskManagementModal 
          data={dashboardData.tasks}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "metrics" && (
        <LiveMetricsModal 
          data={dashboardData.liveMetrics}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "system" && (
        <SystemHealthModal 
          data={dashboardData.systemHealth}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "logs" && (
        <ExecutionLogsModal 
          data={dashboardData.executionLogs}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "insights" && (
        <AIInsightsModal 
          data={dashboardData.aiInsights}
          onClose={() => setActiveModal(null)} 
        />
      )}
      {activeModal === "channels" && (
        <ChannelPerformanceModal 
          data={dashboardData.channelPerformance}
          onClose={() => setActiveModal(null)} 
        />
      )}
    </div>
  );
};

export default Dashboard;