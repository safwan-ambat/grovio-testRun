import { ArrowRight, CheckCircle2, Clock, XCircle } from "lucide-react";
import { Task } from "@/app/(auth)/dashboard2/types";

interface ActiveTasksCardProps {
  data: Task[];
  onOpenModal: () => void;
}

const ActiveTasksCard = ({ data, onOpenModal }: ActiveTasksCardProps) => {
  // Show only first 3 tasks for the card preview
  const displayTasks = data.slice(0, 3);

  // Calculate stats from all tasks
  const completedCount = data.filter(t => t.status === 'completed').length;
  const runningCount = data.filter(t => t.status === 'in-progress').length;
  const failedCount = data.filter(t => t.status === 'failed').length;

  const getStatusConfig = (status: Task['status']) => {
    switch (status) {
      case "completed":
        return {
          color: "",
          bg: "bg-ggray",
          icon: <CheckCircle2 className="w-4 h-4" />,
          dot: "bg-ggreen",
          displayStatus: "success"
        };
      case "in-progress":
        return {
          color: "",
          bg: "bg-ggray",
          icon: <Clock className="w-4 h-4" />,
          dot: "bg-[#F59E0B]",
          displayStatus: "pending"
        };
      case "failed":
        return {
          color: "",
          bg: "bg-ggray",
          icon: <XCircle className="w-4 h-4" />,
          dot: "bg-gred",
          displayStatus: "error"
        };
      case "pending":
        return {
          color: "",
          bg: "bg-ggray",
          icon: <Clock className="w-4 h-4" />,
          dot: "bg-gmid",
          displayStatus: "pending"
        };
      default:
        return {
          color: "",
          bg: "bg-ggray",
          icon: <Clock className="w-4 h-4" />,
          dot: "bg-gmid",
          displayStatus: "pending"
        };
    }
  };

  const getTaskMeta = (task: Task) => {
    if (task.status === 'completed') {
      return 'Completed';
    }
    if (task.status === 'in-progress') {
      return 'Processing...';
    }
    if (task.status === 'pending') {
      return 'Processing...';
    }
    if (task.status === 'failed') {
      return 'Failed - API Error';
    }
    return 'Processing...';
  };

  const getTaskChannel = (task: Task) => {
    // Use assignee as channel for display
    return task.assignee || 'System';
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-md">
      <div className="flex items-start justify-between mb-5">
        <div>
          <h3 className="text-lg font-semibold mb-1">Active Tasks</h3>
          <p className="text-xs text-muted-foreground">Currently Running · {displayTasks.length} tasks</p>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
        >
          Manage <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="space-y-3">
        {displayTasks.map((task) => {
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
                  <h4 className="text-sm font-medium leading-tight">{task.title}</h4>
                  <div className={`w-2 h-2 rounded-full ${config.dot} flex-shrink-0 mt-1.5 animate-pulse`} />
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-medium">{getTaskChannel(task)}</span>
                  <span className="text-border">•</span>
                  <span>{getTaskMeta(task)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Quick Stats Bar */}
      <div className="mt-4 pt-4 border-t border-border flex items-center  gap-6 text-xs">
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-ggreen" />
          <span className="text-muted-foreground">{completedCount} completed</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-[#F59E0B]" />
          <span className="text-muted-foreground">{runningCount} running</span>
        </div>
        <div className="flex items-center gap-1">
          <div className="w-2 h-2 rounded-full bg-gred" />
          <span className="text-muted-foreground">{failedCount} failed</span>
        </div>
      </div>
    </div>
  );
};

export default ActiveTasksCard;