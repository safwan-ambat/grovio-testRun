import { useState } from "react";
import BaseModal from "./BaseModal";
import { Search, CheckCircle2, XCircle, Clock, ChevronLeft, ChevronRight } from "lucide-react";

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

  const statusConfig = {
    success: {
      icon: <CheckCircle2 className="w-3.5 h-3.5" />,
      color: "text-ggreen",
      bg: "bg-ggreen/10"
    },
    failed: {
      icon: <XCircle className="w-3.5 h-3.5" />,
      color: "text-gred",
      bg: "bg-gred/10"
    },
    pending: {
      icon: <Clock className="w-3.5 h-3.5" />,
      color: "text-gmid",
      bg: "bg-gmid/10"
    },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Execution Logs"
      subtitle="Last 24 Hours"
    >
      {/* Filters */}
      <div className="flex gap-2 flex-wrap mb-5">
        {filters.map((filter) => (
          <button
            key={filter}
            onClick={() => setActiveFilter(filter.toLowerCase())}
            className={`
              px-4 py-2.5 rounded-xl text-sm font-medium border border-transparent
              ${activeFilter === filter.toLowerCase()
                ? "bg-card text-foreground !border-border"
                : "bg-accent/30 text-muted-foreground border-transparent"
              }
            `}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search logs..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl text-sm focus:outline-none focus:border-accent"
        />
      </div>

      {/* Logs Table */}
      <div className="bg-card border border-border rounded-xl overflow-hidden">
        <div className="grid grid-cols-[90px_120px_1fr_120px_90px] gap-4 p-4 bg-accent/30 font-bold text-xs text-foreground/80 border-b border-border">
          <div>Time</div>
          <div>Channel</div>
          <div>Action</div>
          <div>Status</div>
          <div>Duration</div>
        </div>

        {logs.map((log, idx) => {
          const config = statusConfig[log.status as keyof typeof statusConfig];
          return (
            <div
              key={idx}
              className="grid grid-cols-[90px_120px_1fr_120px_90px] gap-4 p-4 border-b border-border/50 last:border-0 text-sm items-center"
            >
              <div className="text-muted-foreground font-medium">{log.time}</div>
              <div>
                <span className="px-2.5 py-1 bg-accent text-xs font-medium rounded-lg border border-border">
                  {log.channel}
                </span>
              </div>
              <div className="text-foreground/90">{log.action}</div>
              <div>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 ${config.bg} ${config.color} text-xs font-medium rounded-full border border-current/20`}>
                 
                  {log.status.charAt(0).toUpperCase() + log.status.slice(1)}
                </span>
              </div>
              <div className="text-muted-foreground font-medium">{log.duration}</div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-2 mt-6 pt-5 border-t border-border/50">
        <button className="p-2 bg-accent rounded-lg border border-border">
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button className="px-4 py-2 bg-accent text-foreground rounded-lg font-bold text-sm border-2 border-foreground/20">1</button>
        <button className="px-4 py-2 bg-accent rounded-lg text-sm border border-border">2</button>
        <button className="px-4 py-2 bg-accent rounded-lg text-sm border border-border">3</button>
        <button className="p-2 bg-accent rounded-lg border border-border">
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </BaseModal>
  );
};

export default ExecutionLogsModal;