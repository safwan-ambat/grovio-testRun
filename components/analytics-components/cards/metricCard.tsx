import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowUp, ArrowDown, Minus } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  change?: string;
  icon?: React.ComponentType<{ className?: string }>;
  image?: string; // URL or path to image file
  imageAlt?: string; // Alt text for accessibility
  trend?: "up" | "down" | "neutral";
}

export const MetricCard = ({
  title,
  value,
  change,
  icon: Icon,
  image,
  imageAlt,
  trend,
}: MetricCardProps) => (
  <Card className="h-full flex flex-col transition-all duration-200 hover:shadow-md border ">
    {/* Header with title and icon/image */}
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2 px-4 pt-4">
      <CardTitle className="text-sm font-medium text-muted-foreground leading-tight">
        {title}
      </CardTitle>
      <div className="flex-shrink-0 p-1 rounded-lg bg-muted/30">
        {image ? (
          <img
            src={image}
            alt={imageAlt || title}
            className="h-4 w-4 object-cover rounded"
          />
        ) : Icon ? (
          <Icon className="h-4 w-4 text-muted-foreground" />
        ) : null}
      </div>
    </CardHeader>

    {/* Content with value and change */}
    <CardContent className="flex-1 flex flex-col justify-between px-4 pb-4 pt-0">
      {/* Main value */}
      <div className="mb-[32px]">
        <div className="text-2xl font-bold text-foreground leading-none mb-1">
          {typeof value === "object" && value !== null
            ? JSON.stringify(value)
            : value}
        </div>
      </div>

      {/* Change indicator - always show */}
      <div className="flex items-center gap-1 mt-auto">
        <div
          className={`flex items-center justify-center w-5 h-5 rounded-full ${
            trend === "up"
              ? "bg-green-100 dark:bg-green-900/20"
              : trend === "down"
              ? "bg-red-100 dark:bg-red-900/20"
              : "bg-gray-100 dark:bg-gray-900/20"
          }`}
        >
          {trend === "up" ? (
            <ArrowUp className="h-3 w-3 text-green-600 dark:text-green-400" />
          ) : trend === "down" ? (
            <ArrowDown className="h-3 w-3 text-red-600 dark:text-red-400" />
          ) : (
            <Minus className="h-3 w-3 text-gray-600 dark:text-gray-400" />
          )}
        </div>
        <span
          className={`text-xs font-medium ${
            trend === "up"
              ? "text-green-600 dark:text-green-400"
              : trend === "down"
              ? "text-red-600 dark:text-red-400"
              : "text-gray-600 dark:text-gray-400"
          }`}
        >
          {change
            ? typeof change === "object" && change !== null
              ? JSON.stringify(change)
              : change
            : "0%"}
        </span>
      </div>
    </CardContent>
  </Card>
);
