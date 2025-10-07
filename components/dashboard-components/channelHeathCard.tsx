import type React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Sparkline } from "@/components/dashboard-components/sparkline";

interface ChannelHealthCardProps {
  channel: {
    name: string;
    engagement: string;
    sentiment: string;
    newJoiners: string;
    trend: "up" | "down";
    sparklineData: number[];
  };
}

const getSentimentColor = (sentiment: string) => {
  switch (sentiment.toLowerCase()) {
    case "positive":
      return "text-green-600 dark:text-green-400";
    case "neutral":
      return "text-yellow-600 dark:text-yellow-400";
    case "negative":
      return "text-red-600 dark:text-red-400";
    default:
      return "text-gray-600 dark:text-gray-400";
  }
};

export const ChannelHealthCard: React.FC<ChannelHealthCardProps> = ({
  channel,
}) => {
  return (
    <Card>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold text-base">{channel.name}</h3>
            <Sparkline
              data={channel.sparklineData}
              trend={channel.trend}
              width={48}
              height={20}
            />
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Engagement</span>
              <span className="text-sm font-medium">{channel.engagement}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">Sentiment</span>
              <span
                className={`text-sm font-medium ${getSentimentColor(
                  channel.sentiment
                )}`}
              >
                {channel.sentiment}
              </span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">New Joiners</span>
              <span className="text-sm font-medium text-green-600">
                {channel.newJoiners}
              </span>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};