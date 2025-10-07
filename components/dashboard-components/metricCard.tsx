import React from "react";
import {
  ArrowUpRight,
  ArrowDownRight,
  TrendingUp,
  TrendingDown,
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Sparkline } from "@/components/dashboard-components/sparkline";

interface MetricCardProps {
  title: string;
  value: string;
  delta: string;
  trend: "up" | "down";
  sparklineData: number[];
  period: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  delta,
  trend,
  sparklineData,
  period,
}) => {
  const trendConfig = {
    up: {
      iconBg: "bg-emerald-50 dark:bg-emerald-950/30",
      iconColor: "text-emerald-600 dark:text-emerald-400",
      textColor: "text-emerald-600 dark:text-emerald-400",
      icon: ArrowUpRight,
      borderColor: "border-emerald-200 dark:border-emerald-800",
    },
    down: {
      iconBg: "bg-red-50 dark:bg-red-950/30",
      iconColor: "text-red-600 dark:text-red-400",
      textColor: "text-red-600 dark:text-red-400",
      icon: ArrowDownRight,
      borderColor: "border-red-200 dark:border-red-800",
    },
  };

  // Provide a fallback config if trend is not 'up' or 'down'
  const config = trendConfig[trend] || {
    iconBg: "bg-gray-100 dark:bg-gray-800",
    iconColor: "text-gray-600 dark:text-gray-400",
    textColor: "text-gray-600 dark:text-gray-400",
    icon: ArrowUpRight,
    borderColor: "border-gray-200 dark:border-gray-800",
  };
  const TrendIcon = config.icon || ArrowUpRight;

  return (
    <Card className="relative overflow-hidden hover:shadow-lg transition-all duration-300 group p-4">
      {/* Subtle top border accent */}
      <div
        className={`absolute top-0 left-0 w-full h-0.5 ${config.borderColor}`}
      />

      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4 p-0">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {title}
        </CardTitle>
        <div className="opacity-75 group-hover:opacity-100 transition-opacity">
          <Sparkline
            data={sparklineData}
            trend={trend}
            width={60}
            height={24}
          />
        </div>
      </CardHeader>

      <CardContent className="space-y-6 p-0">
        {/* Main value display */}
        <div className="text-2xl font-bold tracking-tight pt-4">{value}</div>

        {/* Trend indicator and period */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center justify-center w-6 h-6 rounded-full ${config.iconBg}`}
            >
              <TrendIcon className={`h-3.5 w-3.5 ${config.iconColor}`} />
            </div>
            <span className={`text-sm font-medium ${config.textColor}`}>
              {delta}
            </span>
          </div>

          <Badge
            variant="secondary"
            className="text-xs font-normal bg-muted/50 hover:bg-muted/70 transition-colors"
          >
            {period}
          </Badge>
        </div>
      </CardContent>
    </Card>
  );
};
