"use client";

import React from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  BarChart3,
  MessageSquare,
  Users,
  TrendingUp,
  Settings,
  Bell,
  Plus,
  Sparkles,
  Target,
  Zap,
  FileText,
  Globe,
  Activity,
} from "lucide-react";
import { cn } from "@/lib/utils";
import type { OnboardingData } from "@/components/onboarding-flow";

interface DashboardProps {
  data: OnboardingData;
}

export function Dashboard({ data }: DashboardProps) {
  const connectedPlatforms = React.useMemo(() => {
    return data.connectedChannels.map((id) => {
      const platformNames: Record<string, string> = {
        discord: "Discord",
        telegram: "Telegram",
        x: "X (Twitter)",
      };
      return platformNames[id] || id;
    });
  }, [data.connectedChannels]);

  const stats = React.useMemo(() => [
    {
      title: "Connected Channels",
      value: data.connectedChannels.length.toString(),
      description: connectedPlatforms.join(", "),
      icon: Globe,
      color: "from-blue-500 to-cyan-600",
    },
    {
      title: "Brand Voice Score",
      value: "94%",
      description: "Excellent consistency",
      icon: MessageSquare,
      color: "from-green-500 to-emerald-600",
    },
    {
      title: "Engagement Rate",
      value: "8.7%",
      description: "Above industry average",
      icon: TrendingUp,
      color: "from-purple-500 to-pink-600",
    },
    {
      title: "Active Insights",
      value: "12",
      description: "Ready for review",
      icon: Sparkles,
      color: "from-orange-500 to-red-600",
    },
  ], [data.connectedChannels.length, connectedPlatforms]);

  const quickActions = React.useMemo(() => [
    {
      title: "Generate Content",
      description: "Create brand-aligned content",
      icon: Plus,
      color: "from-blue-500 to-cyan-600",
    },
    {
      title: "Analyze Performance",
      description: "Review engagement metrics",
      icon: BarChart3,
      color: "from-green-500 to-emerald-600",
    },
    {
      title: "Brand Guidelines",
      description: "View AI-generated guidelines",
      icon: FileText,
      color: "from-purple-500 to-pink-600",
    },
    {
      title: "Audience Insights",
      description: "Understand your community",
      icon: Users,
      color: "from-orange-500 to-red-600",
    },
  ], []);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="space-y-1">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
                  <Sparkles className="h-5 w-5 text-primary" />
                </div>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">
                    Welcome back, {data.organizationName}
                  </h1>
                  <p className="text-sm text-muted-foreground">
                    Your AI assistant is ready to help
                  </p>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                      <Bell className="h-4 w-4" />
                      <span className="sr-only">Notifications</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Notifications</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>

              <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <Button variant="ghost" size="sm" className="h-9 w-9 p-0">
                      <Settings className="h-4 w-4" />
                      <span className="sr-only">Settings</span>
                    </Button>
                  </TooltipTrigger>
                  <TooltipContent>
                    <p>Settings</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8 animate-fade-in">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 gap-6 mb-8 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat, index) => (
            <Card
              key={stat.title}
              className="border-border/50 shadow-sm hover:shadow-md transition-all duration-200"
            >
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-medium text-muted-foreground">
                    {stat.title}
                  </CardTitle>
                  <div
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br",
                      stat.color
                    )}
                  >
                    <stat.icon className="h-4 w-4 text-white" />
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="space-y-1">
                  <div className="text-2xl font-bold tabular-nums">
                    {stat.value}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stat.description}
                  </p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-3">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* AI Assistant Card */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary/20 to-primary/10">
                    <MessageSquare className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">
                      AI Brand Assistant
                    </CardTitle>
                    <CardDescription>
                      Your personalized AI is ready to help with content and
                      strategy
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="rounded-lg bg-muted/25 p-6 border border-border/50">
                  <div className="flex items-start gap-4">
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-primary/10 flex-shrink-0 mt-1">
                      <Sparkles className="h-4 w-4 text-primary" />
                    </div>
                    <div className="space-y-3 flex-1">
                      <p className="text-sm leading-relaxed">
                        "I've analyzed your brand voice across{" "}
                        {connectedPlatforms.join(" and ")} and I'm ready to help
                        you create consistent, engaging content that resonates
                        with your audience."
                      </p>
                      <div className="flex flex-wrap gap-2">
                        <Badge
                          variant="secondary"
                          className="text-xs bg-primary/10 text-primary border-primary/20"
                        >
                          Professional
                        </Badge>
                        <Badge
                          variant="secondary"
                          className="text-xs bg-primary/10 text-primary border-primary/20"
                        >
                          Innovative
                        </Badge>
                        <Badge
                          variant="secondary"
                          className="text-xs bg-primary/10 text-primary border-primary/20"
                        >
                          Community-focused
                        </Badge>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex gap-3">
                  <Button className="flex-1 transition-all duration-200 hover:shadow-md">
                    <MessageSquare className="h-4 w-4 mr-2" />
                    Start Conversation
                  </Button>
                  <Button
                    variant="outline"
                    className="flex-1 border-border/50 hover:bg-muted/50 transition-all duration-200 bg-transparent"
                  >
                    <FileText className="h-4 w-4 mr-2" />
                    View Brand Guide
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Performance Overview */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-green-500/20 to-emerald-600/20">
                    <BarChart3 className="h-5 w-5 text-green-600" />
                  </div>
                  <div>
                    <CardTitle className="text-xl">
                      Performance Overview
                    </CardTitle>
                    <CardDescription>
                      Key metrics from your connected platforms
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    {
                      label: "Content Consistency",
                      value: "96%",
                      color: "bg-green-500",
                    },
                    {
                      label: "Audience Engagement",
                      value: "89%",
                      color: "bg-blue-500",
                    },
                    {
                      label: "Brand Voice Match",
                      value: "94%",
                      color: "bg-purple-500",
                    },
                    {
                      label: "Response Quality",
                      value: "92%",
                      color: "bg-orange-500",
                    },
                  ].map((metric) => (
                    <div
                      key={metric.label}
                      className="flex items-center justify-between"
                    >
                      <span className="text-sm text-muted-foreground">
                        {metric.label}
                      </span>
                      <div className="flex items-center gap-3">
                        <div className="w-24 h-2 bg-muted rounded-full overflow-hidden">
                          <div
                            className={cn(
                              "h-full rounded-full transition-all duration-1000",
                              metric.color
                            )}
                            style={{ width: metric.value }}
                          />
                        </div>
                        <span className="text-sm font-medium tabular-nums min-w-[3rem] text-right">
                          {metric.value}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Quick Actions */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Zap className="h-5 w-5 text-primary" />
                  Quick Actions
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                {quickActions.map((action) => (
                  <Button
                    key={action.title}
                    variant="outline"
                    className="w-full justify-start h-auto p-4 border-border/50 hover:bg-muted/50 transition-all duration-200 hover:shadow-sm bg-transparent"
                  >
                    <div
                      className={cn(
                        "flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br mr-3",
                        action.color
                      )}
                    >
                      <action.icon className="h-4 w-4 text-white" />
                    </div>
                    <div className="text-left">
                      <div className="font-medium text-sm">{action.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {action.description}
                      </div>
                    </div>
                  </Button>
                ))}
              </CardContent>
            </Card>

            {/* Organization Info */}
            <Card className="border-border/50 shadow-lg">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  Organization
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-3">
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                      Website
                    </p>
                    <p className="text-sm break-all">{data.websiteUrl}</p>
                  </div>

                  {data.mission && (
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                        Mission
                      </p>
                      <p className="text-sm leading-relaxed">{data.mission}</p>
                    </div>
                  )}

                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                      Brand Assets
                    </p>
                    <div className="flex items-center gap-2">
                      <FileText className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {data.brandAssets?.length || 0} files uploaded to cloud
                      </span>
                    </div>
                  </div>

                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-2">
                      Connected Platforms
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {connectedPlatforms.map((platform: string) => (
                        <Badge
                          key={platform}
                          variant="secondary"
                          className="text-xs bg-green-500/10 text-green-600 border-green-500/20"
                        >
                          <Activity className="h-3 w-3 mr-1" />
                          {platform}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
