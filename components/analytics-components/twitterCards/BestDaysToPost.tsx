import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

interface BestDay {
  day: string;
  engagement: number;
}

interface BestDaysToPostProps {
  data?: {
    bestDays?: {
      dailyAnalysis?: Record<string, any>;
      bestDay?: string | null;
      bestDayScore?: string;
      totalTweets?: number;
    };
  };
  dateRange?: string;
}

export const BestDaysToPost: React.FC<BestDaysToPostProps> = ({
  data,
  dateRange,
}) => {
  // Transform API data to component format
  const transformApiDataToDayData = (apiData?: any): BestDay[] => {
    if (!apiData?.bestDays?.dailyAnalysis) {
      return [];
    }

    return Object.entries(apiData.bestDays.dailyAnalysis)
      .map(([day, value]: [string, any]) => {
        const engagement = value?.engagement_score ?? value?.engagement;

        if (engagement === undefined || engagement === null) {
          return null;
        }

        return {
          day: day.substring(0, 3),
          engagement: Number(engagement) || 0,
        };
      })
      .filter(Boolean) as BestDay[];
  };

  const dayData: BestDay[] = transformApiDataToDayData(data);
  const hasData = dayData.length > 0;

  const maxEngagement = hasData
    ? Math.max(...dayData.map((d) => d.engagement))
    : 0;

  const bestDay = hasData
    ? dayData.reduce((best, current) =>
        current.engagement > best.engagement ? current : best
      )
    : null;

  const dayMap: Record<string, string> = {
    Mon: "Monday",
    Tue: "Tuesday",
    Wed: "Wednesday",
    Thu: "Thursday",
    Fri: "Friday",
    Sat: "Saturday",
    Sun: "Sunday",
  };

  return (
    <Card className="min-h-[380px]">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Best Days to Post
        </CardTitle>
        <CardDescription>
          {dateRange ? `Based on ${dateRange}` : "Weekly average"}
        </CardDescription>
      </CardHeader>

      <CardContent className="max-h-[240px] overflow-y-auto">
        {hasData ? (
          <>
            <div className="space-y-3">
              {dayData.map((item) => (
                <div key={item.day} className="flex items-center gap-3">
                  <div className="w-12 text-xs text-muted-foreground text-right">
                    {item.day}
                  </div>
                  <div className="flex-1 h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#4B3CB2] rounded-full transition-all duration-500"
                      style={{
                        width: `${
                          (item.engagement / (maxEngagement || 1)) * 100
                        }%`,
                      }}
                    />
                  </div>
                  <div className="w-8 text-xs text-foreground font-medium text-right">
                    {item.engagement}%
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-2 h-2 bg-chart-primary rounded-full" />
              <span>
                {data?.bestDays?.bestDay
                  ? `Best day: ${data.bestDays.bestDay} (${
                      data.bestDays.bestDayScore || "0%"
                    })`
                  : bestDay
                  ? `Best day: ${dayMap[bestDay.day]} with ${
                      bestDay.engagement
                    }% engagement`
                  : "Best day unavailable"}
              </span>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <span>No daily engagement data available for this period.</span>
            {typeof data?.bestDays?.totalTweets === "number" && (
              <span className="text-xs">
                Tweets analyzed: {data.bestDays.totalTweets}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
