import { ArrowRight, Sparkles } from "lucide-react";
import { AIInsight } from "@/app/(auth)/dashboard2/types";

interface AIInsightsCardProps {
  data: AIInsight[];
  onOpenModal: () => void;
}

const AIInsightsCard = ({ data, onOpenModal }: AIInsightsCardProps) => {
  // Show only first 3 insights for the card preview
  const displayInsights = data.slice(0, 3);

  const getInsightConfig = (type: AIInsight['type']) => {
    switch (type) {
      case "recommendation":
        return {
          color: "bg-ggray",
          badge: "Insight"
        };
      case "anomaly":
        return {
          color: "bg-ggray",
          badge: "Alert"
        };
      case "prediction":
        return {
          color: "bg-ggray",
          badge: "Prediction"
        };
      case "optimization":
        return {
          color: "bg-ggray",
          badge: "Tip"
        };
      default:
        return {
          color: "bg-ggray",
          badge: "Insight"
        };
    }
  };

  const getTypeConfig = (impact: AIInsight['impact']) => {
    switch (impact) {
      case "high":
        return {
          badgeText: "text-white"
        };
      case "medium":
        return {
          badgeText: "text-white"
        };
      case "low":
        return {
          badgeText: "text-white"
        };
      default:
        return {
          badgeText: "text-gmid"
        };
    }
  };

  return (
    <div className="bg-card border border-border rounded-xl p-5 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-md relative overflow-hidden">
      {/* Decorative gradient */}

      
      <div className="relative">
        <div className="flex items-start justify-between mb-5">
          <div className="flex items-center gap-2">
            <div className="p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent">
              <Sparkles className="w-5 h-5 " />
            </div>
            <div>
              <h3 className="text-lg font-semibold">AI Insights & Suggestions</h3>
              <p className="text-xs text-muted-foreground">Past 30 Days Analysis</p>
            </div>
          </div>
          <button
            onClick={onOpenModal}
            className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
          >
            More <ArrowRight className="w-3 h-3" />
          </button>
        </div>

        <div className="space-y-3">
          {displayInsights.map((insight) => {
            const insightConfig = getInsightConfig(insight.type);
            const config = getTypeConfig(insight.impact);
            return (
              <div 
                key={insight.id} 
                className="group relative p-4 bg-accent rounded-lg hover:bg-accent/70 transition-all duration-200 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  {/* Colored Dot */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className={`w-3 h-3 rounded-full ${insightConfig.color}`} />
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-semibold text-sm leading-tight">{insight.title}</h4>
                      <span className={`bg-ggray ${config.badgeText} text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap`}>
                        {insightConfig.badge}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {insight.description}
                    </p>
                  </div>
                </div>

              
              </div>
            );
          })}
        </div>

      </div>
    </div>
  );
};

export default AIInsightsCard;