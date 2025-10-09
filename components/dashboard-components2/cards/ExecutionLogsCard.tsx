import { ArrowRight, Activity, CheckCircle2, Shield, MessageSquare, Terminal, XCircle, AlertTriangle } from "lucide-react";
import { ExecutionLog } from "@/app/(auth)/dashboard2/types";

interface ExecutionLogsCardProps {
  data: ExecutionLog[];
  onOpenModal: () => void;
}

const ExecutionLogsCard = ({ data, onOpenModal }: ExecutionLogsCardProps) => {
  // Show only first 3 logs for the card preview
  const displayLogs = data.slice(0, 3);

  // Calculate stats
  const successfulCount = data.filter(log => log.status === 'success').length;
  const failedCount = data.filter(log => log.status === 'error').length;

  const getLogIcon = (action: string) => {
    const lowerAction = action.toLowerCase();
    if (lowerAction.includes('publish') || lowerAction.includes('post')) {
      return <MessageSquare className="w-4 h-4" />;
    }
    if (lowerAction.includes('moderation') || lowerAction.includes('filter')) {
      return <Shield className="w-4 h-4" />;
    }
    if (lowerAction.includes('message') || lowerAction.includes('welcome')) {
      return <MessageSquare className="w-4 h-4" />;
    }
    return <Terminal className="w-4 h-4" />;
  };

  const getStatusIcon = (status: ExecutionLog['status']) => {
    switch (status) {
      case "success":
        return <CheckCircle2 className="w-4 h-4 text-ggreen" />;
      case "error":
        return <XCircle className="w-4 h-4 text-destructive" />;
      case "warning":
        return <AlertTriangle className="w-4 h-4 text-[#F59E0B]" />;
      default:
        return <CheckCircle2 className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getChannelFromDetails = (details?: string, action?: string) => {
    if (!details && !action) return 'Discord';
    
    const text = `${action} ${details}`.toLowerCase();
    
    if (text.includes('twitter') || text.includes('tweet')) return 'Twitter';
    if (text.includes('telegram')) return 'Telegram';
    if (text.includes('farcaster')) return 'Farcaster';
    
    return 'Discord'; // Default to Discord
  };

  const formatTime = (date: Date) => {
    return date.toLocaleTimeString('en-US', { 
      hour: '2-digit', 
      minute: '2-digit',
      hour12: false 
    });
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
        {displayLogs.map((log) => (
          <div 
            key={log.id} 
            className="group relative flex items-start gap-4 p-4 bg-accent rounded-xl hover:bg-accent/70 transition-all duration-200 border border-transparent hover:border-border cursor-pointer"
          >
            {/* Icon */}
            <div className="flex-shrink-0 p-2 rounded-lg bg-ggray border border-border text-muted-foreground group-hover:scale-110 transition-transform">
              {getLogIcon(log.action)}
            </div>
            
            {/* Content */}
            <div className="flex-1 min-w-0">
              <p className="text-sm text-foreground leading-tight mb-2">{log.action}</p>
              <div className="flex items-center gap-2 text-[11px] text-muted-foreground flex-wrap">
                <span>{formatTime(log.timestamp)}</span>
                <span>•</span>
                <span className="px-2 py-0.5 border border-border rounded">
                  {getChannelFromDetails(log.details)}
                </span>
                <span>•</span>
                <span>Automated</span>
              </div>
            </div>

            {/* Status */}
            <div className="flex-shrink-0">
              {getStatusIcon(log.status)}
            </div>
          </div>
        ))}
      </div>

      {/* Stats Footer */}
      <div className="mt-5 pt-4 border-t border-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-primary" />
            <span className="text-muted-foreground">{successfulCount} successful</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-2 h-2 rounded-full bg-muted-foreground opacity-50" />
            <span className="text-muted-foreground">{failedCount} failed</span>
          </div>
        </div>
        <button className="text-primary hover:underline">Export Logs</button>
      </div>
    </div>
  );
};

export default ExecutionLogsCard;