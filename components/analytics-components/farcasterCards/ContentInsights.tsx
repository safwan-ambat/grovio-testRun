import {
  TrendingUp,
  Lightbulb,
  Target,
  Clock,
  Users,
  Zap,
  CheckCircle,
  ChevronDown,
} from "lucide-react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useState, useRef, useEffect } from "react";

interface ContentInsightsProps {
  data?: any;
  dateRange?: string;
}

// Helper function to map icon names to actual icon components
const getIconComponent = (iconName: string) => {
  if (!iconName || typeof iconName !== "string") {
    return Lightbulb;
  }

  switch (iconName) {
    case "Target":
      return Target;
    case "Users":
      return Users;
    case "Zap":
      return Zap;
    case "Lightbulb":
      return Lightbulb;
    case "Clock":
      return Clock;
    default:
      return Lightbulb;
  }
};

// Custom hook to detect if content is scrollable and track scroll position
const useScrollIndicator = () => {
  const [showIndicator, setShowIndicator] = useState(false);
  const [isAtBottom, setIsAtBottom] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const checkScrollable = () => {
      if (scrollRef.current) {
        const { scrollHeight, clientHeight, scrollTop } = scrollRef.current;
        const hasScrollableContent = scrollHeight > clientHeight;
        const isScrolledToBottom = scrollTop + clientHeight >= scrollHeight - 5; // 5px threshold
        
        setShowIndicator(hasScrollableContent && !isScrolledToBottom);
        setIsAtBottom(isScrolledToBottom);
      }
    };

    checkScrollable();
    
    const scrollElement = scrollRef.current;
    if (scrollElement) {
      scrollElement.addEventListener('scroll', checkScrollable);
      // Check again after content loads
      const observer = new ResizeObserver(checkScrollable);
      observer.observe(scrollElement);
      
      return () => {
        scrollElement.removeEventListener('scroll', checkScrollable);
        observer.disconnect();
      };
    }
  }, []);

  return { scrollRef, showIndicator };
};

