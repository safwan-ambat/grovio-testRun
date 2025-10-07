import { useState } from "react";
import BaseModal from "./BaseModal";

interface ExecutionLogsModalProps {
  onClose: () => void;
}

const ExecutionLogsModal = ({ onClose }: ExecutionLogsModalProps) => {
  const [activeFilter, setActiveFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filters = ["All", "Content", "Moderation", "Automation", "Errors"];

  const logs = [
    { time: "18:25:34", channel: "Discord", action: 'Published: "Weekly Community Update"', status: "success", duration: "1.2s" },
    { time: "18:23:12", channel: "Discord", action: "Auto-moderated spam message", status: "success", duration: "0.3s" },
    { time: "18:20:45", channel: "Telegram", action: "Welcome message: @newuser123", status: "success", duration: "0.8s" },
    { time: "18:18:23", channel: "X (Twitter)", action: "Cross-post: Market Update", status: "failed", duration: "5.2s" },
    { time: "18:15:56", channel: "System", action: "Engagement analysis completed", status: "success", duration: "2.1s" },
    { time: "18:14:12", channel: "Discord", action: "Role assignment: @contributor456", status: "success", duration: "0.4s" },
    { time: "18:12:34", channel: "Farcaster", action: 'Published cast: "Daily Insight"', status: "success", duration: "1.8s" },
    { time: "18:10:15", channel: "Telegram", action: "Channel update broadcast", status: "pending", duration: "-" },
  ];

  const statusIcons = {
    success: "✅",
    failed: "❌",
    pending: "⏳",
  };

  const statusColors = {
    success: "text-success",
    failed: "text-destructive",
    pending: "text-warning",
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Execution Logs"
      subtitle="Last 24 Hours"
    >
      <div className="flex gap-2 flex-wrap mb-5">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter.toLowerCase())}
            className={`
              px-4 py-2 rounded-lg text-[13px] font-medium transition-all border
              ${activeFilter === filter.toLowerCase()
                ? "bg-primary text-primary-foreground border-primary"
                : "bg-muted/50 border-border hover:bg-muted"
              }
            `}
          >
            {filter}
          </button>
        ))}
      </div>

      <input
        type="text"
        placeholder="Search logs..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full px-3 py-2 bg-hover-bg border border-border rounded-lg text-sm mb-5 focus:outline-none focus:border-primary transition-colors"
      />

      <div className="bg-hover-bg rounded-lg overflow-hidden">
        <div className="grid grid-cols-[80px_120px_1fr_100px_80px] gap-4 p-3 bg-muted font-semibold text-xs text-muted-foreground border-b border-border">
          <div>Time</div>
          <div>Channel</div>
          <div>Action</div>
          <div>Status</div>
          <div>Duration</div>
        </div>

        {logs.map((log, idx) => (
          <div
            key={idx}
            className="grid grid-cols-[80px_120px_1fr_100px_80px] gap-4 p-3 border-b border-border/50 last:border-0 hover:bg-elevated transition-colors text-xs items-center"
          >
            <div className="text-muted-foreground">{log.time}</div>
            <div>
              <span className="px-2 py-0.5 bg-muted text-[10px] rounded">{log.channel}</span>
            </div>
            <div>{log.action}</div>
            <div className={statusColors[log.status as keyof typeof statusColors]}>
              {statusIcons[log.status as keyof typeof statusIcons]} {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
            </div>
            <div className="text-muted-foreground">{log.duration}</div>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-center gap-2 mt-6">
        <button className="px-3 py-2 bg-muted rounded text-xs hover:bg-muted/80 transition-colors">←</button>
        <button className="px-3 py-2 bg-primary text-primary-foreground rounded text-xs font-medium">1</button>
        <button className="px-3 py-2 bg-muted rounded text-xs hover:bg-muted/80 transition-colors">2</button>
        <button className="px-3 py-2 bg-muted rounded text-xs hover:bg-muted/80 transition-colors">3</button>
        <button className="px-3 py-2 bg-muted rounded text-xs hover:bg-muted/80 transition-colors">→</button>
      </div>
    </BaseModal>
  );
};

export default ExecutionLogsModal;
