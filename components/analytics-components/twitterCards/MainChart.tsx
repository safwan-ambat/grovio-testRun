"use client";

import { ChevronDown } from "lucide-react";
import { useState, useMemo, useCallback, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  BarChart,
  Bar,
  LineChart,
  Line,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

// Generate empty data for chart when no API data is available
const generateEmptyChartData = (dateRange: string) => {
  // Fixed to a 7-day window regardless of external dateRange
  const days = 7;
  const dates = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    dates.push({
      date: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      impressions: 0,
      engagements: 0,
      bookmarks: 0,
      likes: 0,
      replies: 0,
      reposts: 0,
      shares: 0,
      profileVisits: 0,
      newFollows: 0,
      posts: 0,
    });
  }
  return dates;
};

const metricOptions = [
  "Impressions",
  "Bookmarks",
  "Engagements",
  "Likes",
  "New Follows",
  "Posts",
  "Profile visits",
  "Replies",
  "Reposts",
  "Shares",
];

// Fixed to Daily view for a 7-day window
const chartTypeOptions = ["Daily"];
const chartViewOptions = ["Bar", "Line", "Area"];

interface MainChartProps {
  data: any;
  dateRange: string;
}

export const MainChart: React.FC<MainChartProps> = ({ data, dateRange }) => {
  const [primaryMetric, setPrimaryMetric] = useState("Impressions");
  const [secondaryMetric, setSecondaryMetric] = useState(
    "Select secondary metric"
  );
  const [chartType, setChartType] = useState("Daily");
  const [chartView, setChartView] = useState("Bar");

  // New state for trends data
  const [trendsData, setTrendsData] = useState<any>(null);
  const [secondaryTrendsData, setSecondaryTrendsData] = useState<any>(null);
  const [isLoadingTrends, setIsLoadingTrends] = useState(false);
  const [isLoadingSecondaryTrends, setIsLoadingSecondaryTrends] =
    useState(false);
  const [trendsError, setTrendsError] = useState<string | null>(null);

  // Function to fetch trends data from your working API
  const fetchTrendsData = useCallback(
    async (metric: string, period: string) => {
      // Get account identifier from the data prop (added by API). If missing, try
      // username from metrics grid; if still missing, skip fetch to prevent 404s.
      const accountId =
        data?.identifier ||
        data?.raw_data?.identifier ||
        data?.metricsGrid?.userInfo?.username;

      if (!accountId) {
        setTrendsError("Missing account identifier");
        setTrendsData(null);
        return;
      }

      setIsLoadingTrends(true);
      setTrendsError(null);

      try {
        const response = await fetch("/api/analytics/twitter/trends", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            identifier: accountId,
            period: period.toLowerCase(),
            metric: metric.toLowerCase().replace(" ", "_"),
          }),
        });

        if (!response.ok) {
          throw new Error(`Failed to fetch trends data: ${response.status}`);
        }

        const result = await response.json();
        if (result.success) {
          setTrendsData(result.data);
          console.log(
            `✅ Loaded ${metric} trends for ${period}:`,
            result.data.trendsInfo
          );
        } else {
          throw new Error(result.error || "Failed to fetch trends data");
        }
      } catch (error) {
        console.error("Error fetching trends data:", error);
        setTrendsError(
          error instanceof Error ? error.message : "Failed to load trends data"
        );
        setTrendsData(null);
      } finally {
        setIsLoadingTrends(false);
      }
    },
    [data]
  );

  // Function to fetch secondary trends data
  const fetchSecondaryTrendsData = useCallback(
    async (metric: string, period: string) => {
      const accountId =
        data?.identifier ||
        data?.raw_data?.identifier ||
        data?.metricsGrid?.userInfo?.username;

      if (!accountId) {
        setSecondaryTrendsData(null);
        return;
      }

      setIsLoadingSecondaryTrends(true);

      try {
        const response = await fetch("/api/analytics/twitter/trends", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            identifier: accountId,
            period: period.toLowerCase(),
            metric: metric.toLowerCase().replace(" ", "_"),
          }),
        });

        if (!response.ok) {
          throw new Error(
            `Failed to fetch secondary trends: ${response.status}`
          );
        }

        const result = await response.json();
        if (result.success) {
          setSecondaryTrendsData(result.data);
          console.log(
            `✅ Loaded secondary ${metric} trends for ${period}:`,
            result.data.trendsInfo
          );
        } else {
          console.error("Failed to fetch secondary trends:", result.error);
          setSecondaryTrendsData(null);
        }
      } catch (error) {
        console.error("Error fetching secondary trends:", error);
        setSecondaryTrendsData(null);
      } finally {
        setIsLoadingSecondaryTrends(false);
      }
    },
    [data]
  );

  // Fetch trends data when metric or period changes
  useEffect(() => {
    const metricMap: { [key: string]: string } = {
      Impressions: "impressions",
      Bookmarks: "bookmarks",
      Engagements: "engagements",
      Likes: "likes",
      "New Follows": "new_follows",
      Posts: "posts",
      "Profile visits": "profile_visits",
      Replies: "replies",
      Reposts: "reposts",
      Shares: "shares",
    };

    const periodMap: { [key: string]: string } = {
      Daily: "daily",
    };

    const apiMetric = metricMap[primaryMetric];
    const apiPeriod = periodMap["Daily"]; // lock to daily

    if (apiMetric && apiPeriod) {
      const accountId =
        data?.identifier ||
        data?.raw_data?.identifier ||
        data?.metricsGrid?.userInfo?.username;
      console.log(
        `🔄 Fetching primary trends: ${apiMetric} (${apiPeriod}) for account: ${accountId}`
      );
      fetchTrendsData(apiMetric, apiPeriod);
    }
  }, [primaryMetric, chartType, fetchTrendsData]);

  // Fetch secondary trends data when secondary metric changes
  useEffect(() => {
    if (secondaryMetric === "Select secondary metric") {
      setSecondaryTrendsData(null);
      return;
    }

    const metricMap: { [key: string]: string } = {
      Impressions: "impressions",
      Bookmarks: "bookmarks",
      Engagements: "engagements",
      Likes: "likes",
      "New Follows": "new_follows",
      Posts: "posts",
      "Profile visits": "profile_visits",
      Replies: "replies",
      Reposts: "reposts",
      Shares: "shares",
    };

    const periodMap: { [key: string]: string } = {
      Daily: "daily",
    };

    const apiMetric = metricMap[secondaryMetric];
    const apiPeriod = periodMap["Daily"]; // lock to daily

    if (apiMetric && apiPeriod) {
      const accountId =
        data?.raw_data?.identifier || data?.identifier || "narendramodi";
      console.log(
        `🔄 Fetching secondary trends: ${apiMetric} (${apiPeriod}) for account: ${accountId}`
      );
      fetchSecondaryTrendsData(apiMetric, apiPeriod);
    }
  }, [secondaryMetric, chartType, fetchSecondaryTrendsData]);

  // Merge primary and secondary trends data for chart display
  const currentData = useMemo(() => {
    let baseData: any[] = [];

    // Priority 1: Use trends data if available
    if (trendsData?.chartData && Array.isArray(trendsData.chartData)) {
      baseData = [...trendsData.chartData];
    } else if (
      data?.chartData?.chartsData &&
      Array.isArray(data.chartData.chartsData)
    ) {
      // Priority 2: Use regular analytics data if available
      baseData = [...data.chartData.chartsData];
    } else {
      // Priority 3: Generate empty data with zeros
      baseData = generateEmptyChartData(dateRange);
    }

    // Enforce 7 most recent data points
    baseData = Array.isArray(baseData) ? baseData.slice(-7) : baseData;

    // Merge secondary metric data if available
    if (
      secondaryTrendsData?.chartData &&
      Array.isArray(secondaryTrendsData.chartData)
    ) {
      const secondaryData = secondaryTrendsData.chartData;

      // Merge secondary data into primary data by matching dates
      baseData = baseData.map((primaryItem: any) => {
        const secondaryItem = secondaryData.find(
          (secItem: any) => secItem.date === primaryItem.date
        );
        if (secondaryItem) {
          // Copy secondary metric values, keep primary metric values
          const merged = { ...primaryItem };
          Object.keys(secondaryItem).forEach((key) => {
            if (key !== "date" && secondaryItem[key] > 0) {
              merged[key] = secondaryItem[key];
            }
          });
          return merged;
        }
        return primaryItem;
      });

      console.log("✅ Merged secondary metric data into chart");
    }

    return baseData;
  }, [trendsData, secondaryTrendsData, data, dateRange]);

  // Convert metric names to data keys
  const getMetricKey = (metric: string): string => {
    const keyMap: { [key: string]: string } = {
      Impressions: "impressions",
      Bookmarks: "bookmarks",
      Engagements: "engagements",
      Likes: "likes",
      "New Follows": "newFollows",
      Posts: "posts",
      "Profile visits": "profileVisits",
      Replies: "replies",
      Reposts: "reposts",
      Shares: "shares",
    };
    return keyMap[metric] || "impressions";
  };

  const primaryKey = getMetricKey(primaryMetric);
  const secondaryKey =
    secondaryMetric !== "Select secondary metric"
      ? getMetricKey(secondaryMetric)
      : null;
  const hasSecondaryMetric = secondaryKey !== null;

  const maxValue = useMemo(() => {
    const primaryValues = currentData.map((d: any) => d[primaryKey] || 0);
    const secondaryValues = hasSecondaryMetric
      ? currentData.map((d: any) => d[secondaryKey] || 0)
      : [];
    return Math.max(...primaryValues, ...secondaryValues);
  }, [currentData, primaryKey, secondaryKey, hasSecondaryMetric]);

  const formatValue = (value: number) => {
    if (value >= 1000000) {
      return `${(value / 1000000).toFixed(1)}M`;
    } else if (value >= 1000) {
      return `${(value / 1000).toFixed(0)}K`;
    }
    return value.toString();
  };

  const yAxisLabels = useMemo(() => {
    const steps = 5;
    const stepValue = maxValue / steps;
    return Array.from({ length: steps + 1 }, (_, i) =>
      formatValue(Math.round(maxValue - stepValue * i))
    );
  }, [maxValue]);

  // Custom tooltip content
  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-gblack border border-zinc-700 rounded-lg p-3 shadow-lg">
          <p className="text-zinc-300 text-sm mb-1">{label}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-white/90 ">
              <span style={{ color: "white/90" }}>{entry.name}: </span>
              {formatValue(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  return (
    <div className="p-6 rounded-xl border border-border bg-card">
      {/* Header with dropdowns */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          {/* Primary metric */}
          <div className="flex items-center gap-2">
            <div className="w-1 h-5 bg-[#4B3CB2] rounded-full"></div>
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 text-foreground font-medium hover:text-muted-foreground transition-colors">
                {primaryMetric}
                <ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                {metricOptions.map((option) => (
                  <DropdownMenuItem
                    key={option}
                    onClick={() => setPrimaryMetric(option)}
                    className="cursor-pointer"
                  >
                    {option}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          {/* Secondary metric */}
          <div className="flex items-center gap-2">
            {hasSecondaryMetric && (
              <div className="w-1 h-5 bg-[#7E6FDB] rounded-full"></div>
            )}
            <DropdownMenu>
              <DropdownMenuTrigger className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors text-sm">
                {secondaryMetric}
                <ChevronDown className="h-4 w-4" />
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-48">
                <DropdownMenuItem
                  onClick={() => setSecondaryMetric("Select secondary metric")}
                  className="cursor-pointer text-muted-foreground"
                >
                  None
                </DropdownMenuItem>
                {metricOptions
                  .filter((option) => option !== primaryMetric)
                  .map((option) => (
                    <DropdownMenuItem
                      key={option}
                      onClick={() => setSecondaryMetric(option)}
                      className="cursor-pointer"
                    >
                      {option}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        {/* Chart settings */}
        <div className="flex items-center gap-3">
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 text-foreground hover:text-muted-foreground transition-colors text-sm">
              {chartType}
              <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-32">
              {chartTypeOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setChartType(option)}
                  className="cursor-pointer"
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
          <DropdownMenu>
            <DropdownMenuTrigger className="flex items-center gap-2 text-foreground hover:text-muted-foreground transition-colors text-sm">
              {chartView}
              <ChevronDown className="h-4 w-4" />
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-32">
              {chartViewOptions.map((option) => (
                <DropdownMenuItem
                  key={option}
                  onClick={() => setChartView(option)}
                  className="cursor-pointer"
                >
                  {option}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Chart */}
      <div className="h-80">
        {(isLoadingTrends || isLoadingSecondaryTrends) && (
          <div className="flex items-center justify-center h-full">
            <div className="text-muted-foreground">
              Loading {isLoadingTrends ? "primary" : ""}{" "}
              {isLoadingSecondaryTrends ? "secondary" : ""} trends data...
            </div>
          </div>
        )}
        {trendsError && (
          <div className="flex items-center justify-center h-full">
            <div className="text-red-400">Error: {trendsError}</div>
          </div>
        )}
        {!isLoadingTrends &&
          !isLoadingSecondaryTrends &&
          !trendsError &&
          trendsData?.trendsInfo &&
          trendsData.trendsInfo.total > 0 && (
            <div className="mb-2 text-xs text-muted-foreground text-center">
              📊 Live Data: {trendsData.trendsInfo.total.toLocaleString()} total{" "}
              {primaryMetric.toLowerCase()}
              {secondaryTrendsData?.trendsInfo
                ? ` + ${secondaryTrendsData.trendsInfo.total.toLocaleString()} ${secondaryMetric.toLowerCase()}`
                : ""}{" "}
              ({chartType.toLowerCase()})
            </div>
          )}
        {!isLoadingTrends && !isLoadingSecondaryTrends && !trendsError && (
          <ResponsiveContainer width="100%" height="100%">
            {chartView === "Bar" ? (
              <BarChart
                data={currentData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="white"
                  opacity={0.1}
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={formatValue}
                />
                <Tooltip
                  content={<CustomTooltip />}
                  cursor={{ fill: "rgba(255, 255, 255, 0.1)" }}
                />
                <Bar
                  dataKey={primaryKey}
                  fill="#372B84"
                  radius={[4, 4, 0, 0]}
                  maxBarSize={hasSecondaryMetric ? 40 : 60}
                  name={primaryMetric}
                />
                {hasSecondaryMetric && (
                  <Bar
                    dataKey={secondaryKey}
                    fill="#7E6FDB"
                    radius={[4, 4, 0, 0]}
                    maxBarSize={40}
                    name={secondaryMetric}
                  />
                )}
              </BarChart>
            ) : chartView === "Line" ? (
              <LineChart
                data={currentData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  opacity={0.3}
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={formatValue}
                />
                <Tooltip content={<CustomTooltip />} />
                <Line
                  type="monotone"
                  dataKey={primaryKey}
                  stroke="#4B3CB2"
                  strokeWidth={3}
                  dot={{ fill: "#4B3CB2", strokeWidth: 0, r: 5 }}
                  activeDot={{
                    r: 7,
                    stroke: "#4B3CB2",
                    strokeWidth: 2,
                    fill: "white",
                  }}
                  name={primaryMetric}
                />
                {hasSecondaryMetric && (
                  <Line
                    type="monotone"
                    dataKey={secondaryKey}
                    stroke="#7E6FDB"
                    strokeWidth={3}
                    dot={{ fill: "#8B5CF6", strokeWidth: 0, r: 5 }}
                    activeDot={{
                      r: 7,
                      stroke: "#8B5CF6",
                      strokeWidth: 2,
                      fill: "white",
                    }}
                    name={secondaryMetric}
                  />
                )}
              </LineChart>
            ) : (
              <AreaChart
                data={currentData}
                margin={{ top: 20, right: 30, left: 20, bottom: 5 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="hsl(var(--border))"
                  opacity={0.3}
                  horizontal={true}
                  vertical={false}
                />
                <XAxis
                  dataKey="date"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: "hsl(var(--muted-foreground))" }}
                  tickFormatter={formatValue}
                />
                <Tooltip content={<CustomTooltip />} />
                <Area
                  type="monotone"
                  dataKey={primaryKey}
                  stroke="#4B3CB2"
                  strokeWidth={2}
                  fill="rgba(75, 60, 178, 0.1)"
                  fillOpacity={0.6}
                  name={primaryMetric}
                />
                {hasSecondaryMetric && (
                  <Area
                    type="monotone"
                    dataKey={secondaryKey}
                    stroke="#7E6FDB"
                    strokeWidth={2}
                    fill="rgba(139, 92, 246, 0.1)"
                    fillOpacity={0.6}
                    name={secondaryMetric}
                  />
                )}
              </AreaChart>
            )}
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
