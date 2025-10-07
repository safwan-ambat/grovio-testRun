import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Hash, MessageCircle, TrendingUp } from "lucide-react";
import { ChangeIndicator } from "@/components/analytics-components/ChangeIndicator";
import { useVioNavigation } from "@/lib/vioNavigation";

// Helper function to determine time period label - moved outside component to avoid hydration issues
const getTimePeriodLabel = (time: any, fallbackIndex: number): string => {
  try {
    const timeStr = typeof time === "string" ? time : String(time || "");
    const timeUpper = timeStr.toUpperCase();

    // Determine period based on actual time
    if (timeUpper.includes("AM")) {
      return "Morning Peak";
    } else if (timeUpper.includes("PM")) {
      // Extract hour from PM time (e.g., "4-5 PM" -> 4)
      const hourMatch = timeUpper.match(/(\d+)/);
      const hour = hourMatch ? parseInt(hourMatch[1], 10) : 12;

      if (hour === 12 || hour <= 5) {
        return "Afternoon Peak";
      } else {
        return "Evening Peak";
      }
    }

    // Fallback based on index if time parsing fails
    return fallbackIndex === 0
      ? "Peak Time"
      : fallbackIndex === 1
      ? "Secondary Peak"
      : "Alternative Peak";
  } catch (error) {
    // Safe fallback if any parsing fails
    return fallbackIndex === 0
      ? "Peak Time"
      : fallbackIndex === 1
      ? "Secondary Peak"
      : "Alternative Peak";
  }
};

interface TrendingTopic {
  topic: string;
  mentions?: number;
  growth?: number;
  engagement?: number;
  sentiment?: number;
  category?: string;
}

interface ContentData {
  textPerformanceGrade: string;
  mediaPerformanceGrade: string;
  linkPerformanceGrade: string;
  textPerformance: number;
  mediaPerformance: number;
  linkPerformance: number;
  replyRate: number;
  emojiUsage: number;
  viralContent: number;
}

interface SentimentData {
  positive: number;
}

interface TrendAnalysisCardsProps {
  trending: TrendingTopic[];
  content: ContentData;
  sentiment: SentimentData;
}

