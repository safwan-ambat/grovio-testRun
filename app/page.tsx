import {
  SignInButton,
  SignUpButton,
  SignOutButton,
  UserButton,
  SignUp,
} from "@clerk/nextjs";
import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ArrowRight, Sparkles, Shield, Zap } from "lucide-react";

export default async function Home() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="container mx-auto px-4 py-16">
        <div className="max-w-4xl mx-auto text-center space-y-8">
          <div className="space-y-4">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br from-primary/20 to-primary/10">
              <Sparkles className="h-8 w-8 text-primary" />
            </div>
            <h1 className="text-4xl   tracking-medium sm:text-5xl">
              Your Own AI Native Growth OS
            </h1>
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto leading-relaxed">
              Built for brands that move fast. Powered by intelligence that
              never sleeps.
            </p>
          </div>
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3 max-w-3xl mx-auto">
            {[
              {
                icon: Shield,
                title: "Brand Intelligence, On Tap",
                description:
                  "Grovio learns your brand voice, audience behavior, and growth patterns—then turns them into smart actions, not just analytics.",
              },
              {
                icon: Zap,
                title: "Content That Builds & Converts",
                description:
                  "Auto-generate campaigns, posts, and responses that sound like you—but sharper, faster, and optimized to perform.",
              },
              {
                icon: Sparkles,
                title: "Autonomous Agents, Always On",
                description:
                  "Let AI agents handle onboarding, engagement, moderation, and growth loops—across Discord, X, Telegram & beyond.",
              },
            ].map((feature) => (
              <Card key={feature.title} className="border-border/50 shadow-sm">
                <CardHeader className="pb-4">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 mb-2">
                    <feature.icon className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-lg font-satoshi">
                    {feature.title}
                  </CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <CardDescription className="text-sm leading-relaxed">
                    {feature.description}
                  </CardDescription>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="pt-4 flex flex-col items-center space-y-4">
            <div className="flex flex-col sm:flex-row gap-3">
              <SignUpButton mode="modal" fallbackRedirectUrl="/onboarding">
                <Button className="flex items-center gap-2">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Button>
              </SignUpButton>
            </div>
            <p className="text-sm text-muted-foreground">
              Complete setup in under 5 minutes
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
