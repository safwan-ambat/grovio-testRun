import { ArrowRight, Sparkles, TrendingUp, AlertTriangle, Lightbulb } from "lucide-react";
import Image from "next/image";

interface AIInsightsCardProps {
  onOpenModal: () => void;
}

const AIInsightsCard = ({ onOpenModal }: AIInsightsCardProps) => {
  const insights = [
    { 
      iconSrc: "/images/dashboard2/goal.svg", // Replace with your icon path
      iconAlt: "Target icon",
      icon: <TrendingUp className="w-4 h-4" />,
      title: "Peak Engagement Detected", 
      desc: "Your Discord community is most active between 6-8 PM EST...",
      type: "success",
      badge: "Insight"
    },
    { 
      iconSrc: "/images/dashboard2/alert.svg", // Replace with your icon path
      iconAlt: "Warning icon",
      icon: <AlertTriangle className="w-4 h-4" />,
      title: "Action Required", 
      desc: "Twitter API rate limit reached 92% of quota...",
      type: "warning",
      badge: "Alert"
    },
    { 
      iconSrc: "/images/dashboard2/opertunity.svg", // Replace with your icon path
      iconAlt: "Lightbulb icon",
      icon: <Lightbulb className="w-4 h-4" />,
      title: "Growth Opportunity", 
      desc: "Members who join on weekends have 40% higher retention...",
      type: "info",
      badge: "Tip"
    },
  ];

  const getTypeConfig = (type: string) => {
    switch (type) {
      case "success":
        return {
          badgeText: "text-ggreen"
        };
      case "warning":
        return {
          badgeText: "text-[#F59E0B]"
        };
      case "info":
        return {
          badgeText: "text-gblue"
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
      <div className="absolute top-0 right-0 w-32 h-32 bg-gradient-to-br from-gvio/20 to-transparent rounded-full blur-3xl" />
      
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
          {insights.map((insight, idx) => {
            const config = getTypeConfig(insight.type);
            return (
              <div 
                key={idx} 
                className="group relative p-4 bg-accent rounded-lg hover:bg-accent/70 transition-all duration-200 cursor-pointer"
              >
                <div className="flex items-start gap-3">
                  {/* Custom Icon */}
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <div className="w-6 h-6 relative ">
                      <Image 
                        src={insight.iconSrc}
                        alt={insight.iconAlt}
                        width={32}
                        height={32}
                        className="object-contain"
                      />
                    </div>
                  </div>
                  
                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between gap-2 mb-1">
                      <h4 className="font-semibold text-sm leading-tight">{insight.title}</h4>
                      <span className={`bg-ggray ${config.badgeText} text-[10px] font-semibold px-2 py-0.5 rounded-full whitespace-nowrap`}>
                        {insight.badge}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      {insight.desc}
                    </p>
                  </div>
                </div>

                {/* Hover indicator */}
                <div className="absolute right-3 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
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