import { useState } from "react";
import BaseModal from "./BaseModal";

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
      meta: "📅 Scheduled for Tomorrow 9:00 AM | 📱 Discord, Telegram",
      status: "scheduled",
      actions: ["Edit", "Preview", "Cancel"]
    },
    {
      id: 2,
      title: "New Feature Announcement: Advanced Analytics",
      meta: "✅ Published 2 hours ago | 🐦 X (Twitter), 📱 Discord",
      status: "published",
      actions: ["View Stats", "Boost"]
    },
    {
      id: 3,
      title: "AMA Session with the Team",
      meta: "📅 Scheduled for Today 6:00 PM | 📱 Discord, ✈️ Telegram",
      status: "scheduled",
      actions: ["Edit", "Reschedule", "Cancel"]
    },
    {
      id: 4,
      title: "Market Update: Q3 Results",
      meta: "❌ Failed 1 hour ago - API Rate Limit | 🐦 X (Twitter)",
      status: "failed",
      actions: ["Retry", "Edit", "Delete"]
    },
    {
      id: 5,
      title: "Partnership Announcement Draft",
      meta: "📝 Last edited yesterday | Pending approval",
      status: "draft",
      actions: ["Continue Editing", "Schedule"]
    },
  ];

  const statusStyles = {
    scheduled: { bg: "bg-warning/10", text: "text-warning", border: "border-l-warning" },
    published: { bg: "bg-success/10", text: "text-success", border: "border-l-success" },
    failed: { bg: "bg-destructive/10", text: "text-destructive", border: "border-l-destructive" },
    draft: { bg: "bg-muted/30", text: "text-muted-foreground", border: "border-l-muted" },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Content Pipeline Management"
      subtitle="Next 7 Days"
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

      <input
        type="text"
        placeholder="Search content..."
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        className="w-full px-3 py-2 bg-hover-bg border border-border rounded-lg text-sm mb-5 focus:outline-none focus:border-primary transition-colors"
      />

      <div className="space-y-3">
        {contentItems.map((item) => {
          const styles = statusStyles[item.status as keyof typeof statusStyles];
          return (
            <div
              key={item.id}
              className={`p-4 bg-hover-bg rounded-lg border-l-4 ${styles.border} flex items-center justify-between`}
            >
              <div className="flex-1">
                <h4 className="font-semibold text-sm mb-2">{item.title}</h4>
                <div className="flex items-center gap-4 text-xs text-muted-foreground mb-2">
                  <span>{item.meta}</span>
                </div>
                <span className={`px-2 py-1 ${styles.bg} ${styles.text} text-[10px] font-semibold uppercase rounded`}>
                  {item.status}
                </span>
              </div>
              <div className="flex gap-2">
                {item.actions.map((action) => (
                  <button
                    key={action}
                    className={`
                      px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:-translate-y-0.5
                      ${action.includes("Delete") || action.includes("Cancel")
                        ? "bg-destructive/20 text-destructive hover:bg-destructive/30"
                        : action.includes("Edit") || action.includes("Continue")
                        ? "bg-muted hover:bg-muted/80"
                        : "bg-primary/20 text-primary hover:bg-primary/30"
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

export default ContentPipelineModal;
