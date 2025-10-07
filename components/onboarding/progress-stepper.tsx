import { Check } from "lucide-react"
import { cn } from "@/lib/utils"

interface ProgressStepperProps {
  steps: string[]
  currentStep: number
}

export function ProgressStepper({ steps, currentStep }: ProgressStepperProps) {
  return (
    <nav aria-label="Progress" className="flex items-center justify-between max-w-4xl mx-auto">
      {steps.map((step, index) => (
        <div key={step} className="flex items-center">
          <div className="flex items-center">
            <div
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-full border-2 text-sm font-semibold transition-all duration-300",
                index < currentStep
                  ? "border-primary bg-primary text-primary-foreground shadow-sm"
                  : index === currentStep
                    ? "border-primary bg-background text-primary shadow-sm ring-4 ring-primary/20"
                    : "border-muted-foreground/30 bg-background text-muted-foreground",
              )}
              aria-current={index === currentStep ? "step" : undefined}
            >
              {index < currentStep ? <Check className="h-5 w-5" aria-hidden="true" /> : <span>{index + 1}</span>}
            </div>
            <div className="ml-4">
              <p
                className={cn(
                  "text-sm font-medium transition-colors duration-300",
                  index <= currentStep ? "text-foreground" : "text-muted-foreground",
                )}
              >
                {step}
              </p>
            </div>
          </div>
          {index < steps.length - 1 && (
            <div
              className={cn(
                "mx-8 h-0.5 w-20 transition-all duration-500",
                index < currentStep ? "bg-primary" : "bg-border",
              )}
              aria-hidden="true"
            />
          )}
        </div>
      ))}
    </nav>
  )
}
