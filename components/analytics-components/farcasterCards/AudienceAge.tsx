import { cn } from "@/lib/utils";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

interface AgeItem {
  range: string;
  percentage: number;
}

interface AudienceAgeProps {
  data?: {
    audienceAge?: AgeItem[];
  };
  dateRange?: string;
}

export const AudienceAge: React.FC<AudienceAgeProps> = ({ data, dateRange }) => {
  // Use data from props if available, otherwise fall back to sample data
  const ageData: AgeItem[] =
    data?.audienceAge || [
      { range: "13-17", percentage: 1.9 },
      { range: "18-24", percentage: 32.0 },
      { range: "25-34", percentage: 53.4 },
      { range: "35-44", percentage: 8.7 },
      { range: "45-54", percentage: 2.4 },
      { range: "55-64", percentage: 1.5 },
      { range: "65+", percentage: 0.0 },
    ];

  const maxPercentage = Math.max(...ageData.map((item) => item.percentage));

  return (
    <Card className="shadow-sm  bg-red-500">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle className="text-lg font-semibold">Audience Age</CardTitle>
          <CardDescription>
            Distribution of your audience by age
          </CardDescription>
        </div>
        <span className="text-xs text-muted-foreground">
          {dateRange ? `Based on ${dateRange}` : "All time"}
        </span>
      </CardHeader>

      <CardContent>
        <div className="space-y-4">
          {ageData.map((item) => (
            <div key={item.range} className="flex items-center justify-between">
              <div className="flex items-center space-x-3 flex-1">
                <span className="text-sm font-medium text-muted-foreground w-12">
                  {item.range}
                </span>
                <div className="flex-1 bg-muted rounded-full h-2 relative overflow-hidden">
                  <div
                    className={cn(
                      "h-full bg-chart-primary rounded-full transition-all duration-500"
                    )}
                    style={{
                      width: `${(item.percentage / maxPercentage) * 100}%`,
                    }}
                  />
                </div>
              </div>
              <span className="text-sm font-medium text-foreground ml-4 w-12 text-right">
                {item.percentage}%
              </span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};
