"use client";

import React from "react";
import {
  AlertCircle,
  AlertTriangle,
  BarChart3,
  Brain,
  Calendar,
  CheckCircle,
  Clock,
  Download,
  Eye,
  Info,
  Play,
  RefreshCw,
  Share,
  Zap,
  TrendingUp,
  Target,
  Users,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";

import Sparkline from "./sparkline";

const InsightDetailModal = ({
  insight,
  isOpen,
  onClose,
  onImplement,
  onSchedule,
}: {
  insight: any;
  isOpen: boolean;
  onClose: () => void;
  onImplement: (insight: any) => void;
  onSchedule: (insight: any) => void;
}) => {
  if (!insight) return null;

  const getImpactColor = (impact: string) => {
    switch (impact.toLowerCase()) {
      case "critical":
        return "text-red-600 bg-red-50 dark:bg-red-950/20";
      case "high":
        return "text-orange-600 bg-orange-50 dark:bg-orange-950/20";
      case "medium":
        return "text-blue-600 bg-blue-50 dark:bg-blue-950/20";
      case "low":
        return "text-green-600 bg-green-50 dark:bg-green-950/20";
      default:
        return "text-gray-600 bg-gray-50 dark:bg-gray-950/20";
    }
  };

  // detailed analysis expand
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className=" max-w-6xl max-h-[95vh] overflow-y-auto">
        <DialogHeader className="space-y-4">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-2 flex-1 min-w-0">
              <DialogTitle className="text-2xl font-bold leading-tight">
                {insight.title}
              </DialogTitle>
              <DialogDescription className="text-base leading-relaxed">
                {insight.summary}
              </DialogDescription>
            </div>
            <div className="flex flex-col items-end gap-2 flex-shrink-0">
              <Badge className={`px-3 py-1 ${getImpactColor(insight.impact)}`}>
                {insight.impact} Impact
              </Badge>
              <div className="text-right">
                <div className="text-xs text-muted-foreground">
                  Urgency Score
                </div>
                <div className="text-lg font-bold text-red-600">
                  {insight.urgencyScore}/100
                </div>
              </div>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-[32px]">
          {/* Key Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4 text-center bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-950/20 dark:to-blue-900/20 border-blue-200 dark:border-blue-800">
              <div className="text-3xl font-bold text-blue-600 mb-1">
                {insight.confidence}%
              </div>
              <div className="text-sm text-blue-700 dark:text-blue-300 font-medium">
                Confidence Level
              </div>
              <Progress value={insight.confidence} className="mt-2 h-2" />
            </Card>

            <Card className="p-4 text-center bg-gradient-to-br from-purple-50 to-purple-100 dark:from-purple-950/20 dark:to-purple-900/20 border-purple-200 dark:border-purple-800">
              <div className="text-3xl font-bold text-purple-600 mb-1">
                {insight.impact}
              </div>
              <div className="text-sm text-purple-700 dark:text-purple-300 font-medium">
                Impact Level
              </div>
              <div className="mt-2 flex justify-center">
                {insight.impact === "Critical" && (
                  <AlertCircle className="h-6 w-6 text-red-500" />
                )}
                {insight.impact === "High" && (
                  <AlertTriangle className="h-6 w-6 text-orange-500" />
                )}
                {insight.impact === "Medium" && (
                  <Info className="h-6 w-6 text-blue-500" />
                )}
                {insight.impact === "Low" && (
                  <CheckCircle className="h-6 w-6 text-green-500" />
                )}
              </div>
            </Card>

            <Card className="p-4 text-center bg-gradient-to-br from-green-50 to-green-100 dark:from-green-950/20 dark:to-green-900/20 border-green-200 dark:border-green-800">
              <div className="text-3xl font-bold text-green-600 mb-1">
                {insight.affectedUsers.toLocaleString()}
              </div>
              <div className="text-sm text-green-700 dark:text-green-300 font-medium">
                Affected Users
              </div>
              <div className="mt-2 flex justify-center">
                <Users className="h-6 w-6 text-green-500" />
              </div>
            </Card>

            <Card className="p-4 text-center bg-gradient-to-br from-orange-50 to-orange-100 dark:from-orange-950/20 dark:to-orange-900/20 border-orange-200 dark:border-orange-800">
              <div className="text-3xl font-bold text-orange-600 mb-1">
                {insight.timeframe}
              </div>
              <div className="text-sm text-orange-700 dark:text-orange-300 font-medium">
                Time Frame
              </div>
              <div className="mt-2 flex justify-center">
                <Clock className="h-6 w-6 text-orange-500" />
              </div>
            </Card>
          </div>

          {/* Data Breakdown & Metrics */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <BarChart3 className="h-5 w-5 text-primary" />
              <h3 className="text-xl font-bold">Data Breakdown & Metrics</h3>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Metrics Grid */}
              <div className="space-y-4">
                {Object.entries(insight.dataBreakdown).map(
                  ([key, value]: [string, any]) => (
                    <Card key={key} className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold capitalize text-base">
                          {key.replace(/([A-Z])/g, " $1")}
                        </span>
                        <span
                          className={`text-xl font-bold ${
                            value > 0
                              ? "text-green-600"
                              : value < 0
                              ? "text-red-600"
                              : "text-gray-600"
                          }`}
                        >
                          {typeof value === "number"
                            ? (value > 0 ? "+" : "") + value + "%"
                            : value}
                        </span>
                      </div>
                      <Progress
                        value={Math.abs(value)}
                        className={`h-3 ${
                          value > 0
                            ? "[&>div]:bg-green-500"
                            : "[&>div]:bg-red-500"
                        }`}
                      />
                    </Card>
                  )
                )}
              </div>

              {/* Sparkline Chart */}
              <Card className="p-6">
                <h4 className="font-semibold mb-4 text-lg">Trend Analysis</h4>
                <div className="space-y-4">
                  <Sparkline
                    data={insight.sparklineData}
                    trend={insight.trend}
                    width={300}
                    height={120}
                  />
                  <div className="flex justify-between text-sm text-muted-foreground">
                    <span>7 days ago</span>
                    <span>Today</span>
                  </div>
                  <div className="text-center">
                    <span
                      className={`text-lg font-bold ${
                        insight.trend === "up"
                          ? "text-green-600"
                          : "text-red-600"
                      }`}
                    >
                      {insight.metric} change
                    </span>
                  </div>
                </div>
              </Card>
            </div>
          </div>

          {/* AI Analysis & Reasoning */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <h3 className="text-xl font-bold">AI Analysis & Reasoning</h3>
            </div>
            <Card className="p-6 bg-gradient-to-r from-blue-50 to-indigo-50 dark:from-blue-950/20 dark:to-indigo-950/20 border-blue-200 dark:border-blue-800">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex-shrink-0">
                  <Brain className="h-5 w-5 text-blue-600" />
                </div>
                <p className="text-base leading-relaxed text-blue-900 dark:text-blue-100">
                  {insight.reasoning}
                </p>
              </div>
            </Card>
          </div>

          {/* Predicted Future Impact */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-primary" />
              <h3 className="text-xl font-bold">Predicted Future Impact</h3>
            </div>
            <Card className="p-6 bg-gradient-to-r from-orange-50 to-red-50 dark:from-orange-950/20 dark:to-red-950/20 border-orange-200 dark:border-orange-800">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex-shrink-0">
                  <AlertTriangle className="h-5 w-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-base font-semibold text-orange-900 dark:text-orange-100 mb-2">
                    {insight.predictedOutcome}
                  </p>
                  <div className="text-sm text-orange-700 dark:text-orange-300">
                    Based on historical patterns and current trends
                  </div>
                </div>
              </div>
            </Card>
          </div>

          {/* Growth Strategy Section */}
          {insight.growthPrompt && (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-green-600" />
                <h3 className="text-xl font-bold">Growth Strategy Available</h3>
                <Badge className="bg-gradient-to-r from-green-500/10 to-blue-500/10 border-green-500/30 text-green-700 dark:text-green-300">
                  AI-Powered
                </Badge>
              </div>
              <Card className="p-6 bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-950/20 dark:to-blue-950/20 border-green-200 dark:border-green-800">
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className="p-3 bg-gradient-to-r from-green-600 to-blue-600 rounded-lg flex-shrink-0">
                      <Zap className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h4 className="text-lg font-bold text-green-900 dark:text-green-100 mb-2">
                        {insight.growthPrompt.title}
                      </h4>
                      <p className="text-base text-green-800 dark:text-green-200 mb-3">
                        {insight.growthPrompt.description}
                      </p>
                      <div className="flex flex-wrap gap-2 mb-4">
                        <Badge variant="secondary" className="text-xs">
                          {insight.growthPrompt.category}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {insight.growthPrompt.difficulty}
                        </Badge>
                        <Badge variant="secondary" className="text-xs">
                          {insight.growthPrompt.estimatedTime}
                        </Badge>
                      </div>
                      <div className="space-y-2">
                        <h5 className="font-semibold text-green-900 dark:text-green-100">
                          What you'll get:
                        </h5>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                          {insight.growthPrompt.whatYouGet
                            .slice(0, 4)
                            .map((item: string, index: number) => (
                              <div
                                key={index}
                                className="flex items-start gap-2 text-sm text-green-800 dark:text-green-200"
                              >
                                <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </div>
                            ))}
                        </div>
                        {insight.growthPrompt.whatYouGet.length > 4 && (
                          <p className="text-sm text-green-700 dark:text-green-300">
                            +{insight.growthPrompt.whatYouGet.length - 4} more
                            benefits...
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </div>
          )}

          {/* Recommended Action Plan */}
          <div className="space-y-4">
            <div className="flex items-center gap-2">
              <Target className="h-5 w-5 text-primary" />
              <h3 className="text-xl font-bold">Recommended Action Plan</h3>
            </div>
            <div className="space-y-3">
              {insight.recommendedActions.map(
                (action: string, index: number) => (
                  <Card
                    key={index}
                    className="p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center text-sm font-bold flex-shrink-0">
                        {index + 1}
                      </div>
                      <span className="flex-1 text-base min-w-0">{action}</span>
                      <div className="flex gap-2 flex-shrink-0">
                        <Button
                          size="sm"
                          variant="outline"
                          className="bg-transparent"
                        >
                          <Eye className="h-3 w-3 mr-1" />
                          Preview
                        </Button>
                        <Button size="sm">
                          <Play className="h-3 w-3 mr-1" />
                          Execute
                        </Button>
                      </div>
                    </div>
                  </Card>
                )
              )}
            </div>
          </div>
        </div>

        <DialogFooter className="flex-col sm:flex-row gap-3 pt-6 ">
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              className="flex-1 sm:flex-none bg-transparent"
            >
              <Download className="h-4 w-4 mr-2" />
              Export Report
            </Button>
            <Button
              variant="outline"
              className="flex-1 sm:flex-none bg-transparent"
            >
              <Share className="h-4 w-4 mr-2" />
              Share Team
            </Button>
          </div>
          <div className="flex gap-2 w-full sm:w-auto">
            <Button
              variant="outline"
              onClick={() => onSchedule(insight)}
              className="flex-1 sm:flex-none bg-transparent"
            >
              <Calendar className="h-4 w-4 mr-2" />
              Schedule Action
            </Button>
            <Button
              onClick={() => onImplement(insight)}
              className={`flex-1 sm:flex-none ${
                insight.growthPrompt
                  ? "bg-gradient-to-r from-green-600 to-blue-600 hover:from-green-700 hover:to-blue-700"
                  : ""
              }`}
            >
              <Zap className="h-4 w-4 mr-2" />
              {insight.growthPrompt ? "Run Growth Strategy" : "Implement Now"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

export default InsightDetailModal;
