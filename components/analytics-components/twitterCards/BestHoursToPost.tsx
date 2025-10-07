import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

interface HourData {
  time: string;
  engagement: number;
}

interface BestHoursToPostProps {
  data?: {
    bestHours?: {
      hourlyAnalysis?: Record<string, any>;
      peakHour?: number | null;
      peakEngagementScore?: string;
      totalTweets?: number;
    };
  };
  dateRange?: string;
}

export const BestHoursToPost: React.FC<BestHoursToPostProps> = ({
  data,
  dateRange,
}) => {
  // Transform API data to component format
  const transformApiDataToHourData = (apiData?: any): HourData[] => {
    if (!apiData?.bestHours?.hourlyAnalysis) {
      return [];
    }

    return Object.entries(apiData.bestHours.hourlyAnalysis)
      .map(([hour, value]: [string, any]) => {
        const engagement = value?.engagement_score ?? value?.engagement;

        if (engagement === undefined || engagement === null) {
          return null;
        }

        return {
          time: `${hour}:00`,
          engagement: Number(engagement) || 0,
        };
      })
      .filter(Boolean) as HourData[];
  };

  const hourData: HourData[] = transformApiDataToHourData(data);
  const hasData = hourData.length > 0;

  const maxEngagement = hasData
    ? Math.max(...hourData.map((h) => h.engagement))
    : 0;

  const peakHour = hasData
    ? hourData.reduce((peak, current) =>
        current.engagement > peak.engagement ? current : peak
      )
    : null;

  return (
    <Card className="min-h-[380px]">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">
          Best Hours to Post
        </CardTitle>
        <CardDescription>
          {dateRange ? `Based on ${dateRange}` : "Average engagement"}
        </CardDescription>
      </CardHeader>

      <CardContent className="max-h-[240px] overflow-y-auto">
        {hasData ? (
          <>
            <div className="space-y-3">
              {hourData.map((item) => (
                <div key={item.time} className="flex items-center gap-3">
                  {/* Time label */}
                  <div className="w-12 text-xs text-muted-foreground text-right">
                    {item.time}
                  </div>

                  {/* Progress bar */}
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

                  {/* Engagement % */}
                  <div className="w-8 text-xs text-foreground font-medium text-right">
                    {item.engagement}%
                  </div>
                </div>
              ))}
            </div>

            {/* Peak Hour */}
            <div className="mt-4 text-xs text-muted-foreground flex items-center gap-1">
              <div className="w-2 h-2 bg-chart-primary rounded-full" />
              <span>
                {data?.bestHours?.peakHour !== undefined &&
                data?.bestHours?.peakHour !== null
                  ? `Peak time: ${data.bestHours.peakHour}:00 (${
                      data.bestHours.peakEngagementScore || "0%"
                    })`
                  : peakHour
                  ? `Peak time: ${peakHour.time} with ${peakHour.engagement}% engagement`
                  : "Peak time unavailable"}
              </span>
            </div>
          </>
        ) : (
          <div className="flex flex-col gap-2 text-sm text-muted-foreground">
            <span>No hourly engagement data available for this period.</span>
            {typeof data?.bestHours?.totalTweets === "number" && (
              <span className="text-xs">
                Tweets analyzed: {data.bestHours.totalTweets}
              </span>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
};