export const ContentInsights: React.FC<ContentInsightsProps> = ({
  data,
  dateRange,
}) => {
  const performanceScroll = useScrollIndicator();
  const suggestionsScroll = useScrollIndicator();

  // Use API data if available, otherwise show empty state
  const workingContent = data?.performanceAnalysis?.contentAnalysis || [];
  const suggestions = data?.contentSuggestions?.suggestions || [];
  const quickWin = data?.contentSuggestions?.quickWin;
  const contentCalendar = data?.contentSuggestions?.contentCalendar || [];
  const performanceInsights = data?.contentSuggestions?.performanceInsights || {};

  // Show loading state if no data is available
  if (!data || (!workingContent.length && !suggestions.length)) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div className="flex flex-col h-full bg-card p-5 rounded-lg border">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="">Performance Analysis</h4>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Loading content performance data...
                </p>
              </div>
            </div>
          </div>
          <div className="flex flex-col h-full bg-card p-5 rounded-lg border">
            <div className="flex items-center gap-3 mb-4">
              <div>
                <h4 className="">Content Suggestions</h4>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Loading AI-powered recommendations...
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left column - Performance */}
        <div className="flex flex-col h-full bg-card p-5 rounded-lg border relative">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h4 className="">Performance Analysis</h4>
              <p className="text-sm text-muted-foreground mt-0.5">
                What's working and what's not
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground">
              <TrendingUp className="w-3 h-3" />
              {dateRange || "Last 30 days"}
            </div>
          </div>

          <div 
            ref={performanceScroll.scrollRef}
            className="space-y-2 flex-1 min-h-40 max-h-[540px] overflow-y-auto"
          >
            {workingContent.map((item: any) => (
              <div key={item.type} className="p-4 rounded-lg border bg-gblack ">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-sm font-medium text-white">
                    {item.type}
                  </h4>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant="outline"
                      className={`text-[10px] px-2 py-0.5 h-5 font-normal border ${
                        item.performance === "High"
                          ? "text-ggreen"
                          : item.performance === "Medium"
                          ? "text-gmid"
                          : "text-gred"
                      }`}
                    >
                      {item.performance}
                    </Badge>
                    <span className="text-xs font-medium text-zinc-200">
                      {item.avgEngagement}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 text-[12px] text-muted-foreground mb-2">
                  <Clock className="w-3 h-3" />
                  Best time: {item.bestTime}
                </div>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {item.reason}
                </p>
              </div>
            ))}
          </div>

          {/* Scroll indicator for Performance */}
          {performanceScroll.showIndicator && (
            <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 pointer-events-none">
              <div className="bg-zinc-800/90 rounded-full p-1 border border-zinc-700/50 animate-pulse">
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </div>
            </div>
          )}
        </div>

        {/* Right column - Suggestions */}
        <div className="flex flex-col bg-card p-5 rounded-lg border max-h-[540px] relative">
          <div className="flex items-center gap-3 mb-4">
            <div>
              <h4 className="">Content Suggestions</h4>
              <p className="text-sm text-muted-foreground mt-0.5">
                AI-powered recommendations to boost engagement
              </p>
            </div>
          </div>

          <div 
            ref={suggestionsScroll.scrollRef}
            className="space-y-2 flex-1 overflow-y-auto"
          >
            {suggestions.map((suggestion: any) => {
              let IconComponent = Lightbulb; // Default fallback

              if (typeof suggestion.icon === "string") {
                IconComponent = getIconComponent(suggestion.icon);
              } else if (
                suggestion.icon &&
                typeof suggestion.icon === "function"
              ) {
                IconComponent = suggestion.icon;
              }

              // Additional safety check
              if (!IconComponent || typeof IconComponent !== "function") {
                console.warn(
                  "Invalid IconComponent for suggestion:",
                  suggestion.title,
                  suggestion.icon
                );
                IconComponent = Lightbulb;
              }

              return (
                <div
                  key={suggestion.title}
                  className="p-4 rounded-lg border bg-gblack 
                    hover:border-zinc-700/80 hover:bg-zinc-900/40 transition-all duration-200"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-8 h-8 bg-zinc-800 rounded-lg flex items-center justify-center 
                      border border-zinc-700/50 flex-shrink-0 mt-0.5"
                    >
                      <IconComponent className="w-3.5 h-3.5 text-zinc-300" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-sm font-medium text-white">
                          {suggestion.title}
                        </h4>
                        <Badge
                          variant="outline"
                          className={`text-[10px] px-2 py-0.5 h-4 font-normal border ${
                            suggestion.priority === "High"
                              ? "text-gred"
                              : suggestion.priority === "Medium"
                              ? "text-gmid"
                              : "border-zinc-700/50 text-zinc-400 bg-zinc-800/20"
                          }`}
                        >
                          {suggestion.priority}
                        </Badge>
                      </div>

                      <p className="text-sm text-muted-foreground mb-2 ">
                        {suggestion.reason}
                      </p>

                      <div className="flex items-start gap-1.5">
                        <CheckCircle className="w-3 h-3 text-ggreen mt-0.5 flex-shrink-0" />
                        <div className="text-xs">
                          <span className="font-medium text-zinc-300">
                            Action:
                          </span>
                          <span className="text-muted-foreground ml-1">
                            {suggestion.action}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Quick Win */}
            {quickWin && (
              <div className="mt-3 p-3 bg-zinc-800/40 rounded-lg border border-zinc-700/50">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-3 h-3 text-zinc-300" />
                  <span className="text-xs font-medium text-zinc-200">
                    {quickWin.title || "Quick Win"}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground leading-relaxed">
                  {quickWin.description ||
                    "Start with product demos this week — they have the highest engagement potential and lowest effort requirement."}
                  {quickWin.expected_impact && (
                    <span className="text-ggreen ml-1">
                      ({quickWin.expected_impact})
                    </span>
                  )}
                </p>
              </div>
            )}
          </div>

          {/* Scroll indicator for Suggestions */}
          {suggestionsScroll.showIndicator && (
            <div className="absolute bottom-3 left-1/2 transform -translate-x-1/2 pointer-events-none">
              <div className="bg-zinc-800/90 rounded-full p-1 border border-zinc-700/50 animate-pulse">
                <ChevronDown className="w-3 h-3 text-zinc-400" />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Additional Content Features - Content Calendar & Performance Insights */}
      {(contentCalendar.length > 0 || performanceInsights?.engagement_opportunities) && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-6">
          {/* Content Calendar */}
          {contentCalendar.length > 0 && (
            <div className="bg-card p-5 rounded-lg border">
              <div className="flex items-center gap-2 mb-4">
                <Clock className="w-4 h-4 text-zinc-300" />
                <h4 className="font-medium">Weekly Content Calendar</h4>
              </div>
              <div className="space-y-3">
                {contentCalendar.map((item: any, index: number) => (
                  <div key={index} className="p-3 rounded-lg border bg-gblack">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium text-white">{item.day}</span>
                      <span className="text-xs text-zinc-400">{item.best_time}</span>
                    </div>
                    <div className="text-xs text-zinc-300 mb-1">{item.content_type}</div>
                    <div className="text-xs text-muted-foreground">{item.topic}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Performance Insights */}
          {performanceInsights?.engagement_opportunities && (
            <div className="bg-card p-5 rounded-lg border">
              <div className="flex items-center gap-2 mb-4">
                <TrendingUp className="w-4 h-4 text-zinc-300" />
                <h4 className="font-medium">Performance Insights</h4>
              </div>
              
              {performanceInsights.top_performing_type && (
                <div className="mb-4 p-3 rounded-lg border bg-gblack">
                  <div className="text-xs text-zinc-400 mb-1">Top Performing Content</div>
                  <div className="text-sm font-medium text-ggreen">{performanceInsights.top_performing_type}</div>
                  {performanceInsights.best_posting_time && (
                    <div className="text-xs text-muted-foreground mt-1">
                      Best time: {performanceInsights.best_posting_time}
                    </div>
                  )}
                </div>
              )}

              {performanceInsights.engagement_opportunities?.length > 0 && (
                <div>
                  <div className="text-xs text-zinc-400 mb-2">Engagement Opportunities</div>
                  <div className="space-y-2">
                    {performanceInsights.engagement_opportunities.map((opportunity: string, index: number) => (
                      <div key={index} className="flex items-start gap-2 text-xs">
                        <Target className="w-3 h-3 text-gmid mt-0.5 flex-shrink-0" />
                        <span className="text-muted-foreground leading-relaxed">{opportunity}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};