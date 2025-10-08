import { useState } from "react";
import BaseModal from "./BaseModal";
import { Sparkles, TrendingUp, AlertTriangle, Lightbulb, ArrowRight } from "lucide-react";

interface AIInsightsModalProps {
  onClose: () => void;
}

const AIInsightsModal = ({ onClose }: AIInsightsModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = ["All Insights", "Performance", "Growth", "Content", "Technical", "Moderation", "Engagement", "Analytics", "Security"];

  const allInsights = [
    { title: "Peak Engagement Window Identified", desc: "Your Discord community shows 73% higher engagement between 6-8 PM EST. Consider scheduling important announcements during this window.", priority: "HIGH PRIORITY", type: "opportunity", actions: ["Apply Suggestion", "Learn More"] },
    { title: "Twitter API Limit Critical", desc: "You've used 92% of your Twitter API quota for this hour. Reduce posting frequency or upgrade your plan to avoid disruption.", priority: "URGENT", type: "urgent", actions: ["Reduce Frequency", "Upgrade Plan"] },
    { title: "Weekend Onboarding Advantage", desc: "New members who join on weekends have 40% higher retention rates. Create targeted weekend welcome campaigns.", priority: "OPPORTUNITY", type: "opportunity", actions: ["Create Campaign", "View Data"] },
    { title: "Content Performance Pattern", desc: "Technical deep-dive posts generate 3x more engagement than general updates. Consider increasing technical content frequency.", priority: "GROWTH", type: "growth", actions: ["Schedule More", "Analyze"] },
    { title: "Moderation Efficiency Improvement", desc: "AI moderation caught 23 potential spam messages this week with 94.2% accuracy. Enable auto-delete for improved efficiency.", priority: "AUTOMATION", type: "automation", actions: ["Enable Auto-delete", "Review Cases"] },
    { title: "Cross-Platform Posting Schedule", desc: "Staggering posts across platforms by 15-30 minutes increases total reach by 27%. Implement smart delays.", priority: "OPTIMIZATION", type: "optimization", actions: ["Implement Delays", "Test Schedule"] },
    { title: "Engagement Rate Optimization", desc: "Questions and polls generate 45% more engagement than statements. Use content templates for better interaction.", priority: "PERFORMANCE", type: "growth", actions: ["Generate Questions", "Content Templates"] },
    { title: "Audience Segment Response Patterns", desc: "Technical audience segment responds 60% better to morning posts. Create targeted scheduling rules.", priority: "TARGETING", type: "optimization", actions: ["Create Segments", "Analyze Audience"] },
    { title: "Declining Farcaster Engagement", desc: "Farcaster engagement dropped 18% this week compared to previous period. Adjust content strategy or posting schedule.", priority: "ALERT", type: "urgent", actions: ["Adjust Schedule", "Deep Analysis"] },
    { title: "Cross-platform Analytics Opportunity", desc: "Conversion tracking reveals 31% of Discord members also follow on Twitter. Launch coordinated campaigns.", priority: "DATA", type: "automation", actions: ["View Report", "Setup Tracking"] },
  ];

  const priorityStyles: Record<string, { bg: string; text: string; icon: React.ReactNode }> = {
    "HIGH PRIORITY": { bg: "bg-gred/10", text: "text-gred", icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    "URGENT": { bg: "bg-gred/10", text: "text-gred", icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    "OPPORTUNITY": { bg: "bg-ggreen/10", text: "text-ggreen", icon: <Lightbulb className="w-3.5 h-3.5" /> },
    "GROWTH": { bg: "bg-ggreen/10", text: "text-ggreen", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    "AUTOMATION": { bg: "bg-ggray/10", text: "text-gmid", icon: <Sparkles className="w-3.5 h-3.5" /> },
    "OPTIMIZATION": { bg: "bg-ggray/10", text: "text-gmid", icon: <Sparkles className="w-3.5 h-3.5" /> },
    "PERFORMANCE": { bg: "bg-ggreen/10", text: "text-ggreen", icon: <TrendingUp className="w-3.5 h-3.5" /> },
    "TARGETING": { bg: "bg-ggray/10", text: "text-gmid", icon: <Sparkles className="w-3.5 h-3.5" /> },
    "ALERT": { bg: "bg-gred/10", text: "text-gred", icon: <AlertTriangle className="w-3.5 h-3.5" /> },
    "DATA": { bg: "bg-ggray/10", text: "text-gmid", icon: <Sparkles className="w-3.5 h-3.5" /> },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="AI Insights & Recommendations"
      subtitle="Past 30 Days Analysis"
    >
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl mb-6 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap border border-transparent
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

      {/* Insights Grid */}
      <div className="space-y-3">
        {allInsights.map((insight, idx) => {
          const styles = priorityStyles[insight.priority] || { bg: "bg-accent", text: "text-gmid", icon: <Sparkles className="w-3.5 h-3.5" /> };
          return (
            <div 
              key={idx} 
              className="group bg-card rounded-xl p-5 border border-border hover:border-accent/80 transition-all duration-200 hover:shadow-md"
            >
              {/* Header */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-start gap-3 flex-1 min-w-0">
                  <div className="flex-1 min-w-0">
                    <h4 className="font-bold text-base mb-1 group-hover:text-foreground transition-colors">
                      {insight.title}
                    </h4>
                    <p className="text-[13px] text-muted-foreground leading-relaxed">
                      {insight.desc}
                    </p>
                  </div>
                </div>
                <div className={`flex items-center gap-1.5 px-2 py-1 ${styles.bg} ${styles.text} rounded-full whitespace-nowrap flex-shrink-0 border border-current/20`}>
                 
                  <span className="text-[10px] font-medium tracking-wide">
                    {insight.priority}
                  </span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap gap-2 pt-3 border-t border-border/50">
                {insight.actions.map((action, i) => (
                  <button
                    key={i}
                    className={`
                      group/btn flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-all
                      ${i === 0 
                        ? "bg-accent text-foreground hover:bg-accent/80 border border-border" 
                        : "bg-transparent text-muted-foreground hover:text-foreground hover:bg-accent/30 border border-border/50"
                      }
                    `}
                  >
                    {action}
                    <ArrowRight className="w-3 h-3 opacity-0 group-hover/btn:opacity-100 -ml-1 group-hover/btn:ml-0 transition-all" />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {/* Summary Footer */}
      <div className="mt-6 pt-5 border-t border-border/50 flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Sparkles className="w-4 h-4" />
          <span>10 actionable insights found</span>
        </div>
        <button className="text-gblue hover:text-gblue/80 font-medium flex items-center gap-1 transition-colors">
          Export Report
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </BaseModal>
  );
};

export default AIInsightsModal;