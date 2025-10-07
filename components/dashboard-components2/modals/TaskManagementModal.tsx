import { useState } from "react";
import BaseModal from "./BaseModal";

interface TaskManagementModalProps {
  onClose: () => void;
}

const TaskManagementModal = ({ onClose }: TaskManagementModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = ["All Tasks", "Running", "Scheduled", "Completed", "Failed"];

  const tasks = [
    {
      name: "Daily Community Digest",
      status: "✅ Completed",
      channel: "Discord",
      lastRun: "2 minutes ago",
      nextRun: "Tomorrow 9:00 AM",
      successRate: "98.2%",
      avgDuration: "1.2s",
      actions: ["Edit", "Pause", "Stop"]
    },
    {
      name: "Welcome Message Automation",
      status: "🔄 Processing",
      channel: "Telegram",
      started: "5 minutes ago",
      progress: "Processing user @newbie123",
      successRate: "99.7%",
      avgDuration: "0.8s",
      actions: ["View", "Pause"]
    },
    {
      name: "Cross-post to Twitter",
      status: "❌ Failed",
      channel: "X (Twitter)",
      failedAt: "18 minutes ago",
      error: "API Rate Limited",
      successRate: "94.1%",
      nextRetry: "In 12 minutes",
      actions: ["Retry", "Configure", "Disable"]
    },
  ];

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Task Management"
    >
      <div className="flex gap-1 bg-elevated p-1.5 border border-border rounded-xl mb-5">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2 rounded-lg text-[13px] font-medium transition-all
              ${activeTab === tab.toLowerCase().replace(" ", "-")
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted/50"
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="space-y-3">
        {tasks.map((task, idx) => (
          <div key={idx} className="bg-hover-bg rounded-lg p-4">
            <div className="flex items-start justify-between mb-4">
              <h4 className="font-semibold text-sm">{task.name}</h4>
              <div className="flex gap-2">
                {task.actions.map((action) => (
                  <button
                    key={action}
                    className={`
                      px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:-translate-y-0.5
                      ${action.includes("Disable")
                        ? "bg-destructive/20 text-destructive hover:bg-destructive/30"
                        : action.includes("Retry")
                        ? "bg-primary/20 text-primary hover:bg-primary/30"
                        : "bg-muted hover:bg-muted/80"
                      }
                    `}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
              <div>
                <div className="text-muted-foreground mb-1">Status</div>
                <div>{task.status}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Channel</div>
                <div>{task.channel}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">{task.lastRun ? "Last Run" : task.started ? "Started" : "Failed At"}</div>
                <div>{task.lastRun || task.started || task.failedAt}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">{task.nextRun ? "Next Run" : task.progress ? "Progress" : "Error"}</div>
                <div>{task.nextRun || task.progress || task.error}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">Success Rate</div>
                <div>{task.successRate}</div>
              </div>
              <div>
                <div className="text-muted-foreground mb-1">{task.avgDuration ? "Avg Duration" : "Next Retry"}</div>
                <div>{task.avgDuration || task.nextRetry}</div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </BaseModal>
  );
};

export default TaskManagementModal;
