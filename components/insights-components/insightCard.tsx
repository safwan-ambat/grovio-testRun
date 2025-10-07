"use client";

import React, { useState, useEffect } from "react";
import {
  AlertTriangle,
  Target,
  Clock,
  Users,
  Heart,
  MessageSquare,
  Shield,
  Brain,
  Globe,
  Activity,
  Play,
  Calendar,
  X,
  BookmarkPlus,
  HelpCircle,
  ArrowUp,
  ArrowDown,
  Zap,
  FileText,
} from "lucide-react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Separator } from "@/components/ui/separator";

import Sparkline from "./sparkline";

const InsightCard = ({
  insight,
  onViewDetails,
  onImplement,
  onSchedule,
  onDismiss,
  onWatchlist,
  index,
}: {
  insight: any;
  onViewDetails: (insight: any) => void;
  onImplement: (insight: any) => void;
  onSchedule: (insight: any) => void;
  onDismiss: (insight: any) => void;
  onWatchlist: (insight: any) => void;
  index: number;
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [isHovered, setIsHovered] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setIsVisible(true), index * 150);
    return () => clearTimeout(timer);
  }, [index]);

  const getPriorityConfig = (priority: string) => {
    switch (priority) {
      case "urgent":
        return {
          badge:
            "bg-red-500/10 text-red-700 dark:text-red-300 border-red-200 dark:border-red-800",
          border: "border-red-500/20",
          glow: "shadow-red-500/20",
          icon: AlertTriangle,
          glowLayer: (
            <div className="absolute -inset-0.5 bg-gradient-to-r from-red-500/20 to-orange-500/20 rounded-lg blur opacity-30 group-hover:opacity-50 transition duration-300" />
          ),
        };
      case "strategic":
        return {
          badge:
            "bg-blue-500/10 text-blue-700 dark:text-blue-300 border-blue-200 dark:border-blue-800",
          border: "border-blue-500/20",
          glow: "shadow-blue-500/20",
          icon: Target,
          glowLayer: (
            <div className="absolute -inset-0.5 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-lg blur opacity-30 group-hover:opacity-50 transition duration-300" />
          ),
        };
      case "routine":
        return {
          badge:
            "bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800",
          border: "border-gray-500",
          glow: "shadow-gray-500/20",
          icon: Clock,
          glowLayer: (
            <div className="absolute -inset-0.5 bg-gradient-to-r from-gray-500/20 to-gray-300/20 rounded-lg blur opacity-30 group-hover:opacity-50 transition duration-300" />
          ),
        };
      default:
        return {
          badge:
            "bg-gray-500/10 text-gray-700 dark:text-gray-300 border-gray-200 dark:border-gray-800",
          border: "border-l-gray-500",
          glow: "shadow-gray-500/20",
          icon: Clock,
          glowLayer: null,
        };
    }
  };

  const getTypeConfig = (type: string) => {
    switch (type) {
      case "engagement":
        return {
          icon: Users,
          color: "text-blue-600",
          bg: "bg-blue-100 dark:bg-blue-900/20",
        };
      case "sentiment":
        return {
          icon: Heart,
          color: "text-pink-600",
          bg: "bg-pink-100 dark:bg-pink-900/20",
        };
      case "content":
        return {
          icon: MessageSquare,
          color: "text-green-600",
          bg: "bg-green-100 dark:bg-green-900/20",
        };
      case "retention":
        return {
          icon: Shield,
          color: "text-purple-600",
          bg: "bg-purple-100 dark:bg-purple-900/20",
        };
      case "predictive":
        return {
          icon: Brain,
          color: "text-orange-600",
          bg: "bg-orange-100 dark:bg-orange-900/20",
        };
      case "competitive":
        return {
          icon: Globe,
          color: "text-indigo-600",
          bg: "bg-indigo-100 dark:bg-indigo-900/20",
        };
      default:
        return {
          icon: Activity,
          color: "text-gray-600",
          bg: "bg-gray-100 dark:bg-gray-900/20",
        };
    }
  };

  const priorityConfig = getPriorityConfig(insight.priority);
  const typeConfig = getTypeConfig(insight.type);
  const TypeIcon = typeConfig.icon;
  const PriorityIcon = priorityConfig.icon;

  return (
    <Card
      className={` group relative h-full flex flex-col transition-all duration-700 hover:shadow-xl ${
        priorityConfig.border
      } ${isHovered ? `shadow-lg ${priorityConfig.glow}` : ""} ${
        isVisible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-8"
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      {priorityConfig.glowLayer}

      <CardHeader className="relative pb-0 flex-1 ">
        <div className="flex items-start justify-between gap-3 mb-3">
          <div className="flex flex-col flex-1 min-w-0 gap-2 ">
            {/* Top Row: Icon + Badges */}
            <div className="pb-4 flex items-center gap-3">
              {/* Icon */}
              <div
                className={` rounded-xl  flex-shrink-0 transition-transform group-hover:scale-110`}
              >
                {/* <div
                className={` rounded-xl ${typeConfig.bg} flex-shrink-0 transition-transform group-hover:scale-110`}
              > */}
                <TypeIcon className={`h-5 w-5 ${typeConfig.color}`} />
              </div>

              {/* Badges */}
              <div className="flex gap-2 items-center self-center ">
                <Badge
                  className={`${priorityConfig.badge} text-[10px] font-medium px-2 py-1 flex items-center gap-1`}
                >
                  <PriorityIcon className="h-3 w-3" />
                  {insight.priority}
                </Badge>
                <Badge variant="outline" className="text-[10px] px-2 py-1">
                  {insight.category}
                </Badge>
              </div>

              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-8 w-8 p-0 opacity-60 hover:opacity-100 transition-all hover:scale-110 flex-shrink-0 hover:bg-black/20"
                    onClick={() => onViewDetails(insight)}
                  >
                    <HelpCircle className="h-4 w-4" />
                  </Button>
                </TooltipTrigger>
                <TooltipContent side="left">
                  <p className="font-medium">View detailed analysis</p>
                </TooltipContent>
              </Tooltip>
            </div>

            {/* Bottom Row: Title + Description */}
            <div className="flex flex-col flex-1 min-w-0">
              <CardTitle className="text-lg font-bold leading-tight mb-2 line-clamp-2 group-hover:text-primary transition-colors pr-4">
                {insight.title}
              </CardTitle>
              <CardDescription className="text-sm line-clamp-2 leading-relaxed">
                {insight.summary}
              </CardDescription>
            </div>
          </div>
        </div>

        <div className="">
          <div className="flex items-center justify-between mt-[16px] mb-[16px]  p-3 bg-muted/30 rounded-lg  gap-4">
            {/* Left: Metric + Confidence */}
            <div className="flex flex-col items-start gap-1 flex-shrink-0 pr-4">
              <div className="flex items-center gap-2">
                <span
                  className={`text-2xl font-bold ${
                    insight.trend === "up" ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {insight.metric}
                </span>
                <div
                  className={`p-1 rounded-full ${
                    insight.trend === "up"
                      ? "bg-green-100 dark:bg-green-900/20"
                      : "bg-red-100 dark:bg-red-900/20"
                  }`}
                >
                  {insight.trend === "up" ? (
                    <ArrowUp className="h-4 w-4 text-green-600" />
                  ) : (
                    <ArrowDown className="h-4 w-4 text-red-600" />
                  )}
                </div>
              </div>
              <div className="text-left">
                <div className="text-xs text-muted-foreground font-medium mb-1">
                  Confidence
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={insight.confidence} className="w-16 h-1" />
                  <span className="text-xs font-bold">
                    {insight.confidence}%
                  </span>
                </div>
              </div>
            </div>

            {/* Separator */}
            <div className="h-12 w-[1px] bg-muted-foreground/50" />

            {/* Right: Sparkline */}
            <div className="flex-1 flex justify-center">
              <Sparkline data={insight.sparklineData} trend={insight.trend} />
            </div>
          </div>

          {/* Bottom Row */}
          <div className="grid grid-cols-2 gap-3 text-sm pb-[32px] ">
            <div className="flex items-center gap-2 min-w-0">
              <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Affected:</span>
              <span className="font-semibold truncate">
                {insight.affectedUsers.toLocaleString()}
              </span>
            </div>
            <div className="flex items-center gap-2 min-w-0">
              <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
              <span className="text-muted-foreground">Impact:</span>
              <span className="font-semibold truncate">{insight.impact}</span>
            </div>
          </div>
        </div>
      </CardHeader>

      <CardContent className="pt-0 mt-auto">
        <div className="flex flex-wrap gap-1 mb-4">
          {insight.tags.slice(0, 3).map((tag: string, index: number) => (
            <Badge
              key={index}
              variant="secondary"
              className="text-xs px-2 py-0.5"
            >
              {tag}
            </Badge>
          ))}
          {insight.growthPrompt && (
            <Badge
              variant="outline"
              className="text-xs px-2 py-0.5 bg-gradient-to-r from-green-500/10 to-blue-500/10 border-green-500/30 text-green-700 dark:text-green-300"
            >
              <Zap className="h-3 w-3 mr-1" />
              Growth Ready
            </Badge>
          )}
        </div>

        <div className="flex items-center justify-between gap-2 ">
          <div className="flex gap-2 flex-1 min-w-0">
            <Button
              size="sm"
              onClick={() => onImplement(insight)}
              className={`text-[12px] font-medium px-2 py-0 transition-all hover:scale-105 flex-1 ${
                insight.growthPrompt
                  ? "bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700 text-white"
                  : "bg-primary hover:bg-primary/90"
              }`}
            >
              {insight.growthPrompt ? (
                <>
                  <Zap className="h-3 w-3 mr-1" />
                  Run Growth Strategy
                </>
              ) : (
                <>
                  <Play className="h-3 w-3 mr-1" />
                  Implement
                </>
              )}
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => onSchedule(insight)}
              className="text-xs font-medium px-2 py-2 bg-transparent hover:bg-muted transition-all hover:scale-105 flex-1"
            >
              <Calendar className="h-3 w-3 " />
              Schedule
            </Button>
          </div>

          <div className="flex gap-1 flex-shrink-0 ml-2">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-blue-100 dark:hover:bg-blue-900/20 transition-all hover:scale-110"
                  onClick={() => onWatchlist(insight)}
                >
                  <BookmarkPlus className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add to Watchlist</TooltipContent>
            </Tooltip>

            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="sm"
                  variant="ghost"
                  className="h-8 w-8 p-0 hover:bg-red-500 transition-all hover:scale-110"
                  onClick={() => onDismiss(insight)}
                >
                  <X className="h-3.5 w-3.5" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Dismiss Insight</TooltipContent>
            </Tooltip>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default InsightCard;
