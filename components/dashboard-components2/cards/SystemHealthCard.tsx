import { CheckCircle, Zap, ArrowRight, Activity, Server } from "lucide-react";

interface SystemHealthCardProps {
  onOpenModal: () => void;
}

const SystemHealthCard = ({ onOpenModal }: SystemHealthCardProps) => {
  return (
    <div className="bg-card border border-border rounded-xl p-6 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-md">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-accent">
            <Activity className="w-5 h-5 text-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">System Health</h3>
            <p className="text-xs text-muted-foreground">Real-time Status</p>
          </div>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-accent"
        >
          Monitor <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-3">
        {/* Uptime Card */}
        <div className="p-5 bg-accent rounded-lg border border-border hover:border-primary/50 transition-colors">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-background border border-border flex items-center justify-center">
                <CheckCircle className="w-5 h-5 text-foreground" />
              </div>
              <div>
                <div className="text-3xl font-bold">99.8%</div>
                <div className="text-xs text-muted-foreground">Uptime (24h)</div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary animate-pulse" />
              <span className="text-[10px] text-muted-foreground">Live</span>
            </div>
          </div>
        </div>

        {/* Response Time Card */}
        <div className="p-5 bg-accent rounded-lg border border-border">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-background border border-border flex items-center justify-center">
              <Zap className="w-5 h-5 text-foreground" />
            </div>
            <div className="flex-1">
              <div className="text-3xl font-bold mb-1">234ms</div>
              <div className="text-xs text-muted-foreground mb-2">Avg Response Time</div>
              <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
                <div className="h-full w-[23%] bg-primary rounded-full" />
              </div>
            </div>
          </div>
        </div>

        {/* System Status */}
        <div className="p-4 bg-accent rounded-lg border border-border">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <Server className="w-4 h-4 text-muted-foreground" />
              <span className="text-muted-foreground">All Systems Operational</span>
            </div>
            <div className="flex items-center gap-1">
              <div className="w-2 h-2 rounded-full bg-primary" />
              <span className="text-primary font-medium">Healthy</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SystemHealthCard;