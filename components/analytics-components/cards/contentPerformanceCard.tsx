import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { FileText, ImageIcon, Link } from "lucide-react";
import { ChangeIndicator } from "@/components/analytics-components/ChangeIndicator";

interface ContentPerformanceData {
  textPerformance: number;
  textPerformanceGrade: string;
  textGrowth: number;
  mediaPerformance: number;
  mediaPerformanceGrade: string;
  mediaGrowth: number;
  linkPerformance: number;
  linkPerformanceGrade: string;
  linkGrowth: number;
  emojiUsage: number;
  emojiGrowth: number;
  reactionPatterns: number;
  reactionGrowth: number;
  viralContent: number;
  viralContentGrowth: number;
  pinnedContent: number;
  pinnedContentGrowth: number;
  channelEngagement: Array<{ name: string; engagement: number }>;
  replyRate: number;
  replyGrade: string;
  engagementRate: number;
  engagementGrade: string;
  // Optional: top channel name for dynamic header
  topChannelName?: string;
  // Optional: full metrics for top channel
  topChannelMetrics?: {
    text_posts: number;
    media_posts: number;
    link_posts: number;
    total_reactions: number;
    engagement_score: number;
  };
}

interface ContentPerformanceCardsProps {
  content: ContentPerformanceData;
}

export const ContentTypePerformanceCard = ({
  content,
}: {
  content: ContentPerformanceData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-xl font-satoshi">
        Content Type Performance
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-lg bg-gblack">
            <img
              src="/images/general/text.svg"
              alt="Text posts"
              className="h-5 w-5 text-white/50 "
            />
          </div>
          <span className="font-medium">Text Posts</span>
        </div>
        <div className="text-right">
          <div className="font-bold text-lg">{content.textPerformance}</div>
          <ChangeIndicator value={content.textGrowth ?? 0} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-lg bg-gblack">
            <img
              src="/images/general/media.svg"
              alt="Media posts"
              className="h-5 w-5 text-white/50"
            />
          </div>
          <span className="font-medium">Media Posts</span>
        </div>
        <div className="text-right">
          <div className="font-bold text-lg">{content.mediaPerformance}</div>
          <ChangeIndicator value={content.mediaGrowth ?? 0} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-3">
          <div className="p-3 rounded-lg bg-gblack">
            <img
              src="/images/general/link.svg"
              alt="Link posts"
              className="h-5 w-5 text-white/50"
            />
          </div>
          <span className="font-medium">Link Posts</span>
        </div>
        <div className="text-right">
          <div className="font-bold text-lg">{content.linkPerformance}</div>
          <ChangeIndicator value={content.linkGrowth ?? 0} />
        </div>
      </div>
      <div className="mt-4 pt-4 border-t space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Engagement Rate:</span>
          <div className="flex items-center ">
            <Badge
              variant={
                content.engagementRate >= 80
                  ? "default"
                  : content.engagementRate >= 60
                  ? "secondary"
                  : "destructive"
              }
            >
              {content.engagementRate}%
            </Badge>
            <span
              className={`text-xs ${content.engagementGrade ? "pl-2" : ""}`}
            >
              {content.engagementGrade?.replace(/[^\w\s]/g, "").trim()}
            </span>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Reply Rate:</span>
          <div className="flex items-center ">
            <Badge
              variant={
                content.replyRate >= 80
                  ? "default"
                  : content.replyRate >= 60
                  ? "secondary"
                  : "destructive"
              }
            >
              {content.replyRate}%
            </Badge>
            <span className={`text-xs ${content.replyGrade ? "pl-2" : ""}`}>
              {content.replyGrade?.replace(/[^\w\s]/g, "").trim()}
            </span>
          </div>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const EngagementPatternsCard = ({
  content,
}: {
  content: ContentPerformanceData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-xl font-satoshi">
        Engagement Patterns
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4 p-4">
      <div className="flex items-center justify-between">
        <span className="font-medium">Emoji Usage</span>
        <div className="text-right">
          <div className="font-bold text-lg">{content.emojiUsage}</div>
          <ChangeIndicator value={content.emojiGrowth ?? 0} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-medium">Reactions</span>
        <div className="text-right">
          <div className="font-bold text-lg">{content.reactionPatterns}</div>
          <ChangeIndicator value={content.reactionGrowth ?? 0} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-medium">Viral Content</span>
        <div className="text-right">
          <div className="font-bold text-lg">{content.viralContent}</div>
          <ChangeIndicator value={content.viralContentGrowth ?? 0} />
        </div>
      </div>
      <div className="flex items-center justify-between">
        <span className="font-medium">Pinned Content</span>
        <div className="text-right">
          <div className="font-bold text-lg">{content.pinnedContent}</div>
          <ChangeIndicator value={content.pinnedContentGrowth ?? 0} />
        </div>
      </div>
    </CardContent>
  </Card>
);

export const ChannelEngagementCard = ({
  content,
}: {
  content: ContentPerformanceData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="text-xl font-satoshi">
        Top Channel Engagement
      </CardTitle>
      {content.topChannelName && (
        <div className="text-sm text-white/70 font-medium pt-1">
          {content.topChannelName}
        </div>
      )}
    </CardHeader>
    <CardContent className="space-y-4 p-4">
      {content.topChannelMetrics ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="font-medium">Text Posts</span>
            <span className="font-bold text-lg">
              {content.topChannelMetrics.text_posts}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium">Media Posts</span>
            <span className="font-bold text-lg">
              {content.topChannelMetrics.media_posts}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium">Link Posts</span>
            <span className="font-bold text-lg">
              {content.topChannelMetrics.link_posts}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-medium">Total Reactions</span>
            <span className="font-bold text-lg">
              {content.topChannelMetrics.total_reactions}
            </span>
          </div>
        </div>
      ) : (
        content.channelEngagement.map((channel: any, index: number) => (
          <div key={index} className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-medium">{channel.name}</span>
              <span className="font-bold text-lg">{channel.engagement}%</span>
            </div>
            <Progress value={channel.engagement} className="h-2" />
          </div>
        ))
      )}
    </CardContent>
  </Card>
);
