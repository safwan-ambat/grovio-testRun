import {
  ActionContext,
  ActionType,
  ActionCommand,
  AlertAction,
  SuggestedAction,
  QuickAction,
  DashboardAction,
} from "@/types/actions";

/**
 * Formats action context into a message for the AI agent
 */
export function formatActionMessage(actionContext: ActionContext): string {
  const { action, source, userContext } = actionContext;

  switch (action.type) {
    case ActionType.ALERT_RESOLVE:
      return formatAlertResolveMessage(
        action as AlertAction,
        source,
        userContext
      );
    case ActionType.SUGGESTED_ACTION:
      return formatSuggestedActionMessage(
        action as SuggestedAction,
        source,
        userContext
      );
    case ActionType.QUICK_ACTION:
      return formatQuickActionMessage(
        action as QuickAction,
        source,
        userContext
      );
  }
}

/**
 * Formats alert resolution message
 */
function formatAlertResolveMessage(
  action: AlertAction,
  source: string,
  userContext?: any
): string {
  const timestamp = new Date().toLocaleString();

  return `${ActionCommand.RESOLVE} Alert: "${action.title}"

🚨 **Alert Details:**
- **Type:** ${action.title}
- **Severity:** ${action.severity.toUpperCase()}
- **Metric Change:** ${action.metric}
- **Description:** ${action.description}
- **Additional Details:** ${action.details}

📊 **Context:**
- **Source:** ${source.charAt(0).toUpperCase() + source.slice(1)} Dashboard
- **Detected:** ${timestamp}
- **Server:** ${userContext?.selectedServer || "Current Server"}

🎯 **Request:**
Please analyze this critical alert and provide:
1. Root cause analysis
2. Immediate action steps
3. Prevention strategies
4. Monitoring recommendations

This alert requires immediate attention and resolution.`;
}

/**
 * Formats suggested action message
 */
function formatSuggestedActionMessage(
  action: SuggestedAction,
  source: string,
  userContext?: any
): string {
  const timestamp = new Date().toLocaleString();

  return `${ActionCommand.EXECUTE} Action: "${action.title}"

💡 **Action Details:**
- **Type:** ${action.title}
- **Priority:** ${action.priority.toUpperCase()}
- **Category:** ${action.category}
- **Description:** ${action.description}
- **Expected Impact:** ${action.expectedImpact}

📊 **Context:**
- **Source:** ${source.charAt(0).toUpperCase() + source.slice(1)} Dashboard
- **Requested:** ${timestamp}
- **Server:** ${userContext?.selectedServer || "Current Server"}

🎯 **Request:**
Please help me execute this suggested action by providing:
1. Detailed implementation plan
2. Step-by-step execution guide
3. Success metrics to track
4. Timeline and milestones
5. Potential risks and mitigation strategies

Let's work together to implement this improvement effectively.`;
}

/**
 * Formats quick action message
 */
function formatQuickActionMessage(
  action: QuickAction,
  source: string,
  userContext?: any
): string {
  const timestamp = new Date().toLocaleString();

  return `${ActionCommand.LAUNCH} Quick Action: "${action.title}"

⚡ **Quick Action Details:**
- **Action:** ${action.title}
- **Description:** ${action.description}
- **Type:** Quick Launch

📊 **Context:**
- **Source:** ${source.charAt(0).toUpperCase() + source.slice(1)} Dashboard
- **Initiated:** ${timestamp}
- **Server:** ${userContext?.selectedServer || "Current Server"}

🎯 **Request:**
Please help me launch this quick action by providing:
1. Pre-launch checklist
2. Execution instructions
3. Success criteria
4. Follow-up recommendations

Ready to get started with this action!`;
}

/**
 * Formats generic action message
 */
function formatGenericActionMessage(
  action: DashboardAction,
  source: string,
  userContext?: any
): string {
  const timestamp = new Date().toLocaleString();

  return `/action Generic Action: "${action.title}"

📋 **Action Details:**
- **Title:** ${action.title}
- **Description:** ${action.description}
- **Type:** ${action.type || "Unknown"}

📊 **Context:**
- **Source:** ${source.charAt(0).toUpperCase() + source.slice(1)} Dashboard
- **Requested:** ${timestamp}
- **Server:** ${userContext?.selectedServer || "Current Server"}

🎯 **Request:**
Please analyze this action and provide guidance on how to proceed effectively.`;
}

/**
 * Gets the appropriate command based on action type
 */
export function getActionCommand(actionType: ActionType): ActionCommand {
  switch (actionType) {
    case ActionType.ALERT_RESOLVE:
      return ActionCommand.RESOLVE;
    case ActionType.SUGGESTED_ACTION:
      return ActionCommand.EXECUTE;
    case ActionType.QUICK_ACTION:
      return ActionCommand.LAUNCH;
    default:
      return ActionCommand.EXECUTE;
  }
}

/**
 * Gets the appropriate agent mode based on action type
 */
export function getRecommendedMode(actionType: ActionType): "agent" | "chat" {
  switch (actionType) {
    case ActionType.ALERT_RESOLVE:
      return "agent"; // Complex analysis required
    case ActionType.SUGGESTED_ACTION:
      return "agent"; // Detailed planning needed
    case ActionType.QUICK_ACTION:
      return "agent"; // All actions should use agent mode for better responses
    default:
      return "agent";
  }
}

/**
 * Generates a summary message for the action
 */
export function generateActionSummary(actionContext: ActionContext): string {
  const { action } = actionContext;

  switch (action.type) {
    case ActionType.ALERT_RESOLVE:
      return `Resolving ${action.title} alert (${
        (action as AlertAction).severity
      } severity)`;
    case ActionType.SUGGESTED_ACTION:
      return `Executing ${action.title} (${
        (action as SuggestedAction).priority
      } priority)`;
    case ActionType.QUICK_ACTION:
      return `Launching ${action.title}`;
  }
}

/**
 * Validates if an action can be processed
 */
export function canProcessAction(actionContext: ActionContext): boolean {
  const { action } = actionContext;

  // Basic validation
  if (!action.id || !action.title || !action.description) {
    return false;
  }

  // Type-specific validation
  switch (action.type) {
    case ActionType.ALERT_RESOLVE:
      const alertAction = action as AlertAction;
      return !!(alertAction.severity && alertAction.metric);
    case ActionType.SUGGESTED_ACTION:
      const suggestedAction = action as SuggestedAction;
      return !!(suggestedAction.priority && suggestedAction.expectedImpact);
    case ActionType.QUICK_ACTION:
      return true; // Quick actions have minimal requirements
    default:
      return true;
  }
}
