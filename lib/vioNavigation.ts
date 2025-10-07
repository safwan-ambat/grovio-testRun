import { useRouter } from "next/navigation";
import { ActionType, ActionCommand, QuickAction } from "@/types/actions";
import { createActionContext, generateVioModeUrl } from "@/lib/actionUtils";

/**
 * Interface for custom VIO mode navigation options
 */
export interface VioNavigationOptions {
  prompt: string;
  title?: string;
  description?: string;
  icon?: string;
  color?: string;
  source?: "dashboard" | "analytics" | "insights";
  userContext?: {
    selectedServer?: string;
    currentPage?: string;
  };
}

/**
 * Custom hook for VIO mode navigation with custom prompts
 * This replaces the original dashboard button logic with a reusable function
 */
export function useVioNavigation() {
  const router = useRouter();

  /**
   * Navigate to VIO mode with a custom prompt
   * @param options - Navigation options including the custom prompt
   */
  const navigateToVioMode = async (options: VioNavigationOptions) => {
    try {
      // Create a QuickAction for the custom prompt
      const customAction: QuickAction = {
        id: `custom-prompt-${Date.now()}`,
        type: ActionType.QUICK_ACTION,
        title: options.title || "Custom Prompt",
        description: options.description || options.prompt,
        icon: options.icon || "default",
        color: options.color || "bg-blue-500",
        command: ActionCommand.LAUNCH,
        timestamp: new Date().toISOString(),
      };

      // Create action context
      const actionContext = createActionContext(
        customAction,
        options.source || "dashboard",
        options.userContext
      );

      // Generate VIO mode URL with the action context
      const vioModeUrl = generateVioModeUrl(actionContext);

      // Navigate to VIO mode
      router.push(vioModeUrl);

      return {
        success: true,
        navigationUrl: vioModeUrl,
      };
    } catch (error) {
      console.error("Error navigating to VIO mode:", error);
      
      // Fallback to basic VIO mode with prompt as URL parameter
      const fallbackUrl = `/vio-mode?prompt=${encodeURIComponent(options.prompt)}`;
      router.push(fallbackUrl);
      
      return {
        success: false,
        error: "Failed to create action context, using fallback navigation",
        navigationUrl: fallbackUrl,
      };
    }
  };

  /**
   * Simple navigation to VIO mode with just a prompt string
   * @param prompt - The custom prompt to send to VIO mode
   * @param title - Optional title for the action
   */
  const navigateWithPrompt = async (prompt: string, title?: string) => {
    return navigateToVioMode({
      prompt,
      title,
      description: prompt,
    });
  };

  return {
    navigateToVioMode,
    navigateWithPrompt,
  };
}

/**
 * Standalone function for VIO mode navigation (for use outside of React components)
 * @param prompt - The custom prompt to send to VIO mode
 * @param options - Additional navigation options
 * @returns VIO mode URL
 */
export function createVioModeUrl(prompt: string, options?: Partial<VioNavigationOptions>): string {
  try {
    // Create a QuickAction for the custom prompt
    const customAction: QuickAction = {
      id: `custom-prompt-${Date.now()}`,
      type: ActionType.QUICK_ACTION,
      title: options?.title || "Custom Prompt",
      description: options?.description || prompt,
      icon: options?.icon || "default",
      color: options?.color || "bg-blue-500",
      command: ActionCommand.LAUNCH,
      timestamp: new Date().toISOString(),
    };

    // Create action context
    const actionContext = createActionContext(
      customAction,
      options?.source || "dashboard",
      options?.userContext
    );

    // Generate VIO mode URL with the action context
    return generateVioModeUrl(actionContext);
  } catch (error) {
    console.error("Error creating VIO mode URL:", error);
    
    // Fallback to basic VIO mode with prompt as URL parameter
    return `/vio-mode?prompt=${encodeURIComponent(prompt)}`;
  }
}

/**
 * Utility function to create a button click handler for VIO mode navigation
 * @param prompt - The custom prompt to send to VIO mode
 * @param options - Additional navigation options
 * @returns Click handler function
 */
export function createVioModeHandler(
  prompt: string, 
  options?: Partial<VioNavigationOptions>
) {
  return () => {
    const url = createVioModeUrl(prompt, options);
    if (typeof window !== "undefined") {
      window.location.href = url;
    }
  };
}
