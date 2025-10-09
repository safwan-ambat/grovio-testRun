import { useState } from "react";
import BaseModal from "./BaseModal";
import { Search, Clock, CheckCircle2, XCircle, FileText, ChevronLeft, ChevronRight } from "lucide-react";
import { ContentPipeline } from "@/app/(auth)/dashboard2/types";

interface ContentPipelineModalProps {
  data: ContentPipeline[];
  onClose: () => void;
}

const ContentPipelineModal = ({ data, onClose }: ContentPipelineModalProps) => {
  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const tabs = ["All Content", "Scheduled", "Published", "Draft", "Failed"];
  
  // Filter by tab
  const getFilteredByTab = () => {
    if (activeTab === "all-content") return data;
    
    const statusMap: Record<string, ContentPipeline['status']> = {
      'scheduled': 'scheduled',
      'published': 'published',
      'draft': 'draft',
      'failed': 'failed',
    };
    
    const targetStatus = statusMap[activeTab];
    return targetStatus ? data.filter(item => item.status === targetStatus) : data;
  };

  // Filter by search
  const contentItems = getFilteredByTab().filter(item =>
    searchQuery === "" || item.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
    review: { 
      bg: "bg-[#F59E0B]/10", 
      text: "text-[#F59E0B]", 
      border: "border-l-[#F59E0B]",
      icon: <FileText className="w-3.5 h-3.5" />
    },
    draft: { 
      bg: "bg-accent/50", 
      text: "text-muted-foreground", 
      border: "border-l-border",
      icon: <FileText className="w-3.5 h-3.5" />
    },
  };

  const getItemActions = (status: ContentPipeline['status']) => {
    switch (status) {
      case 'scheduled':
        return ["Edit", "Preview", "Cancel"];
      case 'published':
        return ["View Stats", "Boost"];
      case 'draft':
        return ["Continue Editing", "Schedule"];
      case 'review':
        return ["Approve", "Edit", "Reject"];
      default:
        return ["Edit"];
    }
  };

  const formatMeta = (item: ContentPipeline) => {
    // Static channel mapping
    const channelDisplay = item.channel || 'Discord';
    
    if (item.status === 'published') {
      return `Published | ${channelDisplay}`;
    }
    if (item.status === 'scheduled' && item.scheduledFor) {
      const date = new Date(item.scheduledFor);
      const isToday = date.toDateString() === new Date().toDateString();
      const isTomorrow = date.toDateString() === new Date(Date.now() + 86400000).toDateString();
      
      const timeStr = date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
      const dateStr = isToday ? 'Today' : isTomorrow ? 'Tomorrow' : date.toLocaleDateString();
      
      return `Scheduled for ${dateStr} ${timeStr} | ${channelDisplay}`;
    }
    if (item.status === 'draft') {
      return `Draft | Pending approval`;
    }
    if (item.status === 'review') {
      return `Pending approval | ${channelDisplay}`;
    }
    return channelDisplay;
  };

  const handleAction = (action: string, itemId: string, itemTitle: string) => {
    console.log(`Action: ${action} on item ${itemId} - ${itemTitle}`);
    // TODO: Implement actual functionality
    // Examples:
    // - Edit: Open edit modal
    // - Approve: Update status to 'scheduled'
    // - Reject: Update status to 'draft'
    // - Delete: Remove item from list
    // - Schedule: Open scheduling modal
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
        {contentItems.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No content found</p>
          </div>
        ) : (
          contentItems.map((item) => {
            const styles = statusStyles[item.status as keyof typeof statusStyles] || statusStyles.draft;
            const actions = getItemActions(item.status);
            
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
                      {formatMeta(item)}
                    </div>
                    <div className={`inline-flex items-center gap-1.5 px-2 py-1 ${styles.bg} ${styles.text} text-[12px] font-medium rounded-full border`}>
                      {styles.icon}
                      {item.status}
                    </div>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-border/50">
                  {actions.map((action, idx) => (
                    <button
                      key={action}
                      onClick={() => handleAction(action, item.id, item.title)}
                      className={`
                        px-3 py-2 rounded-lg text-xs font-medium border transition-colors
                        ${action.includes("Delete") || action.includes("Cancel") || action.includes("Reject")
                          ? "bg-gred/10 text-gred border-gred/20 hover:bg-gred/20"
                          : idx === 0
                          ? "bg-accent text-foreground border-border hover:bg-accent/80"
                          : "bg-transparent text-muted-foreground border-border/50 hover:bg-accent/50 hover:text-foreground"
                        }
                      `}
                    >
                      {action}
                    </button>
                  ))}
                </div>
              </div>
            );
          })
        )}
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