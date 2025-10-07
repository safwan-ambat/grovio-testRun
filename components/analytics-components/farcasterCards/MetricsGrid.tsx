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
    title: "Recasts",
    value: "4",
    change: "-50%",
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
        {metricsToDisplay.map((metric: any, index: number) => {
          // Ensure mapping matches title "Following vs Followers"
          let displayValue: string | number = metric.value;
          const titleText = String(metric.title || "")
            .trim()
            .toLowerCase();

          if (titleText === "following vs followers" && metric.subtitle) {
            const left = String(metric.value);
            const right = String(metric.subtitle)
              .replace(/[^0-9,.]/g, "")
              .trim();
            // Show Following (right) first, then Followers (left)
            displayValue = `${right} / ${left}`;
          } else if (metric.subtitle) {
            displayValue = `${metric.value}${metric.subtitle}`;
          }

          return (
            <MetricCard
              key={index}
              title={metric.title}
              value={displayValue}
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
          );
        })}
      </div>
    </div>
  );
};
