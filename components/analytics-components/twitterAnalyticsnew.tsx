
import { AccountOverview } from "@/components/analytics-components/twitterCards/AccountOverview";
import { MainChart } from "@/components/analytics-components/twitterCards/MainChart";
import { SecondaryCharts } from "@/components/analytics-components/twitterCards/SecondaryCharts";
import { MetricsGrid } from "@/components/analytics-components/twitterCards/MetricsGrid";
import { TopPerformingContent } from "@/components/analytics-components/twitterCards/TopPerformingContent";
import { BestHoursToPost } from "@/components/analytics-components/twitterCards/BestHoursToPost";
import { BestDaysToPost } from "@/components/analytics-components/twitterCards/BestDaysToPost";
import { BottomMetrics } from "@/components/analytics-components/twitterCards/BottomMetrics";
import { SentimentAnalysis } from "@/components/analytics-components/twitterCards/SentimentAnalysis";
import { BehaviorMetrics } from "@/components/analytics-components/twitterCards/BehaviorMetrics";
import { ContentInsights } from "@/components/analytics-components/twitterCards/ContentInsights";

const TwitterAnalyticsNew = () => {
  const mockData = {}; // replace with your API data
  const dateRange = "30d";

  return (
    <div className="min-h-screen bg-background">
      <MetricsGrid data={mockData} dateRange={dateRange} />
      <MainChart data={mockData} dateRange={dateRange} />
      <SecondaryCharts data={mockData} dateRange={dateRange} />
      <TopPerformingContent data={mockData} dateRange={dateRange} />
      <ContentInsights data={mockData} dateRange={dateRange} />
      <SentimentAnalysis data={mockData} dateRange={dateRange} />
    </div>
  );
};

export default TwitterAnalyticsNew;
