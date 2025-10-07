import React from "react";
import { Users } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";

export interface UserAction {
  id: string;
  user: string;
  triggeringMessage: string;
  rules: string[];
  actionType: string;
  duration: string;
  moderator: string;
  date: string;
}

export interface UserActionsLogProps {
  userActions: UserAction[];
  isLoading?: boolean;
}

const UserActionsLog: React.FC<UserActionsLogProps> = ({
  userActions,
  isLoading = false,
}) => {
  const getActionVariant = (action: string) => {
    switch (action.toLowerCase()) {
      case "deleted":
      case "banned":
        return "destructive";
      case "marked safe":
        return "default";
      case "suspended":
        return "secondary";
      default:
        return "outline";
    }
  };

  const capitalizeFirstLetter = (str: string) => {
    if (!str) return "";
    return str.charAt(0).toUpperCase() + str.slice(1);
  };

  const splitDateTime = (dateStr: string) => {
    if (!dateStr) return { date: "N/A", time: "" };

    const parsedDate = new Date(dateStr);
    if (!isNaN(parsedDate.getTime())) {
      return {
        date: parsedDate.toLocaleDateString(),
        time: parsedDate.toLocaleTimeString(),
      };
    }

    const timePattern =
      /(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp][Mm])?)/;
    const timeMatch = dateStr.match(timePattern);

    if (timeMatch) {
      const time = timeMatch[1];
      const date = dateStr.replace(timeMatch[0], "").trim();
      return { date: date || dateStr, time };
    }

    return { date: dateStr, time: "" };
  };

  // Sort user actions by date (latest first)
  const sortedUserActions = React.useMemo(() => {
    return [...userActions].sort((a, b) => {
      // Helper function to parse various date formats
      const parseDate = (dateStr: string): Date => {
        if (!dateStr) return new Date(0);
        
        // Try parsing as-is first
        let parsedDate = new Date(dateStr);
        if (!isNaN(parsedDate.getTime())) {
          return parsedDate;
        }
        
        // Try to extract date and time from string like "29/08/2025, 14:07:24"
        const dateTimePattern = /(\d{1,2}\/\d{1,2}\/\d{4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?)/;
        const match = dateStr.match(dateTimePattern);
        
        if (match) {
          const [, datePart, timePart] = match;
          const [day, month, year] = datePart.split('/');
          const dateTimeStr = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}T${timePart}`;
          parsedDate = new Date(dateTimeStr);
          if (!isNaN(parsedDate.getTime())) {
            return parsedDate;
          }
        }
        
        // Fallback: return epoch if all parsing fails
        return new Date(0);
      };
      
      const dateA = parseDate(a.date);
      const dateB = parseDate(b.date);
      
      // Sort latest first (descending order)
      return dateB.getTime() - dateA.getTime();
    });
  }, [userActions]);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Users className="h-5 w-5 text-muted-foreground" />
          <CardTitle>User Actions Log</CardTitle>
        </div>
        <CardDescription>
          User-level disciplinary actions and their details (latest first)
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="overflow-auto max-h-[560px] relative">
          <table className="table-fixed w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 border-b shadow-sm">
              <tr>
                <th className="w-[12%] min-w-[100px] text-left px-4 py-2 font-medium text-sm">
                  User
                </th>
                <th className="w-[30%] min-w-[250px] text-left px-4 py-2 font-medium text-sm">
                  Triggering Message
                </th>
                <th className="w-[20%] min-w-[150px] text-left px-4 py-2 font-medium text-sm">
                  Rules
                </th>
                <th className="w-[13%] min-w-[120px] text-left px-4 py-2 font-medium text-sm">
                  Action Type
                </th>
                <th className="w-[8%] min-w-[80px] text-left px-4 py-2 font-medium text-sm">
                  Duration
                </th>
                <th className="w-[10%] min-w-[100px] text-left px-4 py-2 font-medium text-sm">
                  Moderator
                </th>
                <th className="w-[13%] min-w-[120px] text-left px-4 py-2 font-medium text-sm">
                  Date & Time
                </th>
              </tr>
            </thead>

            <tbody>
              {isLoading ? (
                Array.from({ length: 3 }).map((_, index) => (
                  <tr key={`loading-${index}`} className="border-b last:border-0">
                    {[
                      "w-20",
                      "w-40",
                      "w-24",
                      "w-16",
                      "w-12",
                      "w-20",
                      "w-28",
                    ].map((w, i) => (
                      <td key={i} className="align-top px-4 py-2">
                        <Skeleton className={`h-4 ${w}`} />
                      </td>
                    ))}
                  </tr>
                ))
              ) : sortedUserActions.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No user actions found for this server.
                  </td>
                </tr>
              ) : (
                sortedUserActions.map((action) => {
                  const { date, time } = splitDateTime(action.date);
                  return (
                    <tr
                      key={action.id}
                      className="hover:bg-muted/50 border-b last:border-0"
                    >
                      <td className="align-top px-4 py-2">
                        <div
                          className="truncate max-w-[120px]"
                          title={action.user}
                        >
                          {action.user}
                        </div>
                      </td>
                      <td className="align-top px-4 py-2">
                        <div className="max-w-[300px]">
                          <p className="text-sm text-muted-foreground line-clamp-3 break-words">
                            {action.triggeringMessage}
                          </p>
                        </div>
                      </td>
                      <td className="align-top px-4 py-2">
                        <div className="flex flex-wrap gap-1 max-w-[200px]">
                          {action.rules.map((rule, index) => (
                            <div key={index} className="text-xs">
                              {rule}
                            </div>
                          ))}
                        </div>
                      </td>
                      <td className="align-top px-4 py-2">
                        <Badge
                          variant={getActionVariant(action.actionType)}
                          className={`text-xs whitespace-nowrap ${
                            ["deleted", "banned"].includes(
                              action.actionType.toLowerCase()
                            )
                              ? "text-gred bg-transparent"
                              : ""
                          }`}
                        >
                          {capitalizeFirstLetter(action.actionType)}
                        </Badge>
                      </td>
                      <td className="text-sm align-top px-4 py-2">
                        <div
                          className="truncate max-w-[80px]"
                          title={action.duration}
                        >
                          {action.duration}
                        </div>
                      </td>
                      <td className="align-top px-4 py-2">
                        <div
                          className="truncate max-w-[120px]"
                          title={action.moderator}
                        >
                          {action.moderator}
                        </div>
                      </td>
                      <td className="text-xs text-muted-foreground align-top px-4 py-2">
                        <div className="flex flex-col gap-0.5">
                          <div className="whitespace-nowrap">{date}</div>
                          {time && (
                            <div className="whitespace-nowrap text-muted-foreground/80">
                              {time}
                            </div>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

export default UserActionsLog;