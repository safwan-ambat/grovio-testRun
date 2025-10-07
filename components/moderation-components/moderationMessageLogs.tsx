import React from "react";
import { Shield } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";

export interface ModeratedMessage {
  id: string;
  user: string;
  message: string;
  rules: string[];
  action: string;
  moderator: string;
  date: string;
  action_taken_by: string;
}

export interface ModeratedMessagesLogProps {
  moderatedMessages: ModeratedMessage[];
  isLoading?: boolean;
}

function capitalizeFirstLetter(str: string) {
  if (!str) return "";
  return str.charAt(0).toUpperCase() + str.slice(1);
}

const ModeratedMessagesLog: React.FC<ModeratedMessagesLogProps> = ({
  moderatedMessages,
  isLoading = false,
}) => {
  const getActionVariant = (action: string) => {
    switch (action.toLowerCase()) {
      case "deleted":
      case "banned":
        return "destructive";
      case "marked-safe":
        return "default";
      case "suspended":
        return "secondary";
      default:
        return "outline";
    }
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

    const timePattern = /(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[AaPp][Mm])?)/;
    const timeMatch = dateStr.match(timePattern);

    if (timeMatch) {
      const time = timeMatch[1];
      const date = dateStr.replace(timeMatch[0], "").trim();
      return { date: date || dateStr, time };
    }

    return { date: dateStr, time: "" };
  };

  // Sort messages by date (latest first)
  const sortedMessages = React.useMemo(() => {
    return [...moderatedMessages].sort((a, b) => {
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
  }, [moderatedMessages]);

  return (
    <div className="w-full max-w-7xl mx-auto">
      <Card className="mb-4">
        <CardHeader>
          <div className="flex items-center gap-2">
            <Shield className="h-5 w-5 text-ggreen" />
            <CardTitle>Moderated Messages Log</CardTitle>
          </div>
          <CardDescription>
            Previously moderated messages and actions taken (latest first)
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
                  <th className="w-[32%] min-w-[250px] text-left px-4 py-2 font-medium text-sm">
                    Message Preview
                  </th>
                  <th className="w-[22%] min-w-[180px] text-left px-4 py-2 font-medium text-sm">
                    Rules
                  </th>
                  <th className="w-[15%] min-w-[130px] text-left px-4 py-2 font-medium text-sm">
                    Action Taken
                  </th>
                  <th className="w-[12%] min-w-[100px] text-left px-4 py-2 font-medium text-sm">
                    Moderator
                  </th>
                  <th className="w-[13%] min-w-[120px] text-left px-4 py-2 font-medium text-sm">
                    Date &amp; Time
                  </th>
                </tr>
              </thead>

              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-8">
                      <div className="flex items-center justify-center gap-2">
                        <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
                        <span>Loading moderated messages...</span>
                      </div>
                    </td>
                  </tr>
                ) : sortedMessages.length === 0 ? (
                  <tr>
                    <td
                      colSpan={6}
                      className="text-center py-8 text-muted-foreground"
                    >
                      No moderated messages found for this server.
                    </td>
                  </tr>
                ) : (
                  sortedMessages.map((message) => {
                    const { date, time } = splitDateTime(message.date);
                    return (
                      <tr
                        key={message.id}
                        className="hover:bg-muted/50 border-b last:border-0"
                      >
                        <td className="text-[14px] align-top px-4 py-2">
                          <div
                            className="truncate max-w-[120px]"
                            title={message.user}
                          >
                            {message.user}
                          </div>
                        </td>
                        <td className="align-top px-4 py-2">
                          <div className="max-w-[300px]">
                            <p className="text-sm text-muted-foreground line-clamp-3 break-words">
                              {message.message}
                            </p>
                          </div>
                        </td>
                        <td className="align-top px-4 py-2">
                          <div className="flex flex-wrap gap-1 max-w-[240px]">
                            {message.rules.map((rule, index) => (
                              <div key={index} className="text-xs">
                                {rule}
                              </div>
                            ))}
                          </div>
                        </td>
                        <td className="align-top px-4 py-2">
                          <Badge
                            variant={getActionVariant(message.action)}
                            className={`text-xs py-1 whitespace-nowrap  ${
                              ["deleted", "Deleted", "banned"].includes(
                                message.action
                              )
                                ? "text-gred border-[#3D3F40] bg-transparent hover:bg-background hover:border-[#3D3F40]"
                                : "bg-transparent text-white/80 hover:bg-background border-[#3D3F40]"
                            }`}
                          >
                            {capitalizeFirstLetter(message.action)}
                          </Badge>
                        </td>
                        <td className="align-top px-4 py-2">
                          <div
                            className="truncate max-w-[120px] text-xs"
                            title={message.moderator || message.action_taken_by}
                          >
                            {message.moderator || message.action_taken_by}
                          </div>
                        </td>
                        <td className="text-xs text-muted-foreground align-top px-4 py-2">
                          <div className="flex flex-col gap-0.5">
                            <div className="whitespace-nowrap text-xs">
                              {date}
                            </div>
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
    </div>
  );
};

export default ModeratedMessagesLog;