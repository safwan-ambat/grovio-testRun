// Action Types and Interfaces for Dashboard Actions

export enum ActionType {
  ALERT_RESOLVE = "alert_resolve",
  SUGGESTED_ACTION = "suggested_action",
  QUICK_ACTION = "quick_action",
}

export enum ActionCommand {
  RESOLVE = "/resolve",
  EXECUTE = "/execute",
  LAUNCH = "/launch",
  ACTIVATE = "/activate",
  ANALYZE = "/analyze",
}

export interface BaseAction {
  id: string;
  type: ActionType;
  title: string;
  description: string;
  timestamp?: string;
}

export interface AlertAction extends BaseAction {
  type: ActionType.ALERT_RESOLVE;
  severity: "critical" | "high" | "medium" | "low";
  metric: string;
  details: string;
  sparklineData?: number[];
  command: ActionCommand.RESOLVE;
}

export interface SuggestedAction extends BaseAction {
  type: ActionType.SUGGESTED_ACTION;
  priority: "urgent" | "high" | "medium" | "low";
  expectedImpact: string;
  category: string;
  command: ActionCommand.EXECUTE;
}

export interface QuickAction extends BaseAction {
  type: ActionType.QUICK_ACTION;
  icon: string;
  color: string;
  command: ActionCommand.LAUNCH;
}

export type DashboardAction = AlertAction | SuggestedAction | QuickAction;

export interface ActionContext {
  action: DashboardAction;
  source: "dashboard" | "analytics" | "insights";
  userContext?: {
    selectedServer?: string;
    currentPage?: string;
  };
}

export interface ActionResult {
  success: boolean;
  message?: string;
  error?: string;
  navigationUrl?: string;
}
