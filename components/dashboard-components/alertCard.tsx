
import type React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Sparkline } from "@/components/dashboard-components/sparkline";

interface AlertCardProps {
  alert: {
    id: string;
    title: string;
    metric: string;
    severity: string;
    description: string;
    sparklineData: number[];
    action: string;
  };
  onClick: () => void;
}

const getSeverityColor = (severity: string) => {
  switch (severity.toLowerCase()) {
    case "critical":
      return "border-l-red-500 bg-red-50 dark:bg-red-950/20";
    case "high":
    case "warning":
      return "border-l-orange-500 bg-orange-50 dark:bg-orange-950/20";
    case "medium":
    case "healthy":
      return "border-l-green-500 bg-green-50 dark:bg-green-950/20";
    default:
      return "border-l-gray-500";
  }
};

export const AlertCard: React.FC<AlertCardProps> = ({ alert, onClick }) => {
  return (
    <Card
      className={`border-l-4 ${getSeverityColor(
        alert.severity
      )} cursor-pointer hover:shadow-md transition-shadow`}
      onClick={onClick}
    >
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-start justify-between">
            <h3 className="font-semibold text-base line-clamp-1">
              {alert.title}
            </h3>
            <span className="text-lg font-bold whitespace-nowrap ml-2">
              {alert.metric}
            </span>
          </div>
          <p className="text-sm text-muted-foreground line-clamp-2">
            {alert.description}
          </p>
          <div className="flex items-center justify-between">
            <Sparkline
              data={alert.sparklineData}
              trend={alert.metric.includes("↓") ? "down" : "up"}
              width={48}
              height={20}
            />
            <Button size="sm">{alert.action}</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};