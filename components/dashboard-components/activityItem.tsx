import type React from "react";
import { Button } from "@/components/ui/button";
import { Eye } from "lucide-react";

interface ActivityItemProps {
  activity: {
    id: string;
    icon: React.ComponentType<any>;
    description: string;
    timestamp: string;
    actionType: "view";
  };
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ activity }) => {
  const IconComponent = activity.icon;

  return (
    <div className="flex items-start space-x-3">
      <div className="p-2 rounded-lg bg-muted flex-shrink-0">
        <IconComponent className="h-4 w-4" />
      </div>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium line-clamp-2">
          {activity.description}
        </p>
        <p className="text-xs text-muted-foreground mt-1">
          {activity.timestamp}
        </p>
      </div>
      <Button
        size="sm"
        variant="outline"
        className="h-8 px-3 text-xs flex-shrink-0"
      >
        <Eye className="h-3 w-3 mr-1" />
        View
      </Button>
    </div>
  );
};
