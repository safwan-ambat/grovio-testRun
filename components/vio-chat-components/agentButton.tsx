import type React from "react";

export interface AgentButton {
  icon: string;
  label: string;
  isNew: boolean;
}

export const agentButtons: AgentButton[] = [
  {
    icon: "/images/vioIcons/question.svg",
    label: "Ask Anything",
    isNew: false,
  },
  {
    icon: "/images/vioIcons/craft2.svg",
    label: "Craft Content",
    isNew: false,
  },
  {
    icon: "/images/vioIcons/community.svg",
    label: "Manage Community",
    isNew: false,
  },
  {
    icon: "/images/vioIcons/growth.svg",
    label: "Plan Growth",
    isNew: false,
  },
  {
    icon: "/images/vioIcons/analyse.svg",
    label: "Analyze Data",
    isNew: false,
  },
];

interface AgentButtonsProps {
  onSuggestionClick: (suggestion: string) => void;
}

export default function AgentButtons({ onSuggestionClick }: AgentButtonsProps) {
  return (
    <div className="flex flex-wrap justify-center gap-2 mx-auto mb-4  max-w-[800px]">
      {agentButtons.map((button, index) => (
        <button
          key={index}
          onClick={() => onSuggestionClick(button.label)}
          className=" relative flex items-center justify-center  gap-[8px] px-4 py-2 rounded-lg border border-gray-200 dark:border-gray-600 hover:border-gray-300 dark:hover:border-gray-400 bg-transparent hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-all duration-200 text-gray-900 dark:text-[#E8E8E6] font-satoshi font-thin text-[13px] min-w-fit"
        >
          {button.isNew && (
            <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded-full">
              New
            </span>
          )}
          <img
            src={button.icon}
            alt={`${button.label} icon`}
            className="w-4 h-4 object-contain"
          />
          <span>{button.label}</span>
        </button>
      ))}
    </div>
  );
}
