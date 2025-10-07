import { ActionContext, DashboardAction, ActionType } from "@/types/actions";

/**
 * Serializes action data to a URL-safe string
 */
export function serializeActionData(actionContext: ActionContext): string {
  try {
    const serializedData = {
      action: actionContext.action,
      source: actionContext.source,
      userContext: actionContext.userContext,
      timestamp: new Date().toISOString(),
    };

    const jsonString = JSON.stringify(serializedData);
    const base64String =
      typeof window !== "undefined"
        ? btoa(unescape(encodeURIComponent(jsonString)))
        : Buffer.from(jsonString).toString("base64");

    // Make it URL-safe by replacing problematic characters
    return base64String
      .replace(/\+/g, "-")
      .replace(/\//g, "_")
      .replace(/=/g, "");
  } catch (error) {
    console.error("Error serializing action data:", error);
    throw new Error("Failed to serialize action data");
  }
}

/**
 * Deserializes action data from a URL-safe string
 */
export function deserializeActionData(serializedData: string): ActionContext {
  try {
    // Restore base64 characters
    let base64String = serializedData.replace(/-/g, "+").replace(/_/g, "/");

    // Add padding if needed
    while (base64String.length % 4) {
      base64String += "=";
    }

    const jsonString =
      typeof window !== "undefined"
        ? decodeURIComponent(escape(atob(base64String)))
        : Buffer.from(base64String, "base64").toString("utf8");
    const parsedData = JSON.parse(jsonString);

    // Validate the structure
    if (!parsedData.action || !parsedData.source) {
      throw new Error("Invalid action data structure");
    }

    return parsedData as ActionContext;
  } catch (error) {
    console.error("Error deserializing action data:", error);
    throw new Error("Failed to deserialize action data");
  }
}

/**
 * Creates action context from dashboard data
 */
export function createActionContext(
  action: DashboardAction,
  source: "dashboard" | "analytics" | "insights" = "dashboard",
  userContext?: {
    selectedServer?: string;
    currentPage?: string;
  }
): ActionContext {
  return {
    action,
    source,
    userContext,
  };
}

/**
 * Validates action data structure
 */
export function validateActionData(data: any): data is ActionContext {
  if (!data || typeof data !== "object") return false;

  const { action, source } = data;

  if (!action || !source) return false;
  if (!action.id || !action.type || !action.title) return false;
  if (!["dashboard", "analytics", "insights"].includes(source)) return false;

  return true;
}

/**
 * Generates URL for vio-mode with action data
 */
export function generateVioModeUrl(actionContext: ActionContext): string {
  try {
    const serializedData = serializeActionData(actionContext);
    const baseUrl = "/vio-mode";

    // Use different parameter names based on action type
    const paramName = getUrlParamName(actionContext.action.type);

    return `${baseUrl}?${paramName}=${serializedData}`;
  } catch (error) {
    console.error("Error generating vio-mode URL:", error);
    // Fallback to basic vio-mode URL
    return "/vio-mode";
  }
}

/**
 * Gets URL parameter name based on action type
 */
function getUrlParamName(actionType: ActionType): string {
  switch (actionType) {
    case ActionType.ALERT_RESOLVE:
      return "resolveAlert";
    case ActionType.SUGGESTED_ACTION:
      return "executeAction";
    case ActionType.QUICK_ACTION:
      return "launchAction";
    default:
      return "action";
  }
}

/**
 * Extracts action data from URL search parameters
 */
export function extractActionDataFromUrl(
  searchParams: URLSearchParams
): ActionContext | null {
  const possibleParams = [
    "resolveAlert",
    "executeAction",
    "launchAction",
    "action",
  ];

  for (const param of possibleParams) {
    const serializedData = searchParams.get(param);
    if (serializedData) {
      try {
        return deserializeActionData(serializedData);
      } catch (error) {
        console.error(`Error extracting action data from ${param}:`, error);
      }
    }
  }

  return null;
}

/**
 * Cleans up action-related URL parameters
 */
export function cleanupActionParams(url: URL): URL {
  const cleanUrl = new URL(url);
  const actionParams = [
    "resolveAlert",
    "executeAction",
    "launchAction",
    "action",
  ];

  actionParams.forEach((param) => {
    cleanUrl.searchParams.delete(param);
  });

  return cleanUrl;
}
