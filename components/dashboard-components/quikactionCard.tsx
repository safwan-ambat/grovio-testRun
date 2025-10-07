import React from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Image from "next/image";
import {
  Megaphone,
  Rocket,
  Gift,
  MessageCircle,
  Send,
  Users,
  BarChart3,
  Settings,
  Bell,
  Heart,
} from "lucide-react";

interface QuickActionCardProps {
  action: {
    id: string;
    title: string;
    description: string;
  };
  onClick: () => void;
}

// Internal mapping of action types to icons, colors, and borders
const actionConfig: { 
  [key: string]: { 
    icon: React.ComponentType<any> | string; 
    color: string; 
    border?: string;
    iconColor?: string;
    isImage?: boolean;
  } 
} = {
  // Existing mappings from your dashboard
  announce: { 
    icon: "/images/dashboardIcon/anouncement.svg", // Image path
    color: "bg-background", 
    border: "border border-secodary",
    iconColor: "text-red-500",
    isImage: true
  },
  campaign: { 
    icon: "/images/dashboardIcon/campaign.svg", 
    color: "bg-background", 
    border: "border border-secodary",
    iconColor: "text-green-500",
    isImage: true
  },
  reward: { 
    icon: "/images/dashboardIcon/reward.svg", 
    color: "bg-background", 
    border: "border border-secodary",
    iconColor: "text-purple-500",
    isImage: true
  },
  poll_ama: { 
    icon: "/images/dashboardIcon/poll.svg",
    color: "bg-background", 
    border: "border border-secodary",
    iconColor: "text-orange-500",
    isImage: true
  },
  reactivate: { 
    icon: "/images/dashboardIcon/rotate.svg",
    color: "bg-background", 
    border: "border border-secodary",
    iconColor: "text-pink-500",
    isImage: true
  },
  
  // Additional common action types
  members: { 
    icon: Users, 
    color: "bg-background", 
    border: "border border-indigo-500",
    iconColor: "text-indigo-500"
  },
  analytics: { 
    icon: BarChart3, 
    color: "bg-background", 
    border: "border border-cyan-500",
    iconColor: "text-cyan-500"
  },
  settings: { 
    icon: Settings, 
    color: "bg-background", 
    border: "border border-gray-500",
    iconColor: "text-gray-500"
  },
  notifications: { 
    icon: Bell, 
    color: "bg-background", 
    border: "border border-yellow-500",
    iconColor: "text-yellow-500"
  },
  engagement: { 
    icon: Heart, 
    color: "bg-background", 
    border: "border border-red-500",
    iconColor: "text-red-500"
  },
  
  // Default fallback
  default: { 
    icon: MessageCircle, 
    color: "bg-background", 
    border: "border border-slate-500",
    iconColor: "text-slate-500"
  },
};

// Helper function to get config based on action id or title
const getActionConfig = (action: { id: string; title: string }) => {
  // First try to match by id
  if (actionConfig[action.id]) {
    return actionConfig[action.id];
  }
  
  // Then try to match by title (converted to lowercase and spaces replaced with underscores)
  const titleKey = action.title.toLowerCase().replace(/\s+/g, "_");
  if (actionConfig[titleKey]) {
    return actionConfig[titleKey];
  }
  
  // Check if title contains keywords
  const title = action.title.toLowerCase();
  for (const [key, config] of Object.entries(actionConfig)) {
    if (title.includes(key)) {
      return config;
    }
  }
  
  // Return default if no match found
  return actionConfig.default;
};

export const QuickActionCard: React.FC<QuickActionCardProps> = ({
  action,
  onClick,
}) => {
  const { icon, color, border, iconColor, isImage } = getActionConfig(action);

  return (
    <Card className="cursor-pointer hover:shadow-md transition-shadow">
      <CardContent className="p-4 text-center">
        <div className="space-y-3">
          <div
            className={`w-12 h-12 ${color} ${border || ''} rounded-lg flex items-center justify-center mx-auto`}
          >
            {isImage ? (
              <Image
                src={icon as string}
                alt={action.title}
                width={28}
                height={28}
                className="object-contain"
              />
            ) : (
              React.createElement(icon as React.ComponentType<any>, {
                className: `h-6 w-6 ${iconColor || 'text-white'}`
              })
            )}
          </div>
          <div className="space-y-1">
            <h3 className="font-semibold text-sm line-clamp-1">
              {action.title}
            </h3>
            <p className="text-xs text-muted-foreground line-clamp-2">
              {action.description}
            </p>
          </div>
          <Button size="sm" className="w-full text-xs" onClick={onClick}>
            Launch
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};