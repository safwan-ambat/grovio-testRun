import React from "react";
import { AlertTriangle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export interface PendingAction {
  id: string;
  user: string;
  user_id: string;
  message: string;
  rules: string[];
  severity: number;
  channelId: string;
  message_id: string;
  created_at: string | number | Date;
}

export interface PendingActionsProps {
  pendingActions: PendingAction[];
  onAction: (actionId: string, action: "resolve" | "mark-safe") => void;
}

const PendingActions: React.FC<PendingActionsProps> = ({
  pendingActions,
  onAction,
}) => {
  const getSeverityVariant = (severity: number) => {
    if (severity >= 90) return "destructive";
    if (severity >= 70) return "secondary";
    return "outline";
  };

  const getSeverityStyle = (severity: number) => {
    if (severity >= 90)
      return "text-gred bg-transparent hover:bg-transparent border border-bg-secondary min-w-[100px]";
    return "font-light min-w-[100px]";
  };

  // Sort pending actions by creation time (newest first)
  const sortedPendingActions = React.useMemo(() => {
    return [...pendingActions].sort((a, b) => {
      // Sort by created_at timestamp (newest first)
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return dateB - dateA;
    });
  }, [pendingActions]);

  return (
    <Card className="mb-4">
      <CardHeader>
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-gred" />
          <CardTitle>Pending Actions</CardTitle>
        </div>
        <CardDescription>
          Messages flagged for moderation review (sorted by newest first)
        </CardDescription>
      </CardHeader>

      <CardContent>
        <div className="overflow-auto max-h-[560px] relative">
          <table className="table-fixed w-full border-collapse">
            <thead className="sticky top-0 z-10 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/90 border-b shadow-sm">
              <tr>
                <th className="w-[15%] min-w-[120px] text-left px-4 py-2 font-medium text-sm">
                  User
                </th>
                <th className="w-[35%] min-w-[200px] text-left px-4 py-2 font-medium text-sm">
                  Message Preview
                </th>
                <th className="w-[30%] min-w-[180px] text-left px-4 py-2 font-medium text-sm">
                  Rules Violated
                </th>
                <th className="w-[20%] min-w-[160px] text-center px-4 py-2 font-medium text-sm">
                  Actions
                </th>
              </tr>
            </thead>

            <tbody>
              {sortedPendingActions.length === 0 ? (
                <tr>
                  <td
                    colSpan={4}
                    className="text-center py-8 text-muted-foreground"
                  >
                    No pending actions found for this server.
                  </td>
                </tr>
              ) : (
                sortedPendingActions.map((action) => (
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
                      <div className="max-w-[400px]">
                        <p className="text-sm text-muted-foreground line-clamp-3 break-words">
                          {action.message}
                        </p>
                      </div>
                    </td>
                    <td className="align-top px-4 py-2">
                      <div className="flex flex-wrap gap-1 max-w-[280px]">
                        {action.rules.map((rule, index) => (
                          <Badge
                            key={index}
                            variant={getSeverityVariant(action.severity)}
                            className={`text-xs text-center justify-center py-1 bg-transparent border-[#3D3F40] ${getSeverityStyle(
                              action.severity
                            )}`}
                          >
                            {rule}
                          </Badge>
                        ))}
                      </div>
                    </td>
                    <td className="align-top px-4 py-2">
                      <div className="flex flex-col sm:flex-row gap-2 justify-center min-w-[160px]">
                        <Button
                          size="sm"
                          onClick={() => onAction(action.id, "resolve")}
                          className="w-full sm:w-auto"
                        >
                          Resolve
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => onAction(action.id, "mark-safe")}
                          className="w-full sm:w-auto"
                        >
                          Mark Safe
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </CardContent>
    </Card>
  );
};

export default PendingActions;