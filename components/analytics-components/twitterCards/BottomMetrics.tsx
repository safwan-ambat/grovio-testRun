import { Badge } from "@/components/ui/badge";

interface BottomMetricsProps {
  data?: any;
  dateRange?: string;
}

interface Metric {
  icon: string; // Changed to string for image paths
  label: string;
  value: string;
  change: string;
  changeLabel: string;
  changeType: "positive" | "negative" | "neutral";
}

export function BottomMetrics({ data, dateRange }: BottomMetricsProps) {
  // Debug logging to see what data we're receiving
  console.log("🔍 BottomMetrics received data:", {
    hasData: !!data,
    hasBottomMetrics: !!data?.bottomMetrics,
    bottomMetricsCount: data?.bottomMetrics?.length || 0,
    dataKeys: data ? Object.keys(data) : [],
    bottomMetricsData: data?.bottomMetrics,
  });

  // Always show the 3 cards - use real API data when available, or fallback values when not
  const metrics: Metric[] = data?.bottomMetrics || [
    {
      icon: "/images/general/msg3.svg",
      label: "Avg. Replies per Tweet",
      value: "0",
      change: "",
      changeLabel: "from last period",
      changeType: "neutral" as const,
    },
    {
      icon: "/images/general/keyword.svg",
      label: "Top Hashtag Performance",
      value: "No data",
      change: "",
      changeLabel: "No hashtags found",
      changeType: "neutral" as const,
    },
    {
      icon: "/images/general/growth.svg",
      label: "Follower Growth Rate",
      value: "0%",
      change: "",
      changeLabel: "growth period",
      changeType: "neutral" as const,
    },
  ];

  return (
    <div className="h-full flex flex-col justify-between gap-2">
      {metrics.map((metric) => (
        <div
          key={metric.label}
          className="relative flex items-center gap-4 p-3 rounded-lg border
              bg-gblack transition-all duration-200
              flex-1 min-h-0 overflow-hidden group"
        >
          {/* Glass gradient overlay */}
          <div
            className="absolute inset-0 bg-gradient-to-br from-white/[0.08] via-transparent to-transparent
              opacity-40 group-hover:opacity-80 transition-opacity duration-200 pointer-events-none"
          />

          <div
            className="w-7 h-7 bg-zinc-800/80 backdrop-blur-sm rounded-lg flex items-center
              justify-center flex-shrink-0 relative z-10 border border-zinc-700/50"
          >
            <img
              src={metric.icon}
              alt={metric.label}
              className="w-4 h-4 filter brightness-0 invert "
            />
          </div>

          <div className="flex-1 min-w-0 relative z-10">
            <div className="text-xs text-muted-foreground mb-2 leading-tight">
              {metric.label}
            </div>
            <div className="text-lg font-semibold text-white leading-none">
              {metric.value}
            </div>
            <div className="text-[11px] text-muted-foreground mt-0.5 leading-tight">
              {metric.changeLabel}
            </div>
          </div>

          {metric.change && (
            <Badge
              variant="outline"
              className={`text-[9px] px-1.5 py-0.5 h-4 font-normal border flex-shrink-0
                  relative z-10 backdrop-blur-sm ${
                    metric.changeType === "positive"
                      ? "text-ggreen border-ggreen/30 bg-ggreen/10"
                      : metric.changeType === "negative"
                      ? "text-gred border-gred/30 bg-gred/10"
                      : "border-zinc-700/50 text-zinc-400 bg-zinc-800/20"
                  }`}
            >
              {metric.change}
            </Badge>
          )}
        </div>
      ))}
    </div>
  );
}
