import React from "react";
import {
  Users,
  MessageSquare,
  Heart,
  Share2,
  Clock,
  Target,
  BarChart3,
  Zap,
  MessageCircle,
} from "lucide-react";

// Import all the card components
import { MetricCard } from "@/components/analytics-components/cards/metricCard";
import { VoiceEngagementCard } from "@/components/analytics-components/cards/voiceEngagementCard";
import { EnhancedEngagementCard } from "@/components/analytics-components/cards/enhancedEngagementCard";
import {
  RetentionGrowthCard,
  ActivationQualityCard,
  ModerationResponseCard,
} from "@/components/analytics-components/cards/commmunityHealthCard";
import {
  ContentTypePerformanceCard,
  EngagementPatternsCard,
  ChannelEngagementCard,
} from "@/components/analytics-components/cards/contentPerformanceCard";
import {
  OverallSentimentCard,
  ChannelSentimentCard,
  SentimentTrendCard,
  KeywordSentimentTable,
} from "@/components/analytics-components/cards/sentimentAnalysisCard";
import {
  TrendingTopicsCard,
  ContentSuggestionsCard,
  PostingOptimizationCard,
  ContentFormatRecommendationsCard,
} from "@/components/analytics-components/cards/trendAnalysisCard";

interface PlatformAnalyticsProps {
  platform: string;
  data: any;
  dateRange?: string; // "1d" | "7d" | "30d" | "90d"
}

