// components/ModeToggle.tsx
"use client";

import { useState, useEffect } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export type Mode = "agent" | "chat";

interface ModeToggleProps {
  mode: Mode;
  onChange: (mode: Mode) => void;
}

export function ModeToggle({ mode, onChange }: ModeToggleProps) {
  return (
    <div className="relative border border-gray-600 flex items-center bg-gray-100 dark:bg-[#151516] rounded-full p-0.5">
      {/* Sliding Background - Fixed positioning */}
      <div
        className={`absolute top-0.5 bottom-0.5 bg-white dark:bg-gray-600 rounded-full shadow-sm transition-all duration-200 ease-in-out ${
          mode === "chat" ? "left-0.5 w-7" : "right-0.5 w-7"
        }`}
      />
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => onChange("chat")}
            className={`relative z-10 flex items-center justify-center w-7 h-6 rounded-full transition-colors duration-200 ${
              mode === "chat"
                ? "text-gray-900 dark:text-gray-100"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <img
              src="/images/vioIcons/chat.svg"
              alt="Chat Mode"
              className="h-4 w-4"
            />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="center"
          sideOffset={8}
          className="bg-[#151516] text-white px-3 py-2 rounded-lg shadow-xl border border-gray-700/90 w-[200px] z-50"
        >
          <div className="font-medium text-white mb-1 text-sm">Chat Mode</div>
          <div className="text-gray-300 text-xs leading-relaxed">
            Quick questions, brainstorming, and casual conversations
          </div>
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-[#151516]"></div>
        </TooltipContent>
      </Tooltip>

      <Tooltip>
        <TooltipTrigger asChild>
          <button
            onClick={() => onChange("agent")}
            className={`relative z-10 flex items-center justify-center w-7 h-6 rounded-full transition-colors duration-200 ${
              mode === "agent"
                ? "text-gray-900 dark:text-gray-100"
                : "text-gray-600 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200"
            }`}
          >
            <img
              src="/images/vioIcons/ai agent.svg "
              alt="Agent Mode"
              className="h-4 w-4"
            />
          </button>
        </TooltipTrigger>
        <TooltipContent
          side="top"
          align="center"
          sideOffset={8}
          className="bg-[#151516] text-white px-3 py-2 rounded-lg shadow-xl border border-gray-700/90 w-[200px] z-50"
        >
          <div className="font-medium text-white mb-1 text-sm">Agent Mode</div>
          <div className="text-gray-300 text-xs leading-relaxed">
            Performs complex tasks, analyzes data, and provides comprehensive
            solutions
          </div>
          <div className="absolute top-full left-1/2 transform -translate-x-1/2 w-0 h-0 border-l-[6px] border-r-[6px] border-t-[6px] border-transparent border-t-[#151516]"></div>
        </TooltipContent>
      </Tooltip>
    </div>
  );
}
