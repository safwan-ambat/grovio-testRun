"use client";

import { useState } from "react";
import {
  AlertTriangle,
  Clock,
  Target,
  Filter,
  RefreshCw,
  Lightbulb,
  Eye,
} from "lucide-react";

import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TooltipProvider } from "@/components/ui/tooltip";

import InsightCard from "@/components/insights-components/insightCard";
import InsightDetailModal from "@/components/insights-components/insightDetailModal";
import { insightsData } from "./insightsData";
import GrowthMappingService, {
  type InsightWithGrowthPrompt,
} from "./growthMapping";
import { useVioNavigation } from "@/lib/vioNavigation";

export default function InsightsPage() {
  const [insights, setInsights] = useState<InsightWithGrowthPrompt[]>(
    GrowthMappingService.getInsightsWithGrowthPrompts()
  );
  const [selectedInsight, setSelectedInsight] =
    useState<InsightWithGrowthPrompt | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [typeFilter, setTypeFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(false);

  // Use VIO navigation hook for growth prompts
  const { navigateWithPrompt } = useVioNavigation();

  const handleViewDetails = (insight: InsightWithGrowthPrompt) => {
    setSelectedInsight(insight);
    setIsDetailModalOpen(true);
  };

  const handleImplement = async (insight: InsightWithGrowthPrompt) => {
    if (insight.growthPrompt) {
      try {
        await navigateWithPrompt(
          insight.growthPrompt.prompt,
          `Growth Strategy: ${insight.growthPrompt.title}`
        );
      } catch (error) {
        console.error("Failed to navigate to growth prompt:", error);
      }
    } else {
      console.log("Implementing:", insight.title);
    }
  };

  const handleSchedule = (insight: InsightWithGrowthPrompt) => {
    console.log("Scheduling:", insight.title);
  };

  const handleDismiss = (insight: InsightWithGrowthPrompt) => {
    setInsights(insights.filter((i) => i.id !== insight.id));
  };

  const handleWatchlist = (insight: InsightWithGrowthPrompt) => {
    console.log("Added to watchlist:", insight.title);
  };

  const handleRunGrowthPrompt = async (prompt: string, title: string) => {
    try {
      await navigateWithPrompt(prompt, `Growth Strategy: ${title}`);
    } catch (error) {
      console.error("Failed to run growth prompt:", error);
    }
  };

  const handleRefresh = () => {
    setIsLoading(true);
    // Refresh insights with latest growth prompt mappings
    setInsights(GrowthMappingService.getInsightsWithGrowthPrompts());
    setTimeout(() => setIsLoading(false), 2000);
  };

  const filteredInsights = insights.filter((insight) => {
    const priorityMatch =
      priorityFilter === "all" || insight.priority === priorityFilter;
    const typeMatch = typeFilter === "all" || insight.type === typeFilter;
    return priorityMatch && typeMatch;
  });

  const urgentCount = insights.filter((i) => i.priority === "urgent").length;
  const strategicCount = insights.filter(
    (i) => i.priority === "strategic"
  ).length;
  // Since routine is shown in UI but not in data, default to 0
  const routineCount = 0;

  // Get growth mapping statistics
  const growthStats = GrowthMappingService.getGrowthStatistics();
  const mappedInsightsCount = insights.filter((i) => i.growthPrompt).length;

  return (
    <TooltipProvider>
      <div className="p-4 sm:p-6 lg:p-8">
        <div className="space-y-5">
          {/* Header */}
          <div className="pb-[40px] flex flex-col lg:flex-row lg:items-center justify-between ">
            <div className="">
              <div className="flex items-center gap-3">
                <div>
                  <p className="text-muted-foreground">
                    AI-powered insights and actionable recommendations
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-4 ">
              <Button
                variant="outline"
                size="sm"
                onClick={handleRefresh}
                disabled={isLoading}
                className="bg-transparent"
              >
                <RefreshCw
                  className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
                />
                Refresh Insights
              </Button>
            </div>
          </div>

          {/* Stats Overview , card indicators section*/}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-[16px]">
            <Card className="relative overflow-hidden">
              <CardContent className="p-4 sm:p-6 ">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold mb-1">
                      {urgentCount}
                    </div>
                    <div className="text-xs sm:text-sm font-medium">
                      Urgent Actions
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 hidden sm:block">
                      Requires immediate attention
                    </div>
                  </div>
                  <div className="p-2 sm:p-2 bg-red-100 dark:bg-red-900/30 rounded-xl">
                    <img
                      src="/images/insightIcon/alertRed.svg"
                      alt="Urgent alert icon"
                      className="h-6 w-6 sm:h-10 sm:w-12 text-red-600 opacity-70"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold mb-1">
                      {strategicCount}
                    </div>
                    <div className="text-xs sm:text-sm font-medium">
                      Strategic
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 hidden sm:block">
                      Long-term opportunities
                    </div>
                  </div>
                  <div className="p-2 sm:p-2 bg-blue-100 dark:bg-blue-900/30 rounded-xl">
                    <img
                      src="/images/insightIcon/strategicBlue.svg"
                      alt="Strategic insight icon"
                      className="h-6 w-6 sm:h-10 sm:w-10 text-red-600 opacity-70"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold mb-1">
                      {routineCount}
                    </div>
                    <div className="text-xs sm:text-sm font-medium">
                      Routine
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 hidden sm:block max-w-5">
                      Regular maintenance
                    </div>
                  </div>
                  <div className="p-2 sm:p-2 bg-gray-100 dark:bg-gray-900/30 rounded-xl">
                    <img
                      src="/images/insightIcon/routine.svg"
                      alt="Routine task icon"
                      className="h-6 w-6 sm:h-10 sm:w-10 text-red-600 opacity-70"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="relative overflow-hidden">
              <CardContent className="p-4 sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="text-2xl sm:text-3xl font-bold mb-1">
                      {mappedInsightsCount}
                    </div>
                    <div className="text-xs sm:text-sm font-medium">
                      Growth Ready
                    </div>
                    <div className="text-xs text-muted-foreground mt-1 hidden sm:block">
                      Insights with growth prompts
                    </div>
                  </div>
                  <div className="p-2 sm:p-2 bg-green-100 dark:bg-green-900/30 rounded-xl">
                    <img
                      src="/images/insightIcon/insightGreen.svg"
                      alt="Growth ready insights icon"
                      className="h-6 w-6 sm:h-10 sm:w-10 text-red-600 opacity-70"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters */}
          <Card className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-muted rounded-lg">
                  <Filter className="h-4 w-4" />
                </div>
                <span className="text-base font-semibold">
                  Filter Insights:
                </span>
              </div>

              <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 flex-1">
                <div className="space-y-1 w-full sm:w-auto">
                  <label className="text-xs font-medium text-muted-foreground">
                    Priority Level
                  </label>
                  <Select
                    value={priorityFilter}
                    onValueChange={setPriorityFilter}
                  >
                    <SelectTrigger className="w-full sm:w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#191A1A] text-white">
                      <SelectItem value="all">All Priorities</SelectItem>
                      <SelectItem value="urgent">Urgent</SelectItem>
                      <SelectItem value="strategic">Strategic</SelectItem>
                      <SelectItem value="routine">Routine</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1 w-full sm:w-auto">
                  <label className="text-xs font-medium text-muted-foreground">
                    Insight Type
                  </label>
                  <Select value={typeFilter} onValueChange={setTypeFilter}>
                    <SelectTrigger className="w-full sm:w-48">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="bg-[#191A1A] text-white">
                      <SelectItem value="all">All Categories</SelectItem>
                      <SelectItem value="engagement">Engagement</SelectItem>
                      <SelectItem value="sentiment">Sentiment</SelectItem>
                      <SelectItem value="content">Content</SelectItem>
                      <SelectItem value="retention">Retention</SelectItem>
                      <SelectItem value="predictive">Predictive</SelectItem>
                      <SelectItem value="competitive">Competitive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className=" flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                <Badge variant="outline" className="px-3 py-1 text-sm">
                  <Eye className="h-3 w-3 mr-1" />
                  {filteredInsights.length} insights
                </Badge>
                {(priorityFilter !== "all" || typeFilter !== "all") && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setPriorityFilter("all");
                      setTypeFilter("all");
                    }}
                    className="text-xs"
                  >
                    Clear Filters
                  </Button>
                )}
              </div>
            </div>
          </Card>

          {/* Insights Grid */}
          <div className=" grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4 sm:gap-[16px] pb-[40px]">
            {filteredInsights.map((insight, index) => (
              <InsightCard
                key={insight.id}
                insight={insight}
                onViewDetails={handleViewDetails}
                onImplement={handleImplement}
                onSchedule={handleSchedule}
                onDismiss={handleDismiss}
                onWatchlist={handleWatchlist}
                index={index}
              />
            ))}
          </div>

          {/* Empty State */}
          {filteredInsights.length === 0 && (
            <Card className="p-8 sm:p-12 text-center">
              <div className="space-y-4">
                <div className="p-4 bg-muted/50 rounded-full w-fit mx-auto">
                  <Lightbulb className="h-12 w-12 text-muted-foreground" />
                </div>
                <div className="space-y-2">
                  <h3 className="text-xl font-semibold">No insights found</h3>
                  <p className="text-muted-foreground max-w-md mx-auto">
                    Try adjusting your filters or refresh to discover new
                    insights and recommendations.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row justify-center gap-3">
                  <Button
                    variant="outline"
                    onClick={() => {
                      setPriorityFilter("all");
                      setTypeFilter("all");
                    }}
                  >
                    Clear Filters
                  </Button>
                  <Button onClick={handleRefresh}>
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh Insights
                  </Button>
                </div>
              </div>
            </Card>
          )}

          {/* Insight Detail Modal */}
          <InsightDetailModal
            insight={selectedInsight}
            isOpen={isDetailModalOpen}
            onClose={() => setIsDetailModalOpen(false)}
            onImplement={handleImplement}
            onSchedule={handleSchedule}
          />
        </div>
      </div>
    </TooltipProvider>
  );
}
