import { Calendar, Clock, ArrowRight } from "lucide-react";
import { ContentPipeline } from "@/app/(auth)/dashboard2/types";

interface ContentPipelineCardProps {
  data: ContentPipeline[];
  onOpenModal: () => void;
  onOpenCalendar: () => void;
}

const ContentPipelineCard = ({ data, onOpenModal, onOpenCalendar }: ContentPipelineCardProps) => {
  // Get today's date range
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  // Calculate scheduled today (scheduled or published status with today's date)
  const scheduledToday = data.filter(item => {
    if (item.scheduledFor) {
      const scheduledDate = new Date(item.scheduledFor);
      scheduledDate.setHours(0, 0, 0, 0);
      return scheduledDate.getTime() === today.getTime();
    }
    return false;
  }).length;

  // Calculate executed (published status)
  const executed = data.filter(item => item.status === 'published').length;

  // Calculate remaining (scheduled for today but not yet published)
  const remaining = scheduledToday - executed;

  // Calculate pending approval (review status)
  const pendingApproval = data.filter(item => item.status === 'review').length;

  // Calculate progress percentage
  const progressPercentage = scheduledToday > 0 ? (executed / scheduledToday) * 100 : 0;

  return (
    <div className="bg-card border border-border rounded-xl p-5 col-span-1  hover:border-accent transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-base font-semibold">Content Pipeline</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">Next 7 Days</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onOpenCalendar}
            className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
          >
            Calendar <ArrowRight className="w-3 h-3" />
          </button>
          <button
            onClick={onOpenModal}
            className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
          >
            View All <ArrowRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="p-4 bg-accent rounded-lg">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-ggray flex items-center justify-center">
              <Calendar className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xl font-semibold">{scheduledToday}</div>
              <div className="text-xs text-muted-foreground">Scheduled Today</div>
            </div>
          </div>
          
          <div className="h-1 bg-ggray rounded-full overflow-hidden mb-1">
            <div className="h-full bg-gradient-to-r from-ggray via-gvio/50 to-gvio/80" style={{ width: `${progressPercentage}%` }} />
          </div>
          
          <p className="text-[11px] text-muted-foreground">{executed} executed • {remaining} remaining</p>
        </div>

        <div className="p-4 bg-accent rounded-lg">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-ggray flex items-center justify-center">
              <Clock className="w-4 h-4 " />
            </div>
            <div>
              <div className="text-xl font-semibold">{pendingApproval}</div>
              <div className="text-xs text-muted-foreground">Pending Approval</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ContentPipelineCard;