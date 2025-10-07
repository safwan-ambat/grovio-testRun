import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ChangeIndicator } from "@/components/analytics-components/ChangeIndicator";

// Helper function to determine color based on percentage value
const getPercentageColor = (
  percentageString: string | undefined,
  isInverseMetric: boolean = false
) => {
  if (!percentageString) return "text-muted-foreground";

  // Extract numeric value from percentage string (e.g., "+5.2%" -> 5.2, "-3.1%" -> -3.1)
  const numericValue = parseFloat(percentageString.replace(/[%+]/g, ""));

  if (isNaN(numericValue) || numericValue === 0) {
    return "text-muted-foreground"; // Grey for zero or invalid values
  }

  // For inverse metrics (like churn rate, response time, rule violations),
  // red is good when going down (negative values are good)
  if (isInverseMetric) {
    return numericValue > 0 ? "text-red-500" : "text-green-500";
  }

  // For normal metrics, green is good when going up
  return numericValue > 0 ? "text-green-500" : "text-red-500";
};

interface CommunityHealthData {
  newMemberRate: number;
  newMemberRateChange: string;
  newMemberRateTrend: "up" | "down" | "neutral";
  retention7d: number;
  retention30d: number;
  retention90d: number;
  retention7dPercentage?: string;
  retention7dTrend?: "up" | "down" | "neutral";
  retention30dPercentage?: string;
  retention30dTrend?: "up" | "down" | "neutral";
  retention90dPercentage?: string;
  retention90dTrend?: "up" | "down" | "neutral";
  churnRate: number;
  churnRatePercentage: string;
  churnRateTrend?: "up" | "down" | "neutral";
  verificationRate: number;
  verificationPercentage: string;
  verificationTrend?: "up" | "down" | "neutral";
  botDetection: number;
  botDetectionPercentage: string;
  botDetectionTrend?: "up" | "down" | "neutral";
  timeToFirstMessage: string;
  modResponseTime: string;
  modResponseChange?: string;
  modResponseTrend?: "up" | "down" | "neutral";
  questionResponseTime: string;
  questionResponseChange?: string;
  questionResponseTrend?: "up" | "down" | "neutral";
  threadCompletion: number;
  threadCompletionChange?: string;
  threadCompletionTrend?: "up" | "down" | "neutral";
  crossChannelParticipation: number;
  crossChannelChange?: string;
  crossChannelTrend?: "up" | "down" | "neutral";
  ruleViolations: number;
  ruleViolationsChange?: string;
  ruleViolationsTrend?: "up" | "down" | "neutral";
  resolutionRate?: number;
  resolutionRateChange?: string;
  resolutionRateTrend?: "up" | "down" | "neutral";
}

interface CommunityHealthCardsProps {
  health: CommunityHealthData;
}

export const RetentionGrowthCard = ({
  health,
}: {
  health: CommunityHealthData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">Retention & Growth</CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="grid grid-cols-2 gap-6">
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold">{health.newMemberRate}%</div>
          <div className="text-sm text-muted-foreground">New Member Rate</div>
          <ChangeIndicator value={health.newMemberRateChange} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.retention7d}%
          </div>
          <div className="text-sm text-muted-foreground">7-Day Retention</div>
          <ChangeIndicator value={health.retention7dPercentage || "0%"} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.retention30d}%
          </div>
          <div className="text-sm text-muted-foreground">30-Day Retention</div>
          <ChangeIndicator value={health.retention30dPercentage || "0%"} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold">{health.retention90d}%</div>
          <div className="text-sm text-muted-foreground">90-Day Retention</div>
          <ChangeIndicator value={health.retention90dPercentage || "0%"} />
        </div>
      </div>
    </CardContent>
  </Card>
);

export const ActivationQualityCard = ({
  health,
}: {
  health: CommunityHealthData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Activation & Quality
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="grid grid-cols-2 gap-6">
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.churnRate}%
          </div>
          <div className="text-sm text-muted-foreground">Churn Rate</div>
          <ChangeIndicator value={health.churnRatePercentage} inverse />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.verificationRate}%
          </div>
          <div className="text-sm text-muted-foreground">Verification Rate</div>
          <ChangeIndicator value={health.verificationPercentage} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold">{health.botDetection}%</div>
          <div className="text-sm text-muted-foreground">Bot Detection</div>
          <ChangeIndicator value={health.botDetectionPercentage} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.timeToFirstMessage}
          </div>
          <div className="text-sm text-muted-foreground">Time to 1st Msg</div>
        </div>
      </div>
    </CardContent>
  </Card>
);

export const ModerationResponseCard = ({
  health,
}: {
  health: CommunityHealthData;
}) => (
  <Card>
    <CardHeader className="p-4">
      <CardTitle className="font-satoshi text-xl">
        Moderation & Response Efficiency
      </CardTitle>
    </CardHeader>
    <CardContent className="p-4">
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-6">
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.modResponseTime}
          </div>
          <div className="text-sm text-muted-foreground">Mod Response Time</div>
          <ChangeIndicator value={health.modResponseChange || "0%"} inverse />
        </div>
        {/* <div className="text-center space-y-2">
          <div className="text-2xl font-bold ">
            {health.questionResponseTime}
          </div>
          <div className="text-sm text-muted-foreground">Question Response</div>
          <div
            className={`text-xs ${
              health.questionResponseTrend === "up"
                ? "text-red-500"
                : health.questionResponseTrend === "down"
                ? "text-green-500"
                : "text-muted-foreground"
            }`}
          >
            {health.questionResponseChange || "N/A"}
          </div>
        </div> */}
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.threadCompletion}%
          </div>
          <div className="text-sm text-muted-foreground">Thread Completion</div>
          <ChangeIndicator value={health.threadCompletionChange || "0%"} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.crossChannelParticipation}%
          </div>
          <div className="text-sm text-muted-foreground">Cross-Channel</div>
          <ChangeIndicator value={health.crossChannelChange || "0%"} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold text-primary">
            {health.ruleViolations}
          </div>
          <div className="text-sm text-muted-foreground">Rule Violations</div>
          <ChangeIndicator value={health.ruleViolationsChange || "0%"} />
        </div>
        <div className="text-center space-y-2">
          <div className="text-2xl font-bold">{health.resolutionRate}%</div>
          <div className="text-sm text-muted-foreground">Resolution Rate</div>
          <ChangeIndicator value={health.resolutionRateChange || "0%"} />
        </div>
      </div>
    </CardContent>
  </Card>
);
