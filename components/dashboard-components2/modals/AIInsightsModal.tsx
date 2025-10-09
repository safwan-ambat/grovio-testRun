import { useState } from "react";
import BaseModal from "./BaseModal";
import { Sparkles, TrendingUp, AlertTriangle, Lightbulb, ArrowRight } from "lucide-react";
import { AIInsight } from "@/app/(auth)/dashboard2/types";

interface AIInsightsModalProps {
  data: AIInsight[];
  onClose: () => void;
}

const AIInsightsModal = ({ data, onClose }: AIInsightsModalProps) => {
  const [activeTab, setActiveTab] = useState("all");

  const tabs = [
    { id: "all", label: "All Insights" },
    { id: "recommendation", label: "Recommendations" },
    { id: "anomaly", label: "Anomalies" },
    { id: "prediction", label: "Predictions" },
    { id: "optimization", label: "Optimizations" },
  ];

  // Filter insights based on active tab
  const filteredInsights = activeTab === "all" 
    ? data 
    : data.filter(insight => insight.type === activeTab);

  // Map impact to priority label and styles
  const getImpactStyles = (impact: AIInsight['impact']) => {
    switch (impact) {
      case "high":
        return { 
          bg: "bg-gred/10", 
          text: "text-gred", 
          icon: <AlertTriangle className="w-3.5 h-3.5" />,
          label: "HIGH PRIORITY"
        };
      case "medium":
        return { 
          bg: "bg-[#F59E0B]/10", 
          text: "text-[#F59E0B]", 
          icon: <TrendingUp className="w-3.5 h-3.5" />,
          label: "MEDIUM"
        };
      case "low":
        return { 
          bg: "bg-ggreen/10", 
          text: "text-ggreen", 
          icon: <Lightbulb className="w-3.5 h-3.5" />,
          label: "LOW PRIORITY"
        };
      default:
        return { 
          bg: "bg-ggray/10", 
          text: "text-gmid", 
          icon: <Sparkles className="w-3.5 h-3.5" />,
          label: "INFO"
        };
    }
  };

  // Get type-specific actions
  const getInsightActions = (type: AIInsight['type']) => {
    switch (type) {
      case "recommendation":
        return ["Apply Suggestion", "Learn More"];
      case "anomaly":
        return ["Investigate", "View Details"];
      case "prediction":
        return ["Prepare Action", "Analyze"];
      case "optimization":
        return ["Implement", "Test Impact"];
      default:
        return ["View Details", "Learn More"];
    }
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
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all whitespace-nowrap border border-transparent
              ${activeTab === tab.id
                ? "bg-card text-foreground !border-border shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }
            `}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Insights Grid */}
      <div className="space-y-3">
        {filteredInsights.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Sparkles className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No insights found for this category</p>
          </div>
        ) : (
          filteredInsights.map((insight) => {
            const styles = getImpactStyles(insight.impact);
            const actions = getInsightActions(insight.type);
            
            return (
              <div 
                key={insight.id} 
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
                        {insight.description}
                      </p>
                      <div className="mt-2 flex items-center gap-2 text-xs text-muted-foreground">
                        <span>Confidence: {insight.confidence}%</span>
                        <span>•</span>
                        <span>{new Date(insight.timestamp).toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1.5 px-2 py-1 ${styles.bg} ${styles.text} rounded-full whitespace-nowrap flex-shrink-0 border border-current/20`}>
                    <span className="text-[10px] font-medium tracking-wide">
                      {styles.label}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-wrap gap-2 pt-3 border-t border-border/50">
                  {actions.map((action, i) => (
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
          })
        )}
      </div>

      {/* Summary Footer */}
      <div className="mt-6 pt-5 border-t border-border/50 flex items-center justify-between text-sm">
        <div className="flex items-center gap-2 text-muted-foreground">
          <Sparkles className="w-4 h-4" />
          <span>{filteredInsights.length} actionable insights found</span>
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