export const TrendingTopicsCard = ({
  trending,
}: {
  trending: TrendingTopic[];
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">Trending Topics</CardTitle>
      <CardDescription>Top topics by growth and engagement</CardDescription>
    </CardHeader>
    <CardContent className="p-4">
      <div className="space-y-4">
        {trending.map((topic: any, index: number) => (
          <div
            key={index}
            className="flex items-center justify-between p-4 border rounded-lg hover:bg-muted/50 transition-colors"
          >
            <div className="flex-1 min-w-0">
              <div className="font-medium text-base truncate">
                {typeof topic.topic === "string"
                  ? topic.topic
                  : typeof topic.topic === "object" && topic.topic !== null
                  ? JSON.stringify(topic.topic)
                  : String(topic.topic || "Unknown Topic")}
              </div>
              {topic.mentions != null ? (
                <div className="text-sm text-muted-foreground">
                  Mentions: {topic.mentions}
                </div>
              ) : (
                <div className="text-sm text-muted-foreground">
                  Engagement: {topic.engagement}% | Sentiment: {topic.sentiment}
                  %
                </div>
              )}
            </div>
            {topic.mentions == null && (
              <div className="text-right ml-4 flex-shrink-0">
                <ChangeIndicator value={topic.growth ?? 0} />
                <Badge
                  variant={
                    topic.category === "Positive"
                      ? "default"
                      : topic.category === "Negative"
                      ? "destructive"
                      : "secondary"
                  }
                  className="text-xs mt-1 inline-block"
                >
                  {topic.category}
                </Badge>
              </div>
            )}
          </div>
        ))}
      </div>
    </CardContent>
  </Card>
);

const getMetricColorClass = (value: string) => {
  const v = value.toLowerCase();

  // Check if it's one of the 4 specific categories
  if (
    v.includes("engagement") ||
    v.includes("participation") ||
    v.includes("sentiment") ||
    v.includes("share")
  ) {
    const percentageMatch = value.match(/([+-]?\d+(?:\.\d+)?)%/);

    if (percentageMatch) {
      const percentage = parseFloat(percentageMatch[1]);

      if (percentage > 0) {
        return "text-ggreen"; // Green for positive
      } else if (percentage < 0) {
        return "text-gred"; // Red for negative
      }
    }

    return "text-muted-foreground";
  }

  return "text-muted-foreground";
};

export const ContentSuggestionsCard = ({
  content,
  sentiment,
  suggestions,
  contentActions,
}: {
  content: ContentData;
  sentiment: SentimentData;
  suggestions?: Record<string, string>;
  contentActions?: Array<{
    action: string;
    icon: string;
    description: string;
  }>;
}) => {
  const { navigateToVioMode } = useVioNavigation();

  const handleSuggestContent = async () => {
    await navigateToVioMode({
      prompt:
        "Based on our current analytics and trending topics, suggest new content ideas that would resonate with our community and drive engagement.",
      title: "Content Suggestions",
      description: "AI-powered content recommendations based on analytics",
      icon: "content",
      color: "bg-blue-500",
      source: "analytics",
      userContext: {
        currentPage: "analytics",
      },
    });
  };

  const handleLaunchAMA = async () => {
    await navigateToVioMode({
      prompt:
        "Help me plan and launch an AMA (Ask Me Anything) session for our community. Provide a structured approach including timing, promotion, questions preparation, and engagement strategies.",
      title: "Launch AMA Session",
      description: "Plan and execute an engaging AMA session",
      icon: "ama",
      color: "bg-green-500",
      source: "analytics",
      userContext: {
        currentPage: "analytics",
      },
    });
  };

  const handleCreateCampaign = async () => {
    await navigateToVioMode({
      prompt:
        "Create a trending campaign strategy based on our current analytics data and community insights. Include content themes, posting schedule, engagement tactics, and success metrics.",
      title: "Create Trending Campaign",
      description: "Design a viral campaign strategy",
      icon: "campaign",
      color: "bg-purple-500",
      source: "analytics",
      userContext: {
        currentPage: "analytics",
      },
    });
  };

  return (
    <Card>
      <CardHeader className="p-4">
        <CardTitle className="font-satoshi text-xl">
          Content Suggestions
        </CardTitle>
        <CardDescription>AI-powered recommendations</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 p-4">
        <div className="p-4 bg-muted/50 rounded-lg">
          <div className="font-medium mb-3">Suggested Content Types</div>
          <div className="space-y-3">
            {suggestions &&
              Object.keys(suggestions).length > 0 &&
              Object.entries(suggestions).map(([type, metric]) => (
                <div key={type} className="flex justify-between text-sm">
                  <span>• {type}</span>
                  <span
                    className={`font-medium  ${getMetricColorClass(
                      typeof metric === "string" ? metric : String(metric)
                    )}`}
                  >
                    {typeof metric === "string"
                      ? metric
                      : typeof metric === "object" && metric !== null
                      ? `${
                          (metric as any).percentage ||
                          (metric as any).value ||
                          "0"
                        }%`
                      : String(metric)}
                  </span>
                </div>
              ))}
          </div>
        </div>

        <div className="space-y-3">
          {contentActions && contentActions.length > 0 ? (
            contentActions.map((action, index) => (
              <Button
                key={index}
                className="w-full"
                variant="outline"
                title={action.description}
              >
                {action.action}
              </Button>
            ))
          ) : (
            <>
              <Button
                className="w-full"
                variant="outline"
                onClick={handleSuggestContent}
              >
                <Hash className="mr-2 h-4 w-4" />
                Suggest New Content
              </Button>
              <Button
                className="w-full"
                variant="outline"
                onClick={handleLaunchAMA}
              >
                <MessageCircle className="mr-2 h-4 w-4" />
                Launch AMA Session
              </Button>
              <Button
                className="w-full"
                variant="outline"
                onClick={handleCreateCampaign}
              >
                <TrendingUp className="mr-2 h-4 w-4" />
                Create Trending Campaign
              </Button>
            </>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export const PostingOptimizationCard = ({ data }: { data: any }) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Posting Optimization
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="space-y-4">
        <div className="p-4 border rounded-lg">
          <div className="font-medium mb-3">Best Posting Times</div>
          <div className="grid grid-cols-3 gap-4">
            {data?.bestPostingTimes
              ?.slice(0, 3)
              .map((time: string, idx: number) => (
                <div key={idx} className="text-center space-y-1">
                  <div
                    className={`font-bold text-lg ${
                      idx === 0 ? "" : idx === 1 ? "" : ""
                    }`}
                  >
                    {typeof time === "string"
                      ? time
                      : typeof time === "object" && time !== null
                      ? (time as any).time ||
                        (time as any).period ||
                        `${(time as any).start || "9"}-${
                          (time as any).end || "11"
                        } ${(time as any).period || "AM"}`
                      : String(time)}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    {getTimePeriodLabel(time, idx)}
                  </div>
                </div>
              )) || (
              <>
                <div className="text-center space-y-1">
                  <div className="font-bold text-lg ">9-11 AM</div>
                  <div className="text-xs text-muted-foreground">
                    Morning Peak
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <div className="font-bold text-lg ">2-4 PM</div>
                  <div className="text-xs text-muted-foreground">
                    Afternoon Peak
                  </div>
                </div>
                <div className="text-center space-y-1">
                  <div className="font-bold text-lg ">7-9 PM</div>
                  <div className="text-xs text-muted-foreground">
                    Evening Peak
                  </div>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="p-4 border rounded-lg">
          <div className="font-medium mb-3">Weekly Patterns</div>
          <div className="space-y-2">
            {data?.weeklyPatterns &&
              Object.entries(data.weeklyPatterns).map(
                ([period, engagement]: [string, any]) => {
                  return (
                    <div key={period} className="flex justify-between text-sm">
                      <span>{period}</span>
                      <span
                        className={`font-medium ${(() => {
                          if (typeof engagement === "string") {
                            if (engagement.includes("High"))
                              return "text-ggreen";
                            if (engagement.includes("Moderate"))
                              return "text-muted-foreground";
                            if (engagement === "[object Object]")
                              return "text-gblue";
                            return "text-gred";
                          }
                          if (
                            typeof engagement === "object" &&
                            engagement !== null
                          ) {
                            const level =
                              (engagement as any).engagement_level ||
                              (engagement as any).level ||
                              (engagement as any).engagement ||
                              "Moderate";
                            if (String(level).toLowerCase().includes("high"))
                              return "text-ggreen";
                            if (
                              String(level).toLowerCase().includes("moderate")
                            )
                              return "text-blue-600";
                            return "text-gred";
                          }
                          return "text-blue-600";
                        })()}`}
                      >
                        {(() => {
                          if (typeof engagement === "string") {
                            return engagement === "[object Object]"
                              ? "Moderate Engagement"
                              : engagement;
                          }
                          if (
                            typeof engagement === "object" &&
                            engagement !== null
                          ) {
                            const level =
                              (engagement as any).engagement_level ||
                              (engagement as any).level ||
                              (engagement as any).engagement ||
                              (engagement as any).value ||
                              "Moderate";
                            return `${level} Engagement`;
                          }
                          return String(engagement) === "[object Object]"
                            ? "Moderate Engagement"
                            : String(engagement);
                        })()}
                      </span>
                    </div>
                  );
                }
              )}
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const ContentFormatRecommendationsCard = ({
  data,
  content,
  sentiment,
}: {
  data: any;
  content: ContentData;
  sentiment: SentimentData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Content Format Recommendations
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="space-y-4">
        <div className="p-4 border rounded-lg">
          <div className="font-medium mb-3">High-Performance Formats</div>
          <div className="space-y-3">
            {(data?.highPerformanceFormats &&
              Object.entries(data.highPerformanceFormats).map(
                ([format, performance]: [string, any]) => (
                  <div
                    key={format}
                    className="flex items-center justify-between"
                  >
                    <span className="text-sm">
                      {format === "Poll/QA"
                        ? "Interactive polls & Q&As"
                        : format === "Posts"
                        ? "User-generated content"
                        : format === "Text"
                        ? "Educational content"
                        : format === "Video"
                        ? "Short-form videos"
                        : format === "Visual content"
                        ? "Visual content"
                        : format === "Media"
                        ? "Media content"
                        : format}
                    </span>
                    <Badge variant="secondary">
                      {typeof performance === "string"
                        ? performance
                        : typeof performance === "object" &&
                          performance !== null
                        ? `${
                            (performance as any).percentage ||
                            (performance as any).rate ||
                            "0"
                          }% Performance`
                        : String(performance)}
                    </Badge>
                  </div>
                )
              )) || (
              <>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Short-form videos</span>
                  <Badge variant="secondary">40% Performance</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Interactive polls & Q&As</span>
                  <Badge variant="secondary">87% Participation</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">User-generated content</span>
                  <Badge variant="secondary">0% Positive</Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm">Educational content</span>
                  <Badge variant="secondary">83% Save Rate</Badge>
                </div>
              </>
            )}
          </div>
        </div>

        <div className="p-4 border rounded-lg">
          <div className="font-medium mb-3">Engagement Boosters</div>
          <div className="space-y-2 text-sm">
            {data?.engagementBoosters?.map((booster: string, idx: number) => (
              <div key={idx}>
                •{" "}
                {typeof booster === "string"
                  ? booster
                  : typeof booster === "object" && booster !== null
                  ? `${(booster as any).booster || "Unknown"} (${
                      (booster as any).impact || "No impact data"
                    })`
                  : String(booster)}
              </div>
            )) || (
              <>
                <div>• Ask questions in content (+34% replies)</div>
                <div>• Use more emojis (+28% engagement)</div>
                <div>• Create shareable content (+45% virality)</div>
                <div>• Share positive updates (+52% sentiment)</div>
              </>
            )}
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);