export const PlatformAnalytics = React.memo(({
  platform,
  data,
  dateRange,
}: PlatformAnalyticsProps) => {
  const engagement =
    data.engagementData[platform as keyof typeof data.engagementData];
  const health =
    data.communityHealthData[platform as keyof typeof data.communityHealthData];
  const content =
    data.contentPerformanceData[
      platform as keyof typeof data.contentPerformanceData
    ];
  const sentiment =
    data.sentimentData[platform as keyof typeof data.sentimentData];

  const trending =
    data.trendingTopics[platform as keyof typeof data.trendingTopics];
  const llmSuggestions =
    data.llmSuggestions &&
    data.llmSuggestions[platform as keyof typeof data.llmSuggestions];

  return (
    <div className=" space-y-[40px]">
      {/* Engagement & Activity Metrics */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold pb-2">
          Engagement & Activity Metrics
        </h2>

        {/* Combined Metrics Grid - Unified height */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 2xl:grid-cols-6 gap-4 h-full">
          {(() => {
            const title = "Active Users";
            // Always show current_timeframe_users regardless of date range
            const value = (engagement.dau || 0).toLocaleString();
            const change = engagement.dauChange;
            const trend = engagement.dauTrend;
            return (
              <MetricCard
                title={title}
                value={value}
                change={change}
                trend={trend}
                image="/images/general/activeUser.svg"
              />
            );
          })()}
          <MetricCard
            title="Unique Senders"
            value={(engagement.uniqueSenders || 0).toLocaleString()}
            change={engagement.uniqueSendersChange}
            trend={engagement.uniqueSendersTrend}
            image="/images/general/msg1.svg"
          />
          <MetricCard
            title="Total Messages"
            value={(engagement.totalMessages || 0).toLocaleString()}
            change={engagement.totalMessagesChange}
            trend={engagement.totalMessagesTrend}
            image="/images/general/msg2.svg"
          />
          <MetricCard
            title="Message Velocity"
            value={`${engagement.messageVelocity || 0}/hour`}
            change={engagement.messageVelocityChange}
            trend={engagement.messageVelocityTrend}
            image="/images/general/lightning.svg"
          />
          <MetricCard
            title="Avg Messages/User"
            value={engagement.avgMessagesPerUser || 0}
            change={engagement.avgMessagesChange}
            trend={engagement.avgMessagesTrend}
            image="/images/general/statistics.svg"
          />
          <MetricCard
            title="Message Quality"
            value={engagement.messageQuality || 0}
            change={engagement.messageQualityChange}
            trend={engagement.messageQualityTrend}
            image="/images/general/confirmation.svg"
          />
          <MetricCard
            title="Reaction Contributors"
            value={engagement.reactionContributors || 0}
            change={engagement.reactionContributorsChange}
            trend={engagement.reactionContributorsTrend}
            image="/images/general/heart.svg"
          />
          <MetricCard
            title="Thread Participants"
            value={engagement.threadParticipants || 0}
            change={engagement.threadParticipantsChange}
            trend={engagement.threadParticipantsTrend}
            image="/images/general/msg3.svg"
          />
          {platform !== "twitter" && (
            <>
              <MetricCard
                title="Voice Participants"
                value={engagement.voiceParticipants || 0}
                change={engagement.voiceParticipantsChange}
                trend={engagement.voiceParticipantsTrend}
                image="/images/general/voice.svg"
              />
              <MetricCard
                title="Voice Duration"
                value={engagement.voiceDuration || "0s"}
                change={engagement.voiceDurationChange}
                trend={engagement.voiceDurationTrend}
                image="/images/general/hourglass.svg"
              />
            </>
          )}
        </div>

        {/* Voice & Video Engagement - Only for Discord/Telegram */}
        <div className="relative z-0">
          <VoiceEngagementCard
            engagement={engagement}
            responseTime={data.responseTime}
            health={health}
            platform={platform}
          />
        </div>
      </section>

      {/* Community Health Metrics */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold pb-2">
          Community Health Metrics
        </h2>

        {/* Retention & Growth Metrics */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <RetentionGrowthCard health={health} />
          <ActivationQualityCard health={health} />
        </div>

        {/* Moderation & Response Metrics */}
        <ModerationResponseCard health={health} />
      </section>

      {/* Content Performance */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold pb-2">Content Performance</h2>

        {(() => {
          const contentCards = [
            <ContentTypePerformanceCard key="content-type" content={content} />,
            <EngagementPatternsCard key="engagement" content={content} />,
            <ChannelEngagementCard key="channel" content={content} />,
            // Add more cards conditionally here if needed
          ].filter(Boolean);

          const gridClass =
            contentCards.length === 3
              ? "lg:grid-cols-3"
              : contentCards.length === 2
              ? "lg:grid-cols-2"
              : "lg:grid-cols-1";

          return (
            <div className={`grid grid-cols-1 ${gridClass} gap-4`}>
              {contentCards}
            </div>
          );
        })()}
      </section>

      {/* Sentiment Analysis */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold pb-2">Sentiment Analysis</h2>

        {sentiment ? (
          <>
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
              <OverallSentimentCard sentiment={sentiment} />
              <ChannelSentimentCard sentiment={sentiment} />
              <SentimentTrendCard sentiment={sentiment} />
            </div>

            {/* Keyword Sentiment Table - Full Width */}
            <KeywordSentimentTable sentiment={sentiment} />
          </>
        ) : (
          <div className="text-center py-12">
            <div className="text-lg font-semibold text-muted-foreground mb-2">
              Sentiment Analysis Not Available
            </div>
            <div className="text-sm text-muted-foreground">
              Sentiment analysis data is currently being processed or
              unavailable for this time period.
            </div>
          </div>
        )}
      </section>

      {/* Trend Analysis */}
      <section className="space-y-4">
        <h2 className="text-2xl font-semibold pb-2">Trend Analysis</h2>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <TrendingTopicsCard trending={trending} />
          <ContentSuggestionsCard
            content={content}
            sentiment={sentiment}
            suggestions={llmSuggestions}
          />
        </div>
      </section>

      {/* Content Response & Engagement */}
      <section className="space-y-4 ">
        <h2 className="text-2xl font-semibold pb-2">
          Content Response & Engagement
        </h2>

        {/* Response Metrics */}
        <div className=" grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 h-40">
          <MetricCard
            title="Avg Response Time"
            value={health.responseData?.avgResponseTime || "N/A"}
            change={
              health.responseData?.avgResponseTimeGrowth
                ? `${
                    health.responseData.avgResponseTimeGrowth > 0 ? "+" : ""
                  }${health.responseData.avgResponseTimeGrowth.toFixed(1)}%`
                : undefined
            }
            trend={
              health.responseData?.avgResponseTimeGrowth > 0
                ? "up"
                : health.responseData?.avgResponseTimeGrowth < 0
                ? "down"
                : "neutral"
            }
            icon={Clock}
          />
          <MetricCard
            title="Participation Rate"
            value={
              health.responseData?.participationRate ||
              `${health.participationRate || 0}%`
            }
            change={
              health.responseData?.participationRateGrowth
                ? `${
                    health.responseData.participationRateGrowth > 0 ? "+" : ""
                  }${health.responseData.participationRateGrowth.toFixed(1)}%`
                : undefined
            }
            trend={
              health.responseData?.participationRateGrowth > 0
                ? "up"
                : health.responseData?.participationRateGrowth < 0
                ? "down"
                : "neutral"
            }
            icon={Users}
          />
          <MetricCard
            title="Viral Coefficient"
            value={health.responseData?.viralCoefficient?.toString() || "0"}
            change={
              health.responseData?.viralCoefficientGrowth
                ? `${
                    health.responseData.viralCoefficientGrowth > 0 ? "+" : ""
                  }${health.responseData.viralCoefficientGrowth.toFixed(1)}%`
                : undefined
            }
            trend={
              health.responseData?.viralCoefficientGrowth > 0
                ? "up"
                : health.responseData?.viralCoefficientGrowth < 0
                ? "down"
                : "neutral"
            }
            icon={Share2}
          />
          <MetricCard
            title="Engagement Rate"
            value={
              health.responseData?.engagementRate ||
              `${content.engagementRate}%`
            }
            change={
              health.responseData?.engagementRateGrowth
                ? `${
                    health.responseData.engagementRateGrowth > 0 ? "+" : ""
                  }${health.responseData.engagementRateGrowth.toFixed(1)}%`
                : undefined
            }
            trend={
              health.responseData?.engagementRateGrowth > 0
                ? "up"
                : health.responseData?.engagementRateGrowth < 0
                ? "down"
                : "neutral"
            }
            icon={Heart}
          />
          <MetricCard
            title="Reply Rate"
            value={health.responseData?.replyRate || `${content.replyRate}%`}
            change={
              health.responseData?.replyRateGrowth
                ? `${
                    health.responseData.replyRateGrowth > 0 ? "+" : ""
                  }${health.responseData.replyRateGrowth.toFixed(1)}%`
                : undefined
            }
            trend={
              health.responseData?.replyRateGrowth > 0
                ? "up"
                : health.responseData?.replyRateGrowth < 0
                ? "down"
                : "neutral"
            }
            icon={MessageCircle}
          />
          {/* <MetricCard
            title="Message Quality"
            value={
              health.responseData?.messageQuality?.toFixed(1) ||
              engagement.messageQuality
            }
            change={
              health.responseData?.messageQualityGrowth
                ? `${
                    health.responseData.messageQualityGrowth > 0 ? "+" : ""
                  }${health.responseData.messageQualityGrowth.toFixed(1)}%`
                : engagement.messageQualityChange
            }
            trend={
              health.responseData?.messageQualityGrowth > 0
                ? "up"
                : health.responseData?.messageQualityGrowth < 0
                ? "down"
                : engagement.messageQualityTrend
            }
            icon={Target}
          /> */}
        </div>

        {/* Optimization Recommendations */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <PostingOptimizationCard data={health.postingOptimization} />
          <ContentFormatRecommendationsCard
            data={health.contentFormatRecommendations}
            content={content}
            sentiment={sentiment}
          />
        </div>
      </section>
    </div>
  );
});
