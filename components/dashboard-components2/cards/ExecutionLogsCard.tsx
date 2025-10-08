import { ArrowRight, Activity, CheckCircle2, Shield, MessageSquare, Terminal } from "lucide-react";

interface ExecutionLogsCardProps {
  onOpenModal: () => void;
}

const ExecutionLogsCard = ({ onOpenModal }: ExecutionLogsCardProps) => {
  const logs = [
    { 
      time: "18:25", 
      action: 'Published: "Weekly Community Update"', 
      channel: "Discord",
      type: "publish",
      status: "success"
    },
    { 
      time: "18:23", 
      action: "Auto-moderated spam message", 
      channel: "Discord",
      type: "moderation",
      status: "success"
    },
    { 
      time: "18:20", 
      action: "Welcome message: @newuser123", 
      channel: "Telegram",
      type: "message",
      status: "success"
    },
  ];

  const getLogIcon = (type: string) => {
    switch (type) {
      case "publish":
        return <MessageSquare className="w-4 h-4" />;
      case "moderation":
        return <Shield className="w-4 h-4" />;
      case "message":
        return <MessageSquare className="w-4 h-4" />;
      default:
        return <Terminal className="w-4 h-4" />;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "text-ggreen";
      case "failed":
        return "text-destructive";
      default:
        return "text-muted-foreground";
    }
  };

  return (
    <div className="bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-md transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent flex items-center justify-center">
            <Activity className="w-5 h-5 text-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Execution Logs</h3>
            <p className="text-xs text-muted-foreground">Last 24 Hours Activity</p>
          </div>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
        >
          View All <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Logs */}
      <div className="space-y-3 max-h-[300px] overflow-y-auto">
        {logs.map((log, idx) => (
          <div 
            key={idx} 
            className="group relative flex items-start gap-4 p-4 bg-accent rounded-xl hover:bg-accent/70 transition-all duration-200 border border-transparent hover:border-border cursor-pointer"
          >
            {/* Icon */}
            <div className="flex-shrink-0 p-2 rounded-lg bg-ggray border border-border text-muted-foreground group-hover:scale-110 transition-transform">
              {getLogIcon(log.type)}
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground leading-tight mb-2">{log.action}</p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                <span>{log.time}</span>
                <span>•</span>
                <span className="px-2 py-0.5 border border-border rounded">{log.channel}</span>
                <span>•</span>
                <span>Automated</span>
              </div>
            </div>

            {/* Status */}
            <div className={`flex-shrink-0 ${getStatusColor(log.status)}`}>
              <CheckCircle2 className="w-4 h-4" />
            </div>
          </div>
        ))}
      </div>

      {/* Stats Footer */}
      <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-muted-foreground">147 successful</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-muted-foreground opacity-50" />
            <span className="text-muted-foreground">0 failed</span>
          </div>
        </div>
        <button className="text-primary hover:underline">Export Logs</button>
      </div>
    </div>
  );
};

export default ExecutionLogsCard;
