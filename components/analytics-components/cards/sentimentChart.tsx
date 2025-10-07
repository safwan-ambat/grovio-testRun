import { Progress } from "@/components/ui/progress";

interface SentimentData {
  positive: number;
  neutral: number;
  negative: number;
}

interface SentimentChartProps {
  data: SentimentData;
}

export const SentimentChart = ({ data }: SentimentChartProps) => (
  <div className="space-y-4">
    <div className="grid grid-cols-3 gap-4">
      <div className="text-center">
        <div className="text-2xl font-bold text-ggreen">
          {data.positive}%
        </div>
        <div className="text-sm text-muted-foreground">Positive</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold text-gmid">{data.neutral}%</div>
        <div className="text-sm text-muted-foreground">Neutral</div>
      </div>
      <div className="text-center">
        <div className="text-2xl font-bold text-gred">{data.negative}%</div>
        <div className="text-sm text-muted-foreground">Negative</div>
      </div>
    </div>
    <div className="space-y-2">
      <Progress value={data.positive} className="h-2" />
      <div className="text-xs text-muted-foreground">
        Overall sentiment trend
      </div>
    </div>
  </div>
);