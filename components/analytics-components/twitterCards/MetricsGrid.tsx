import { CheckCircle } from "lucide-react";
import { MetricCard } from "@/components/analytics-components/cards/metricCard";

interface MetricsGridProps {
  data: any;
  dateRange: string;
}

const metricsData = [
  {
    title: "Following vs Followers",
    value: "150",
    subtitle: "/ 1.1K",
    change: null,
    image: "/images/general/completness.svg",
    highlight: true,
  },
  {
    title: "Impressions",
    value: "17.6K",
    change: "-7.3%",
    changeType: "negative" as const,
  },
  {
    title: "Engagement rate",
    value: "3.7%",
    change: "-7.4%",
    changeType: "negative" as const,
  },
  {
    title: "Engagements",
    value: "655",
    change: "-14%",
    changeType: "negative" as const,
  },
  {
    title: "Profile visits",
    value: "130",
    change: "-52%",
    changeType: "negative" as const,
  },
  {
    title: "Replies",
    value: "89",
    change: "41%",
    changeType: "positive" as const,
  },
  {
    title: "Likes",
    value: "219",
    change: "41%",
    changeType: "positive" as const,
  },
  {
    title: "Reposts",
    value: "4",
    change: "-50%",
    changeType: "negative" as const,
  },
  {
    title: "Bookmarks",
    value: "6",
    change: "-81%",
    changeType: "negative" as const,
  },
  {
    title: "Shares",
    value: "0",
    change: "-100%",
    changeType: "negative" as const,
  },
];

export const MetricsGrid: React.FC<MetricsGridProps> = ({
  data,
  dateRange,
}) => {
  // Use API data if available, otherwise fall back to hardcoded data
  const metricsToDisplay = data?.metricsGrid?.metrics || metricsData;
  const userInfo = data?.metricsGrid?.userInfo;

  return (
    <div className="py-0">
      <div className="mb-6">
        <h2 className="text-2xl font-semibold">Account Overview</h2>
        {userInfo && (
          <p className="text-sm text-muted-foreground mt-1">
            @{userInfo.username} • {userInfo.display_name}
            {userInfo.verified && (
              <span className="ml-2 text-blue-500">✓ Verified</span>
            )}
          </p>
        )}
      </div>
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        {metricsToDisplay.map((metric: any, index: number) => (
          <MetricCard
            key={index}
            title={metric.title}
            value={
              metric.subtitle
                ? `${metric.value}${metric.subtitle}`
                : metric.value
            }
            change={metric.change || undefined}
            image={metric.image}
            trend={
              metric.changeType === "positive"
                ? "up"
                : metric.changeType === "negative"
                ? "down"
                : "neutral"
            }
          />
        ))}
      </div>
    </div>
  );
};
