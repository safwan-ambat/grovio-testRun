import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

interface VoiceEngagementData {
  peakVoiceUsers: number;
  eventAttendance: number;
  screenSharing: number;
  voiceDuration: string;
  growthRateChange?: string;
  growthRateTrend?: "up" | "down" | "neutral";
  voiceParticipationPercent?: number;
  participationRate?: number;
}

interface VoiceEngagementCardProps {
  engagement: VoiceEngagementData;
  responseTime?: any;
  health?: { participationRate?: number };
  platform?: string;
}

export const VoiceEngagementCard = ({
  engagement,
  responseTime,
  health,
  platform = "discord",
}: VoiceEngagementCardProps) => {
  if (platform === "twitter") return null;

  return (
    <Card>
      <CardHeader className="p-4">
        <CardTitle className="text-xl font-satoshi">
          Voice & Video Engagement
        </CardTitle>
      </CardHeader>
      <CardContent className="p-4">
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-6">
          <div className="text-center space-y-2">
            <div className="text-2xl font-bold text-primary">
              {engagement.peakVoiceUsers}
            </div>
            <div className="text-sm text-muted-foreground">
              Peak Voice Users
            </div>
          </div>
          <div className="text-center space-y-2">
            <div className="text-2xl font-bold text-primary">
              {engagement.eventAttendance}%
            </div>
            <div className="text-sm text-muted-foreground">
              Event Attendance
            </div>
          </div>
          {/* <div className="text-center space-y-2">
            <div className="text-2xl font-bold text-primary">
              {engagement.screenSharing}
            </div>
            <div className="text-sm text-muted-foreground">Screen Sharing</div>
          </div> */}
          <div className="text-center space-y-2">
            <div className="text-2xl font-bold text-primary">
              {engagement.voiceDuration}
            </div>
            <div className="text-sm text-muted-foreground">Total Duration</div>
          </div>
          <div className="text-center space-y-2">
            <div
              className={`text-2xl font-bold ${
                engagement.growthRateTrend === "up"
                  ? "text-ggreen"
                  : engagement.growthRateTrend === "down"
                  ? "text-gred"
                  : "text-primary"
              }`}
            >
              {engagement.growthRateChange ?? "N/A"}
            </div>
            <div className="text-sm text-muted-foreground">Growth Rate</div>
          </div>
          <div className="text-center space-y-2">
            <div className="text-2xl font-bold text-primary">
              {engagement.voiceParticipationPercent ??
                health?.participationRate ??
                0}
              %
            </div>
            <div className="text-sm text-muted-foreground">Participation</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
