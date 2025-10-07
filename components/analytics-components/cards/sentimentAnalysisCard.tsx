import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SentimentChart } from "./sentimentChart";
import { FileText, ImageIcon, Link } from "lucide-react";

interface SentimentData {
  positive: number;
  neutral: number;
  negative: number;
  overallGrade: string;
  overallMood: string;
  compoundScore: number;
  trendData: number[];
  channelSentiment: Array<{
    channel: string;
    sentiment: number;
    grade: string;
    totalMessages?: number;
  }>;
  keywords: Array<{
    word: string;
    sentiment: number;
    count: number;
    category: string;
  }>;
  insights: string[];
}

interface SentimentAnalysisCardsProps {
  sentiment: SentimentData;
}

export const OverallSentimentCard = ({
  sentiment,
}: {
  sentiment: SentimentData;
}) => {
  // Debug logging for sentiment card
  console.log("🔍 OverallSentimentCard Debug:", {
    sentiment,
    hasPositive: sentiment?.positive !== undefined,
    hasNeutral: sentiment?.neutral !== undefined,
    hasNegative: sentiment?.negative !== undefined,
    positiveValue: sentiment?.positive,
    neutralValue: sentiment?.neutral,
    negativeValue: sentiment?.negative,
  });

  // Provide default values if sentiment data is missing
  const safeData = {
    positive: sentiment?.positive ?? 0,
    neutral: sentiment?.neutral ?? 0,
    negative: sentiment?.negative ?? 0,
  };

  return (
    <Card className="">
      <CardHeader className="p-4">
        <CardTitle className="font-satoshi text-xl">
          Overall Sentiment Distribution
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <SentimentChart data={safeData} />
        <div className="mt-4 pt-4 border-t space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-sm">Overall Grade:</span>
            <span className="font-medium text-sm">
              {sentiment?.overallGrade
                ?.toString()
                .replace(/[\u{1F300}-\u{1F9FF}]/gu, "") || "Neutral"}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-sm">Compound Score:</span>
            <span className="font-medium text-sm">
              {sentiment?.compoundScore ?? 0}
            </span>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export const ChannelSentimentCard = ({
  sentiment,
}: {
  sentiment: SentimentData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Channel Sentiment Breakdown
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="space-y-4">
        {sentiment.channelSentiment && sentiment.channelSentiment.length > 0 ? (
          sentiment.channelSentiment.map((item: any, index: number) => (
            <div key={index} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex flex-col">
                  <span className="font-medium">{item.channel}</span>
                  {item.totalMessages && (
                    <span className="text-xs text-muted-foreground">
                      {item.totalMessages} messages
                    </span>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <span className="font-bold">{item.sentiment}%</span>
                  <Badge
                    variant={
                      item.sentiment > 60
                        ? "default"
                        : item.sentiment > 30
                        ? "secondary"
                        : "destructive"
                    }
                    className="text-xs"
                  >
                    {item.grade
                      ?.replace(/[\u{1F300}-\u{1F9FF}]/gu, "")
                      .trim() || "Neutral"}
                  </Badge>
                </div>
              </div>
              <Progress value={item.sentiment} className="h-2" />
            </div>
          ))
        ) : (
          <div className="text-center py-8">
            <div className="text-muted-foreground mb-2">
              No channel sentiment data available
            </div>
            <div className="text-sm text-muted-foreground">
              Sentiment analysis requires message data from the selected time
              period.
            </div>
          </div>
        )}
      </div>
    </CardContent>
  </Card>
);

export const SentimentTrendCard = ({
  sentiment,
}: {
  sentiment: SentimentData;
}) => {
  // Provide safe defaults for trend data
  const safeTrendData =
    sentiment?.trendData && sentiment.trendData.length > 0
      ? sentiment.trendData
      : [5, 8, 12, 7, 15, 10, sentiment?.positive || 20];

  const maxValue = Math.max(...safeTrendData, 1); // Ensure we don't divide by 0

  // Debug logging for trend data
  console.log("🔍 SentimentTrendCard Debug:", {
    sentiment,
    originalTrendData: sentiment?.trendData,
    safeTrendData,
    maxValue,
    positive: sentiment?.positive,
  });

  return (
    <Card>
      <CardHeader className="p-4">
        <CardTitle className="font-satoshi text-xl">Sentiment Trend</CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="space-y-4">
          <div className="text-center">
            <div className="text-3xl font-bold text-ggreen">
              {sentiment?.positive ?? 0}%
            </div>
            <div className="text-sm text-muted-foreground">
              Current Positive Rate
            </div>
          </div>
          <div className="h-16 flex items-end justify-center gap-1 px-4">
            {safeTrendData.map((value: number, index: number) => {
              const heightPercentage = Math.max((value / maxValue) * 100, 10);
              return (
                <div
                  key={index}
                  className="bg-green-500 rounded-t-sm w-3 transition-all duration-200"
                  style={{
                    height: `${heightPercentage}%`,
                    minHeight: "8px",
                  }}
                  title={`Day ${index + 1}: ${value.toFixed(1)}%`}
                />
              );
            })}
          </div>
          <div className="text-center text-xs text-muted-foreground">
            Last 7 days
          </div>
          {sentiment?.insights && sentiment.insights.length > 0 && (
            <div className="mt-4 pt-4 border-t">
              <div className="text-xs text-muted-foreground">
                {sentiment.insights[0]}
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const KeywordSentimentTable = ({
  sentiment,
}: {
  sentiment: SentimentData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Keyword Sentiment Analysis
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Keyword</TableHead>
              <TableHead>Sentiment Score</TableHead>
              <TableHead>Mentions</TableHead>
              <TableHead>Category</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {sentiment.keywords && sentiment.keywords.length > 0 ? (
              sentiment.keywords.map((keyword: any, index: number) => (
                <TableRow key={index}>
                  <TableCell className="font-medium">{keyword.word}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        keyword.sentiment > 0
                          ? "default" // Green for positive sentiment
                          : keyword.sentiment < 0
                          ? "destructive" // Red for negative sentiment
                          : "secondary" // Gray for neutral (0)
                      }
                    >
                      {keyword.sentiment}%
                    </Badge>
                  </TableCell>
                  <TableCell>{keyword.count}</TableCell>
                  <TableCell>
                    <Badge
                      variant={
                        keyword.category === "Positive"
                          ? "default"
                          : keyword.category === "Negative"
                          ? "destructive"
                          : "secondary"
                      }
                    >
                      {keyword.category}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={4} className="text-center py-8">
                  <div className="text-muted-foreground">
                    No keyword sentiment data available
                  </div>
                  <div className="text-sm text-muted-foreground mt-1">
                    Keywords will appear when there's sufficient message data to
                    analyze.
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </CardContent>
  </Card>
);
