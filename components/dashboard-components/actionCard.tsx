import type React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { MessageCircle } from "lucide-react";

interface ActionCardProps {
  action: {
    id: string;
    title: string;
    description: string;
    metric: string;
    icon: React.ComponentType<any>;
    priority: string;
  };
  onClick: () => void;
}

const getPriorityColor = (priority: string) => {
  switch (priority.toLowerCase()) {
    case "urgent":
      return "bg-red-100 text-red-800 dark:bg-background dark:text-red-400 font-light ";
    case "high":
      return "bg-orange-100 text-orange-800 dark:bg-background dark:text-orange-400 font-light";
    case "medium":
      return "bg-blue-100 text-blue-800 dark:bg-background dark:text-blue-400 font-light";
    default:
      return "bg-gray-100 text-gray-800 dark:bg-background dark:text-gray-400 font-light";
  }
};

export const ActionCard: React.FC<ActionCardProps> = ({ action, onClick }) => {
  const IconComponent = action.icon || MessageCircle;

  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow">
      <CardContent className="p-4">
        <div className="flex items-start space-x-3">
          <div className="p-2 rounded-lg bg-muted flex-shrink-0">
            {/* Render the icon if it exists, fallback to MessageCircle */}
            {IconComponent && typeof IconComponent === "function" ? (
              <IconComponent className="h-5 w-5" />
            ) : (
              <MessageCircle className="h-5 w-5" />
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-start justify-between mb-2">
              <h3 className="font-semibold text-base line-clamp-1">
                {action.title}
              </h3>
              <Badge
                className={`${getPriorityColor(
                  action.priority
                )} text-xs flex-shrink-0 ml-2 min-w-[80px] justify-center`}
              >
                {action.priority}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground line-clamp-2 mb-2">
              {action.description}
            </p>
            <p className="text-sm font-medium text-green-600 dark:text-green-400 line-clamp-1">
              {action.metric}
            </p>
          </div>
          <Button size="sm" onClick={onClick} className="flex-shrink-0">
            Action
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};
