import { useState } from "react";
import BaseModal from "./BaseModal";
import { Search, Clock, CheckCircle2, XCircle, FileText, ChevronLeft, ChevronRight } from "lucide-react";

interface ContentPipelineModalProps {
  onClose: () => void;
}

const ContentPipelineModal = ({ onClose }: ContentPipelineModalProps) => {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const tabs = ["All Content", "Scheduled", "Published", "Draft", "Failed"];
  
  const contentItems = [
    {
      id: 1,
      title: "Weekly Community Roundup #47",
      meta: "Scheduled for Tomorrow 9:00 AM | Discord, Telegram",
      status: "scheduled",
      actions: ["Edit", "Preview", "Cancel"]
    },
    {
      id: 2,
      title: "New Feature Announcement: Advanced Analytics",
      meta: "Published 2 hours ago | X (Twitter), Discord",
      status: "published",
      actions: ["View Stats", "Boost"]
    },
    {
      id: 3,
      title: "AMA Session with the Team",
      meta: "Scheduled for Today 6:00 PM | Discord, Telegram",
      status: "scheduled",
      actions: ["Edit", "Reschedule", "Cancel"]
    },
    {
      id: 4,
      title: "Market Update: Q3 Results",
      meta: "Failed 1 hour ago - API Rate Limit | X (Twitter)",
      status: "failed",
      actions: ["Retry", "Edit", "Delete"]
    },
    {
      id: 5,
      title: "Partnership Announcement Draft",
      meta: "Last edited yesterday | Pending approval",
      status: "draft",
      actions: ["Continue Editing", "Schedule"]
    },
  ];

  const statusStyles = {
    scheduled: { 
      bg: "bg-accent/50", 
      text: "text-foreground/80", 
      
      icon: <Clock className="w-3.5 h-3.5" />
    },
    published: { 
      bg: "bg-accent/50", 
      text: "text-foreground/80", 
      border: "border-l-border",
      icon: <CheckCircle2 className="w-3.5 h-3.5" />
    },
    failed: { 
      bg: "bg-gred/10", 
      text: "text-gred", 
      border: "border-l-gred",
      icon: <XCircle className="w-3.5 h-3.5" />
    },
    draft: { 
      bg: "bg-accent/50", 
      text: "text-muted-foreground", 
      border: "border-l-border",
      icon: <FileText className="w-3.5 h-3.5" />
    },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Content Pipeline Management"
      subtitle="Next 7 Days"
    >
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl mb-5">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all border border-transparent
              ${activeTab === tab.toLowerCase().replace(" ", "-")
                ? "bg-card text-foreground !border-border shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Search Bar */}
      <div className="relative mb-6">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <input
          type="text"
          placeholder="Search content..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-xl text-sm focus:outline-none focus:border-gblue/50 transition-all"
        />
      </div>

      {/* Content Items */}
      <div className="space-y-3 mb-6">
        {contentItems.map((item) => {
          const styles = statusStyles[item.status as keyof typeof statusStyles];
          return (
            <div
              key={item.id}
              className={`p-5 bg-card rounded-xl border border-border `}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div className="flex-1 min-w-0">
                  <h4 className="font-bold text-base mb-2">
                    {item.title}
                  </h4>
                  <div className="text-sm text-muted-foreground mb-3">
                    {item.meta}
                  </div>
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 ${styles.bg} ${styles.text} text-[11px] font-bold uppercase rounded-lg border border-current/20`}>
                    {styles.icon}
                    {item.status}
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-3 border-t border-border/50">
                {item.actions.map((action, idx) => (
                  <button
                    key={action}
                    className={`
                      px-3 py-2 rounded-lg text-xs font-medium border
                      ${action.includes("Delete") || action.includes("Cancel")
                        ? "bg-gred/10 text-gred border-gred/20"
                        : idx === 0
                        ? "bg-accent text-foreground border-border"
                        : "bg-transparent text-muted-foreground border-border/50"
                      }
                    `}
                  >
                    {action}
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Pagination */}
      <div className="flex items-center justify-center gap-2 pt-5 border-t border-border/50">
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

export default ContentPipelineModal;