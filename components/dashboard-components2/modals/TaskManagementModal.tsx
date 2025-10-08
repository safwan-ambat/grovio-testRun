import { useState } from "react";
import BaseModal from "./BaseModal";
import { CheckCircle2, Loader2, XCircle, Clock, TrendingUp, Zap } from "lucide-react";

interface TaskManagementModalProps {
  onClose: () => void;
}

const TaskManagementModal = ({ onClose }: TaskManagementModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = ["All Tasks", "Running", "Scheduled", "Completed", "Failed"];

  const tasks = [
    {
      name: "Daily Community Digest",
      status: "completed",
      statusLabel: "Completed",
      channel: "Discord",
      lastRun: "2 minutes ago",
      nextRun: "Tomorrow 9:00 AM",
      successRate: "98.2%",
      avgDuration: "1.2s",
      actions: ["Edit", "Pause", "Stop"]
    },
    {
      name: "Welcome Message Automation",
      status: "running",
      statusLabel: "Processing",
      channel: "Telegram",
      started: "5 minutes ago",
      progress: "Processing user @newbie123",
      successRate: "99.7%",
      avgDuration: "0.8s",
      actions: ["View", "Pause"]
    },
    {
      name: "Cross-post to Twitter",
      status: "failed",
      statusLabel: "Failed",
      channel: "X (Twitter)",
      failedAt: "18 minutes ago",
      error: "API Rate Limited",
      successRate: "94.1%",
      nextRetry: "In 12 minutes",
      actions: ["Retry", "Configure", "Disable"]
    },
  ];

  const statusConfig = {
    completed: { 
      icon: <CheckCircle2 className="w-4 h-4" />, 
      color: "text-ggreen", 
      bg: "bg-ggreen/10",
      border: "border-l-ggreen"
    },
    running: { 
      icon: <Loader2 className="w-4 h-4 animate-spin" />, 
      color: "text-gblue", 
      bg: "bg-gblue/10",
      border: "border-l-gblue"
    },
    failed: { 
      icon: <XCircle className="w-4 h-4" />, 
      color: "text-gred", 
      bg: "bg-gred/10",
      border: "border-l-gred"
    },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Task Management"
    >
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2.5 rounded-lg text-[13px] font-medium border border-transparent
              ${activeTab === tab.toLowerCase().replace(" ", "-")
                ? "bg-card text-foreground !border-border shadow-sm"
                : "text-muted-foreground"
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Tasks List */}
      <div className="space-y-4">
        {tasks.map((task, idx) => {
          const config = statusConfig[task.status as keyof typeof statusConfig];
          return (
            <div 
              key={idx} 
              className={`bg-card border border-border rounded-xl p-5 `}
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex-1">
                  <h4 className="font-bold text-base mb-2">{task.name}</h4>
                </div>
                <div className="flex gap-2">
                  {task.actions.map((action) => (
                    <button
                      key={action}
                      className={`
                        px-3 py-2 rounded-lg text-xs font-medium border
                        ${action.includes("Disable") || action.includes("Stop")
                          ? "bg-gred/10 text-gred border-gred/20"
                          : action.includes("Retry")
                          ? "bg-accent text-foreground border-border"
                          : "bg-transparent text-muted-foreground border-border/50"
                        }
                      `}
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>

              {/* Task Details Grid */}
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-5 pt-4 border-t border-border/50">
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">Channel</div>
                  <div className="text-sm font-bold">{task.channel}</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <Clock className="w-3 h-3" />
                    <span className="text-xs font-medium">
                      {task.lastRun ? "Last Run" : task.started ? "Started" : "Failed At"}
                    </span>
                  </div>
                  <div className="text-sm font-bold">{task.lastRun || task.started || task.failedAt}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">
                    {task.nextRun ? "Next Run" : task.progress ? "Progress" : "Error"}
                  </div>
                  <div className="text-sm font-bold">{task.nextRun || task.progress || task.error}</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <TrendingUp className="w-3 h-3" />
                    <span className="text-xs font-medium">Success Rate</span>
                  </div>
                  <div className="text-sm font-bold">{task.successRate}</div>
                </div>
                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <Zap className="w-3 h-3" />
                    <span className="text-xs font-medium">
                      {task.avgDuration ? "Avg Duration" : "Next Retry"}
                    </span>
                  </div>
                  <div className="text-sm font-bold">{task.avgDuration || task.nextRetry}</div>
                </div>
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">Status</div>
                  <div className={`inline-flex items-center gap-1.5 px-2 py-1 ${config.bg} ${config.color} text-[11px] font-medium rounded-full border border-current/20`}>
                    
                    {task.statusLabel}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </BaseModal>
  );
};

export default TaskManagementModal;