import { ArrowRight, CheckCircle2, Clock, XCircle } from "lucide-react";

interface ActiveTasksCardProps {
  onOpenModal: () => void;
}

const ActiveTasksCard = ({ onOpenModal }: ActiveTasksCardProps) => {
  const tasks = [
    { id: 1, name: "Daily community digest", status: "success", channel: "Discord", meta: "Completed 2m ago" },
    { id: 2, name: "Welcome message automation", status: "pending", channel: "Telegram", meta: "Processing..." },
    { id: 3, name: "Cross-post to Twitter", status: "error", channel: "X (Twitter)", meta: "Failed - API Error" },
  ];

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "success":
        return {
          color: "text-ggreen",
          bg: "bg-ggreen/20",
          icon: <CheckCircle2 className="w-4 h-4" />,
          dot: "bg-ggreen"
        };
      case "pending":
        return {
          color: "text-[#F59E0B]",
          bg: "bg-[#F59E0B]/20",
          icon: <Clock className="w-4 h-4" />,
          dot: "bg-[#F59E0B]"
        };
      case "error":
        return {
          color: "text-gred",
          bg: "bg-gred/20",
          icon: <XCircle className="w-4 h-4" />,
          dot: "bg-gred"
        };
      default:
        return {
          color: "text-gmid",
          bg: "bg-gmid/20",
          icon: <Clock className="w-4 h-4" />,
          dot: "bg-gmid"
        };
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-6 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-md">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-lg font-semibold mb-1">Active Tasks</h3>
          <p className="text-xs text-muted-foreground">Currently Running · {tasks.length} tasks</p>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-accent"
        >
          Manage <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-3">
        {tasks.map((task) => {
          const config = getStatusConfig(task.status);
          return (
            <div 
              key={task.id} 
              className="group relative flex items-start gap-3 p-4 bg-accent rounded-lg hover:bg-accent/70 transition-all duration-200 cursor-pointer border border-transparent hover:border-border"
            >
              {/* Status Icon */}
              <div className={`${config.bg} ${config.color} p-2 rounded-lg flex-shrink-0 group-hover:scale-110 transition-transform`}>
                {config.icon}
              </div>
              
              {/* Content */}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between gap-2 mb-1">
                  <h4 className="text-sm font-medium leading-tight">{task.name}</h4>
                  <div className={`w-2 h-2 rounded-full ${config.dot} flex-shrink-0 mt-1.5 animate-pulse`} />
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium">{task.channel}</span>
                  <span className="text-border">•</span>
                  <span>{task.meta}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Stats Bar */}
      <div className="mt-4 pt-4 border-t border-border flex items-center justify-between text-xs">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-ggreen" />
          <span className="text-muted-foreground">1 completed</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          <span className="text-muted-foreground">1 running</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-gred" />
          <span className="text-muted-foreground">1 failed</span>
        </div>
      </div>
    </div>
  );
};

export default ActiveTasksCard;