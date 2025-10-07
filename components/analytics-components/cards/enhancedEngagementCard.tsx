import React from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MetricCard } from "./metricCard";
import {
  Clock,
  Users,
  Share2,
  Heart,
  MessageCircle,
  Target,
} from "lucide-react";

interface EnhancedMetric {
  value: string;
  current: number | string;
  previous: number | string;
  growth_rate: number;
}

interface EnhancedEngagementDashboardData {
  core_metrics?: {
    avg_response_time?: EnhancedMetric;
    participation_rate?: EnhancedMetric;
    viral_coefficient?: EnhancedMetric;
    engagement_rate?: EnhancedMetric;
    reply_rate?: EnhancedMetric;
    message_quality?: EnhancedMetric;
  };
}

interface EnhancedEngagementCardProps {
  data: EnhancedEngagementDashboardData;
  dateRange?: string;
}

export const EnhancedEngagementCard: React.FC<EnhancedEngagementCardProps> = ({
  data,
  dateRange = "7d",
}) => {
  const coreMetrics = data.core_metrics || {};

  // Helper function to format growth rate and determine trend
  const formatGrowthRate = (growthRate: number) => {
    const formattedRate = Math.abs(growthRate).toFixed(1);
    const sign = growthRate > 0 ? "+" : growthRate < 0 ? "-" : "";
    return `${sign}${formattedRate}%`;
  };

  const getTrend = (growthRate: number): "up" | "down" | "neutral" => {
    if (growthRate > 0) return "up";
    if (growthRate < 0) return "down";
    return "neutral";
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-xl font-semibold">
          Enhanced Engagement Dashboard
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {/* Average Response Time */}
          {coreMetrics.avg_response_time && (
            <MetricCard
              title="Avg Response Time"
              value={coreMetrics.avg_response_time.value}
              change={formatGrowthRate(
                coreMetrics.avg_response_time.growth_rate
              )}
              trend={getTrend(coreMetrics.avg_response_time.growth_rate)}
              icon={Clock}
            />
          )}

          {/* Participation Rate */}
          {coreMetrics.participation_rate && (
            <MetricCard
              title="Participation Rate"
              value={coreMetrics.participation_rate.value}
              change={formatGrowthRate(
                coreMetrics.participation_rate.growth_rate
              )}
              trend={getTrend(coreMetrics.participation_rate.growth_rate)}
              icon={Users}
            />
          )}

          {/* Viral Coefficient */}
          {coreMetrics.viral_coefficient && (
            <MetricCard
              title="Viral Coefficient"
              value={coreMetrics.viral_coefficient.value}
              change={formatGrowthRate(
                coreMetrics.viral_coefficient.growth_rate
              )}
              trend={getTrend(coreMetrics.viral_coefficient.growth_rate)}
              icon={Share2}
            />
          )}

          {/* Engagement Rate */}
          {coreMetrics.engagement_rate && (
            <MetricCard
              title="Engagement Rate"
              value={coreMetrics.engagement_rate.value}
              change={formatGrowthRate(coreMetrics.engagement_rate.growth_rate)}
              trend={getTrend(coreMetrics.engagement_rate.growth_rate)}
              icon={Heart}
            />
          )}

          {/* Reply Rate */}
          {coreMetrics.reply_rate && (
            <MetricCard
              title="Reply Rate"
              value={coreMetrics.reply_rate.value}
              change={formatGrowthRate(coreMetrics.reply_rate.growth_rate)}
              trend={getTrend(coreMetrics.reply_rate.growth_rate)}
              icon={MessageCircle}
            />
          )}

          {/* Message Quality */}
          {coreMetrics.message_quality && (
            <MetricCard
              title="Message Quality"
              value={coreMetrics.message_quality.value}
              change={formatGrowthRate(coreMetrics.message_quality.growth_rate)}
              trend={getTrend(coreMetrics.message_quality.growth_rate)}
              icon={Target}
            />
          )}
        </div>

        {/* Additional Details Section */}
        <div className="mt-6 pt-6 border-t">
          <h4 className="text-sm font-medium text-muted-foreground mb-3">
            Metric Details
          </h4>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-sm">
            {Object.entries(coreMetrics).map(([key, metric]) => {
              if (!metric) return null;

              const metricName = key
                .replace(/_/g, " ")
                .replace(/\b\w/g, (l) => l.toUpperCase());

              return (
                <div key={key} className="space-y-1">
                  <div className="font-medium">{metricName}</div>
                  <div className="text-muted-foreground">
                    Current: {metric.current}
                  </div>
                  <div className="text-muted-foreground">
                    Previous: {metric.previous}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default EnhancedEngagementCard;
