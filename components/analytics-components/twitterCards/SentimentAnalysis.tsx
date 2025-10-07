"use client";
import { Smile, Frown, Meh, TrendingUp } from "lucide-react";

interface SentimentAnalysisProps {
  data: any;
  dateRange: string;
}

const sentimentData = [
  { label: "Positive", value: 68.5, count: 1420, iconColor: "text-ggreen" },
  { label: "Neutral", value: 24.8, count: 515, iconColor: "text-gmid" },
  { label: "Negative", value: 6.7, count: 139, iconColor: "text-gred" },
];

const overallSentiment = {
  score: 85,
  trend: "+3.2%",
  label: "Very Positive",
};

export const SentimentAnalysis: React.FC<SentimentAnalysisProps> = ({
  data,
  dateRange,
}) => {
  // Use API data if available, otherwise fall back to hardcoded data
  const apiSentiment = data?.sentiment;
  const sentimentToUse = apiSentiment?.sentimentData || sentimentData;
  const overallSentimentToUse =
    apiSentiment?.overallSentiment || overallSentiment;

  return (
    <div className="space-y-5 bg-card p-5 border rounded-lg">
      {/* Header */}
      <div className="flex items-center justify-between mb-5 ">
        <div>
          <h4 className="">Sentiment Analysis</h4>
          <p className="text-sm text-muted-foreground mt-0.5">
            {apiSentiment
              ? `${apiSentiment.totalTweetsAnalyzed || 0} tweets analyzed`
              : `Audience reaction to your content (${dateRange})`}
          </p>
        </div>
        <div className="text-right">
          <div className="flex items-center gap-2 mb-1">
            <div className="text-2xl font-semibold text-white">
              {overallSentimentToUse.score}
            </div>
            <div className="flex items-center gap-1 text-ggreen">
              <TrendingUp className="w-3.5 h-3.5" />
              <span className="text-xs font-medium">
                {overallSentimentToUse.trend}
              </span>
            </div>
          </div>
          <div className="text-xs text-muted-foreground">
            {overallSentimentToUse.label}
          </div>
        </div>
      </div>

      {/* Sentiment Items */}
      <div className="space-y-3">
        {sentimentToUse.map((item: any) => (
          <div
            key={item.label}
            className="flex items-center gap-3 p-3 rounded-lg border 
              bg-gblack  hover:bg-zinc-900/40 transition-colors duration-200"
          >
            {/* Icon */}
            <div className="w-8 h-8 rounded-full bg-zinc-800 flex items-center justify-center flex-shrink-0">
              {item.label === "Positive" && (
                <Smile className={`w-4 h-4 ${item.iconColor}`} />
              )}
              {item.label === "Neutral" && (
                <Meh className={`w-4 h-4 ${item.iconColor}`} />
              )}
              {item.label === "Negative" && (
                <Frown className={`w-4 h-4 ${item.iconColor}`} />
              )}
            </div>

            {/* Content */}
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-white">
                  {item.label}
                </span>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">
                    {item.count.toLocaleString()}
                  </span>
                  <span className={`text-sm font-medium ${item.iconColor}`}>
                    {item.value}%
                  </span>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-zinc-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className={`h-1.5 rounded-full transition-all duration-1000 ease-out ${
                    item.label === "Positive"
                      ? "bg-ggreen"
                      : item.label === "Neutral"
                      ? "bg-gmid"
                      : "bg-gred"
                  }`}
                  style={{ width: `${item.value}%` }}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Key Insights */}
      <div className="mt-5 p-3 rounded-lg border border-zinc-800/80 ">
        <div className="flex items-center gap-2 mb-2">
          <Smile className="w-3.5 h-3.5 text-zinc-300" />
          <span className="text-sm font-medium text-white">Key Insights</span>
        </div>
        <ul className="text-sm text-muted-foreground space-y-1 leading-relaxed">
          {apiSentiment?.keyInsights?.length > 0 ? (
            apiSentiment.keyInsights.map((insight: string, index: number) => (
              <li key={index}>• {insight}</li>
            ))
          ) : (
            <>
              <li>• Most positive responses on product updates</li>
              <li>• Higher sentiment during business hours</li>
              <li>• Thread content generates more positive engagement</li>
            </>
          )}
        </ul>
      </div>
    </div>
  );
};
