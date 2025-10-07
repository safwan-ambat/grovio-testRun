import { useState } from "react";
import { TrendingUp, TrendingDown, ChevronDown, ChevronUp } from "lucide-react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

interface BehaviorMetric {
  label: string;
  value: string;
  change: string;
  changeType: "positive" | "negative";
  icon: string; // Changed from React.ElementType to string for image paths
  description: string;
}

interface TopAction {
  action: string;
  count: number;
  trend: "up" | "down";
  description?: string;
  rank?: number;
}

interface BehaviorMetricsProps {
  data?: {
    behaviorMetrics?: BehaviorMetric[];
    topActions?: TopAction[];
  };
  dateRange?: string;
}

export const BehaviorMetrics: React.FC<BehaviorMetricsProps> = ({
  data,
  dateRange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  // Only use real API data, no dummy fallbacks
  const behaviorData: BehaviorMetric[] = data?.behaviorMetrics || [];

  const formatCount = (count: number): string => {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  };

  // Only use real API data, no dummy fallbacks
  const topActions: TopAction[] =
    data?.topActions?.map((action: any) => ({
      ...action,
      count:
        typeof action.count === "number"
          ? action.count
          : parseInt(action.count, 10) || 0,
    })) || [];

  const getTimePeriod = () => {
    switch (dateRange) {
      case "1d":
        return "Last 24 hours";
      case "7d":
        return "Last 7 days";
      case "30d":
        return "Last 30 days";
      case "90d":
        return "Last 90 days";
      default:
        return "Last 30 days";
    }
  };

  // Check if we have real data
  const hasRealData = behaviorData.length > 0 && topActions.length > 0;

  if (!hasRealData) {
    return (
      <Card className="shadow-sm">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <h4 className="">Behavior Metrics</h4>
            <CardDescription>
              How your audience interacts with content
            </CardDescription>
          </div>
          <span className="text-xs text-muted-foreground">
            {getTimePeriod()}
          </span>
        </CardHeader>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center">
            <div className="text-muted-foreground text-sm mb-2">
              No behavior data available
            </div>
            <p className="text-xs text-muted-foreground">
              Data will appear here once your Twitter analytics are processed
            </p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="shadow-sm">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <h4 className="">Behavior Metrics</h4>
          <CardDescription>
            How your audience interacts with content
          </CardDescription>
        </div>
        <span className="text-xs text-muted-foreground">{getTimePeriod()}</span>
      </CardHeader>

      <CardContent>
        {/* Metrics Grid */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          {behaviorData.map((item) => (
            <div key={item.label} className="p-4 bg-gblack rounded-lg  border">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center border">
                  <img
                    src={item.icon}
                    alt={item.label}
                    className="w-4 h-4 filter brightness-0 invert "
                  />
                </div>
                <div className="flex-1">
                  <div className="text-lg font-semibold text-foreground">
                    {item.value}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {item.label}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 mb-2">
                {item.changeType === "positive" ? (
                  <TrendingUp className="w-3 h-3 text-ggreen" />
                ) : (
                  <TrendingDown className="w-3 h-3 text-gred" />
                )}
                <span
                  className={`text-xs font-medium ${
                    item.changeType === "positive"
                      ? "text-green-500"
                      : "text-red-500"
                  }`}
                >
                  {item.change}
                </span>
                <span className="text-xs text-muted-foreground">
                  vs last period
                </span>
              </div>

              <p className="text-xs text-muted-foreground">
                {item.description}
              </p>
            </div>
          ))}
        </div>

        {/* Top Actions */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <h4 className="text-sm font-medium text-foreground">
              Top User Actions
            </h4>
            <button
              onClick={() => setIsExpanded(!isExpanded)}
              className="flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              <span>{isExpanded ? "Show less" : "Show more"}</span>
              {isExpanded ? (
                <ChevronUp className="w-4 h-4" />
              ) : (
                <ChevronDown className="w-4 h-4" />
              )}
            </button>
          </div>

          <div
            className={`space-y-3 overflow-hidden transition-all duration-300 ${
              isExpanded ? "max-h-96 opacity-100" : "max-h-20 opacity-90"
            }`}
          >
            {topActions.map((action, index) => (
              <div
                key={action.action}
                className={`flex items-center justify-between p-3 border rounded-lg transition-all duration-300 ${
                  !isExpanded && index >= 1
                    ? "animate-fade-out hidden"
                    : "animate-fade-in flex"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="w-6 h-6 bg-muted rounded-full flex items-center justify-center text-xs font-medium text-muted-foreground">
                    {index + 1}
                  </div>
                  <span className="text-sm text-foreground">
                    {action.action}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-foreground">
                    {formatCount(action.count)}
                  </span>
                  {action.trend === "up" ? (
                    <TrendingUp className="w-3 h-3 text-ggreen" />
                  ) : (
                    <TrendingDown className="w-3 h-3 text-gred" />
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
