import React from "react";

import { MainChart } from "@/components/analytics-components/farcasterCards/MainChart";
import { SecondaryCharts } from "@/components/analytics-components/farcasterCards/SecondaryCharts";
import { MetricsGrid } from "@/components/analytics-components/farcasterCards/MetricsGrid";
import { TopPerformingContent } from "@/components/analytics-components/farcasterCards/TopPerformingContent";
import { BestHoursToPost } from "@/components/analytics-components/farcasterCards/BestHoursToPost";
import { BestDaysToPost } from "@/components/analytics-components/farcasterCards/BestDaysToPost";
import { BottomMetrics } from "@/components/analytics-components/farcasterCards/BottomMetrics";
import { SentimentAnalysis } from "@/components/analytics-components/farcasterCards/SentimentAnalysis";
import { BehaviorMetrics } from "@/components/analytics-components/farcasterCards/BehaviorMetrics";
import { ContentInsights } from "@/components/analytics-components/farcasterCards/ContentInsights";


interface FarcasterAnalyticsProps {
  data: any;
  dateRange: string;
}

export const FarcasterAnalytics: React.FC<FarcasterAnalyticsProps> = ({
  data,
  dateRange,
}) => {
  // Check if we have real API data
  const hasApiData =
    data &&
    (data.metricsGrid ||
      data.topContent ||
      data.sentiment ||
      data.behaviorMetrics);

  if (!hasApiData) {
    return (
      <div className="space-y-10">
        <div className="text-center py-12">
          <div className="text-lg font-semibold text-muted-foreground mb-2">
            Loading Farcaster Analytics...
          </div>
          <p className="text-muted-foreground">
            Fetching data from Farcaster API
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="">
      <div className="space-y-10">
        <MetricsGrid data={data} dateRange={dateRange} />

        <div className="space-y-4 h-full">
          <MainChart data={data} dateRange={dateRange} />
          <SecondaryCharts data={data} dateRange={dateRange} />
        </div>

        <div className="">
          <TopPerformingContent data={data} dateRange={dateRange} />
        </div>

        <ContentInsights data={data} dateRange={dateRange} />

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <SentimentAnalysis data={data} dateRange={dateRange} />
          <BehaviorMetrics data={data.behaviorMetrics} dateRange={dateRange} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pb-4 max-h-[400px]">
          <BestHoursToPost data={data} dateRange={dateRange} />
          <BestDaysToPost data={data} dateRange={dateRange} />
          <BottomMetrics data={data} dateRange={dateRange} />
        </div>
      </div>
    </div>
  );
};