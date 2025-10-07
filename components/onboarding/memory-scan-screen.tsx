"use client"

import { useState, useEffect } from "react"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Brain, MessageSquare, Palette, Target, Sparkles, Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface MemoryScanScreenProps {
  onComplete: () => void
}

const scanSteps = [
  {
    id: "brand-voice",
    title: "Analyzing brand voice",
    description: "Scanning your content for tone, messaging patterns, and communication style",
    icon: MessageSquare,
    duration: 3500,
    color: "from-blue-500 to-cyan-600",
  },
  {
    id: "community-engagement",
    title: "Scanning community engagement",
    description: "Analyzing interaction patterns, audience preferences, and engagement metrics",
    icon: Target,
    duration: 4200,
    color: "from-green-500 to-emerald-600",
  },
  {
    id: "visual-identity",
    title: "Processing visual identity",
    description: "Extracting brand colors, typography, design elements, and visual consistency",
    icon: Palette,
    duration: 2800,
    color: "from-purple-500 to-pink-600",
  },
  {
    id: "memory-creation",
    title: "Creating brand memory",
    description: "Synthesizing insights into your personalized AI assistant and knowledge base",
    icon: Brain,
    duration: 3800,
    color: "from-orange-500 to-red-600",
  },
]

export function MemoryScanScreen({ onComplete }: MemoryScanScreenProps) {
  const [currentStep, setCurrentStep] = useState(0)
  const [progress, setProgress] = useState(0)
  const [stepProgress, setStepProgress] = useState(0)
  const [completedSteps, setCompletedSteps] = useState<string[]>([])

  useEffect(() => {
    if (currentStep >= scanSteps.length) {
      setTimeout(onComplete, 1500)
      return
    }

    const currentScanStep = scanSteps[currentStep]
    const stepDuration = currentScanStep.duration
    const interval = 50

    let elapsed = 0
    const timer = setInterval(() => {
      elapsed += interval
      const stepPct = Math.min((elapsed / stepDuration) * 100, 100)
      setStepProgress(stepPct)

      const completedSteps = currentStep
      const currentStepProgress = stepPct / 100
      const totalProgress = ((completedSteps + currentStepProgress) / scanSteps.length) * 100
      setProgress(totalProgress)

      if (elapsed >= stepDuration) {
        clearInterval(timer)
        setCompletedSteps((prev) => [...prev, currentScanStep.id])
        setCurrentStep((prev) => prev + 1)
        setStepProgress(0)
      }
    }, interval)

    return () => clearInterval(timer)
  }, [currentStep, onComplete])

  const currentScanStep = scanSteps[currentStep]

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-4xl animate-slide-up">
        <div className="mb-12 text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/10">
            <Sparkles className="h-8 w-8 text-primary animate-pulse-subtle" />
          </div>
          <h1 className="text-3xl font-semibold tracking-tight mb-4">Creating Your Brand Memory</h1>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto leading-relaxed">
            Our AI is analyzing your brand to create a personalized assistant that understands your voice, audience, and
            goals
          </p>
        </div>

        <Card className="border-border/50 shadow-xl mb-8">
          <CardContent className="p-8">
            <div className="space-y-8">
              {/* Overall Progress */}
              <div className="text-center space-y-4">
                <div className="flex items-center justify-center gap-4">
                  <div className="text-4xl font-bold tabular-nums">{Math.round(progress)}%</div>
                  <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
                    {currentStep < scanSteps.length ? "Processing" : "Complete"}
                  </Badge>
                </div>
                <Progress value={progress} className="w-full h-3 bg-muted/50" />
              </div>

              {/* Current Step */}
              {currentScanStep && (
                <div className="relative">
                  <div
                    className={cn("absolute inset-0 bg-gradient-to-r opacity-5 rounded-xl", currentScanStep.color)}
                  />
                  <div className="relative flex items-center gap-6 p-6 bg-muted/25 rounded-xl border border-border/50">
                    <div
                      className={cn(
                        "flex h-16 w-16 items-center justify-center rounded-xl bg-gradient-to-br shadow-lg",
                        currentScanStep.color,
                      )}
                    >
                      <currentScanStep.icon className="h-8 w-8 text-white" />
                    </div>
                    <div className="flex-1 space-y-3">
                      <div className="flex items-center gap-3">
                        <h3 className="text-lg font-semibold">{currentScanStep.title}</h3>
                        <div className="flex space-x-1">
                          {[...Array(3)].map((_, i) => (
                            <div
                              key={i}
                              className={cn("h-2 w-2 rounded-full animate-pulse", "bg-primary/60")}
                              style={{
                                animationDelay: `${i * 0.2}s`,
                                animationDuration: "1s",
                              }}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-sm text-muted-foreground leading-relaxed">{currentScanStep.description}</p>
                      <Progress value={stepProgress} className="w-full h-2 bg-background/50" />
                    </div>
                  </div>
                </div>
              )}

              {/* Step Grid */}
              <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
                {scanSteps.map((step, index) => {
                  const isCompleted = completedSteps.includes(step.id)
                  const isCurrent = index === currentStep
                  const isPending = index > currentStep

                  return (
                    <div
                      key={step.id}
                      className={cn(
                        "relative p-4 rounded-lg border transition-all duration-500",
                        isCompleted
                          ? "bg-green-500/10 border-green-500/30"
                          : isCurrent
                            ? "bg-primary/10 border-primary/30 shadow-sm"
                            : "bg-muted/25 border-border/50",
                      )}
                    >
                      {isCompleted && (
                        <div className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-green-500 flex items-center justify-center">
                          <Check className="h-3 w-3 text-white" />
                        </div>
                      )}

                      <div
                        className={cn(
                          "mb-3 flex h-10 w-10 items-center justify-center rounded-lg",
                          isCompleted ? "bg-green-500/20" : isCurrent ? "bg-primary/20" : "bg-muted/50",
                        )}
                      >
                        <step.icon
                          className={cn(
                            "h-5 w-5",
                            isCompleted ? "text-green-600" : isCurrent ? "text-primary" : "text-muted-foreground",
                          )}
                        />
                      </div>

                      <div className="space-y-1">
                        <p
                          className={cn(
                            "text-sm font-medium leading-tight",
                            isCompleted ? "text-green-600" : isCurrent ? "text-primary" : "text-muted-foreground",
                          )}
                        >
                          {step.title.replace(/^(Analyzing|Scanning|Processing|Creating)\s/, "")}
                        </p>
                        <div
                          className={cn(
                            "text-xs",
                            isCompleted
                              ? "text-green-600/80"
                              : isCurrent
                                ? "text-primary/80"
                                : "text-muted-foreground/60",
                          )}
                        >
                          {isCompleted ? "Complete" : isCurrent ? "Processing" : "Pending"}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>
          </CardContent>
        </Card>

        <div className="text-center space-y-2">
          <p className="text-sm text-muted-foreground">This process typically takes 2-3 minutes</p>
          <p className="text-xs text-muted-foreground/80">Please keep this window open while we analyze your brand</p>
        </div>
      </div>
    </div>
  )
}
