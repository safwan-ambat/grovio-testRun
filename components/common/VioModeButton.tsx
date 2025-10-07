import React from "react";
import { Button } from "@/components/ui/button";
import { useVioNavigation, VioNavigationOptions } from "@/lib/vioNavigation";

interface VioModeButtonProps {
  prompt: string;
  title?: string;
  description?: string;
  icon?: string;
  color?: string;
  buttonText?: string;
  buttonVariant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
  buttonSize?: "default" | "sm" | "lg" | "icon";
  className?: string;
  disabled?: boolean;
  source?: "dashboard" | "analytics" | "insights";
  userContext?: {
    selectedServer?: string;
    currentPage?: string;
  };
  onNavigationStart?: () => void;
  onNavigationComplete?: (success: boolean, url?: string) => void;
}

/**
 * Reusable button component for navigating to VIO mode with custom prompts
 * This replaces the original dashboard button logic with a common component
 */
export const VioModeButton: React.FC<VioModeButtonProps> = ({
  prompt,
  title,
  description,
  icon,
  color,
  buttonText = "Ask Grovio",
  buttonVariant = "default",
  buttonSize = "default",
  className = "",
  disabled = false,
  source = "dashboard",
  userContext,
  onNavigationStart,
  onNavigationComplete,
}) => {
  const { navigateToVioMode } = useVioNavigation();

  const handleClick = async () => {
    try {
      onNavigationStart?.();

      const options: VioNavigationOptions = {
        prompt,
        title,
        description,
        icon,
        color,
        source,
        userContext,
      };

      const result = await navigateToVioMode(options);
      onNavigationComplete?.(result.success, result.navigationUrl);
    } catch (error) {
      console.error("Error in VioModeButton:", error);
      onNavigationComplete?.(false);
    }
  };

  return (
    <Button
      variant={buttonVariant}
      size={buttonSize}
      className={className}
      disabled={disabled}
      onClick={handleClick}
    >
      {buttonText}
    </Button>
  );
};

/**
 * Simple VIO mode button with minimal props
 */
export const SimpleVioButton: React.FC<{
  prompt: string;
  children: React.ReactNode;
  className?: string;
}> = ({ prompt, children, className }) => {
  const { navigateWithPrompt } = useVioNavigation();

  return (
    <Button
      className={className}
      onClick={() => navigateWithPrompt(prompt)}
    >
      {children}
    </Button>
  );
};

export default VioModeButton;
