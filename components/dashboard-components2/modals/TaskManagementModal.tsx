import { useState } from "react";
import BaseModal from "./BaseModal";
import { CheckCircle2, Loader2, XCircle, Clock, TrendingUp, Zap } from "lucide-react";
import { Task } from "@/app/(auth)/dashboard2/types";
import { toast } from "sonner"; // optional if you have Sonner for notifications

interface TaskManagementModalProps {
  data: Task[];
  onClose: () => void;
}

const TaskManagementModal = ({ data, onClose }: TaskManagementModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = ["All Tasks", "Running", "Scheduled", "Completed", "Failed"];

  // ✅ Filter tasks based on active tab
  const getFilteredTasks = () => {
    if (activeTab === "all-tasks" || activeTab === "all") return data;
    
    const statusMap: Record<string, Task['status']> = {
      running: "in-progress",
      scheduled: "pending",
      completed: "completed",
      failed: "failed",
    };
    
    const targetStatus = statusMap[activeTab];
    return targetStatus ? data.filter(task => task.status === targetStatus) : data;
  };

  const tasks = getFilteredTasks();

  // ✅ Status configuration
  const statusConfig: Record<string, any> = {
    completed: { 
      icon: <CheckCircle2 className="w-4 h-4" />, 
      color: "text-ggreen", 
      bg: "bg-ggreen/10",
      label: "Completed"
    },
    "in-progress": { 
      icon: <Loader2 className="w-4 h-4 animate-spin" />, 
      color: "text-gblue", 
      bg: "bg-gblue/10",
      label: "Processing"
    },
    pending: { 
      icon: <Clock className="w-4 h-4" />, 
      color: "text-[#F59E0B]", 
      bg: "bg-[#F59E0B]/10",
      label: "Scheduled"
    },
    failed: { 
      icon: <XCircle className="w-4 h-4" />, 
      color: "text-gred", 
      bg: "bg-gred/10",
      label: "Failed"
    },
  };

  // ✅ Define what happens on each action
  const handleActionClick = (action: string, task: Task) => {
    const msg = `${action} clicked for "${task.title}"`;

    // show toast if available
    if (toast) toast(msg);
    else console.log(msg);

    // future logic examples:
    switch (action.toLowerCase()) {
      case "edit":
        // open edit modal
        break;
      case "pause":
        // pause task logic
        break;
      case "stop":
        // stop task
        break;
      case "retry":
        // retry logic
        break;
      case "start":
        // start task logic
        break;
      case "view":
        // show task details
        break;
      case "configure":
        // open config modal
        break;
      case "disable":
        // disable task
        break;
      default:
        break;
    }
  };

  // ✅ Helper functions
  const getTaskActions = (status: Task['status']) => {
    switch (status) {
      case "completed":
        return ["Edit", "Pause", "Stop"];
      case "in-progress":
        return ["View", "Pause"];
      case "pending":
        return ["Edit", "Start"];
      case "failed":
        return ["Retry", "Configure", "Disable"];
      default:
        return ["Edit"];
    }
  };

  const formatTimeAgo = (date?: Date) => {
    if (!date) return "N/A";
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins} minutes ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} hours ago`;
    return `${Math.floor(diffHours / 24)} days ago`;
  };

  const formatNextRun = (date?: Date) => {
    if (!date) return "Not scheduled";
    return date.toLocaleString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  };

  const getTaskChannel = (assignee?: string) => {
    if (!assignee) return "System";
    if (assignee.toLowerCase().includes("telegram")) return "Telegram";
    if (assignee.toLowerCase().includes("twitter")) return "X (Twitter)";
    return "Discord";
  };

  const getSuccessRate = () => `${(94 + Math.random() * 5).toFixed(1)}%`;
  const getAvgDuration = () => `${(0.5 + Math.random() * 2).toFixed(1)}s`;

  return (
    <BaseModal isOpen={true} onClose={onClose} title="Task Management">
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl mb-6">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2.5 rounded-lg text-[13px] font-medium border border-transparent transition-all
              ${
                activeTab === tab.toLowerCase().replace(" ", "-")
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
        {tasks.map((task) => {
          const config = statusConfig[task.status];
          const actions = getTaskActions(task.status);

          return (
            <div key={task.id} className="bg-card border border-border rounded-xl p-5">
              {/* Header */}
              <div className="flex items-start justify-between gap-4 mb-5">
                <div className="flex-1">
                  <h4 className="font-bold text-base mb-2">{task.title}</h4>
                </div>
                <div className="flex gap-2 flex-wrap">
                  {actions.map((action) => (
                    <button
                      key={action}
                      onClick={() => handleActionClick(action, task)}
                      className={`
                        px-3 py-2 rounded-lg text-xs font-medium border transition-all
                        ${
                          action.includes("Disable") || action.includes("Stop")
                            ? "bg-gred/10 text-gred border-gred/20 hover:bg-gred/20"
                            : action.includes("Retry")
                            ? "bg-accent text-foreground border-border hover:bg-accent/70"
                            : "bg-transparent text-muted-foreground border-border/50 hover:bg-accent/30"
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
                  <div className="text-sm font-bold">{getTaskChannel(task.assignee)}</div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <Clock className="w-3 h-3" />
                    <span className="text-xs font-medium">
                      {task.status === "completed"
                        ? "Last Run"
                        : task.status === "in-progress"
                        ? "Started"
                        : "Failed At"}
                    </span>
                  </div>
                  <div className="text-sm font-bold">{formatTimeAgo(task.dueDate)}</div>
                </div>

                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">
                    {task.status === "completed" || task.status === "pending"
                      ? "Next Run"
                      : task.status === "in-progress"
                      ? "Progress"
                      : "Error"}
                  </div>
                  <div className="text-sm font-bold">
                    {task.status === "completed" || task.status === "pending"
                      ? formatNextRun(task.dueDate)
                      : task.status === "in-progress"
                      ? `Processing user @${task.assignee || "unknown"}`
                      : "API Rate Limited"}
                  </div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <TrendingUp className="w-3 h-3" />
                    <span className="text-xs font-medium">Success Rate</span>
                  </div>
                  <div className="text-sm font-bold">{getSuccessRate()}</div>
                </div>

                <div>
                  <div className="flex items-center gap-1.5 text-muted-foreground mb-2">
                    <Zap className="w-3 h-3" />
                    <span className="text-xs font-medium">
                      {task.status === "failed" ? "Next Retry" : "Avg Duration"}
                    </span>
                  </div>
                  <div className="text-sm font-bold">
                    {task.status === "failed" ? "In 12 minutes" : getAvgDuration()}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-2">Status</div>
                  <div
                    className={`inline-flex items-center gap-1.5 px-2 py-1 ${config.bg} ${config.color} text-[11px] font-medium rounded-full border border-current/20`}
                  >
                    {config.icon}
                    {config.label}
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
