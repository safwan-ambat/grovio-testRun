import { useState } from "react";
import BaseModal from "./BaseModal";

interface AIInsightsModalProps {
  onClose: () => void;
}

const AIInsightsModal = ({ onClose }: AIInsightsModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = ["All Insights", "Performance", "Growth", "Content", "Technical", "Moderation", "Engagement", "Analytics", "Security"];

  const allInsights = [
    { icon: "🎯", title: "Peak Engagement Window Identified", desc: "Your Discord community shows 73% higher engagement between 6-8 PM EST. Consider scheduling important announcements during this window.", priority: "HIGH PRIORITY", actions: ["Apply Suggestion", "Learn More"] },
    { icon: "⚠️", title: "Twitter API Limit Critical", desc: "You've used 92% of your Twitter API quota for this hour. Reduce posting frequency or upgrade your plan to avoid disruption.", priority: "URGENT", actions: ["Reduce Frequency", "Upgrade Plan"] },
    { icon: "💡", title: "Weekend Onboarding Advantage", desc: "New members who join on weekends have 40% higher retention rates. Create targeted weekend welcome campaigns.", priority: "OPPORTUNITY", actions: ["Create Campaign", "View Data"] },
    { icon: "📈", title: "Content Performance Pattern", desc: "Technical deep-dive posts generate 3x more engagement than general updates. Consider increasing technical content frequency.", priority: "GROWTH", actions: ["Schedule More", "Analyze"] },
    { icon: "🤖", title: "Moderation Efficiency Improvement", desc: "AI moderation caught 23 potential spam messages this week with 94.2% accuracy. Enable auto-delete for improved efficiency.", priority: "AUTOMATION", actions: ["Enable Auto-delete", "Review Cases"] },
    { icon: "⚙️", title: "Cross-Platform Posting Schedule", desc: "Staggering posts across platforms by 15-30 minutes increases total reach by 27%. Implement smart delays.", priority: "OPTIMIZATION", actions: ["Implement Delays", "Test Schedule"] },
    { icon: "⚡", title: "Engagement Rate Optimization", desc: "Questions and polls generate 45% more engagement than statements. Use content templates for better interaction.", priority: "PERFORMANCE", actions: ["Generate Questions", "Content Templates"] },
    { icon: "🎯", title: "Audience Segment Response Patterns", desc: "Technical audience segment responds 60% better to morning posts. Create targeted scheduling rules.", priority: "TARGETING", actions: ["Create Segments", "Analyze Audience"] },
    { icon: "🚨", title: "Declining Farcaster Engagement", desc: "Farcaster engagement dropped 18% this week compared to previous period. Adjust content strategy or posting schedule.", priority: "ALERT", actions: ["Adjust Schedule", "Deep Analysis"] },
    { icon: "📊", title: "Cross-platform Analytics Opportunity", desc: "Conversion tracking reveals 31% of Discord members also follow on Twitter. Launch coordinated campaigns.", priority: "DATA", actions: ["View Report", "Setup Tracking"] },
  ];

  const priorityStyles: Record<string, { bg: string; text: string }> = {
    "HIGH PRIORITY": { bg: "bg-destructive/10", text: "text-destructive" },
    "URGENT": { bg: "bg-destructive/10", text: "text-destructive" },
    "OPPORTUNITY": { bg: "bg-secondary/10", text: "text-secondary" },
    "GROWTH": { bg: "bg-warning/10", text: "text-warning" },
    "AUTOMATION": { bg: "bg-info/10", text: "text-info" },
    "OPTIMIZATION": { bg: "bg-primary/10", text: "text-primary" },
    "PERFORMANCE": { bg: "bg-success/10", text: "text-success" },
    "TARGETING": { bg: "bg-primary/10", text: "text-primary" },
    "ALERT": { bg: "bg-warning/10", text: "text-warning" },
    "DATA": { bg: "bg-info/10", text: "text-info" },
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="AI Insights & Recommendations"
      subtitle="Past 30 Days Analysis"
    >
      <div className="flex gap-1 bg-elevated p-1.5 border border-border rounded-xl mb-5 overflow-x-auto">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              px-4 py-2 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap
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

      <div className="space-y-4">
        {allInsights.map((insight, idx) => {
          const styles = priorityStyles[insight.priority] || { bg: "bg-muted/10", text: "text-muted-foreground" };
          return (
            <div key={idx} className="bg-gradient-to-br from-hover-bg to-elevated rounded-xl p-5 border border-border">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{insight.icon}</span>
                  <h4 className="font-semibold text-sm">{insight.title}</h4>
                </div>
                <span className={`px-2 py-1 ${styles.bg} ${styles.text} text-[10px] font-semibold uppercase rounded whitespace-nowrap`}>
                  {insight.priority}
                </span>
              </div>
              <p className="text-[13px] text-muted-foreground leading-relaxed mb-3">{insight.desc}</p>
              <div className="flex gap-2">
                {insight.actions.map((action, i) => (
                  <button
                    key={i}
                    className={`
                      px-3 py-1.5 rounded-lg text-xs font-medium transition-all hover:-translate-y-0.5
                      ${i === 0 ? "bg-primary/20 text-primary hover:bg-primary/30" : "bg-muted hover:bg-muted/80"}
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
    </BaseModal>
  );
};

export default AIInsightsModal;
