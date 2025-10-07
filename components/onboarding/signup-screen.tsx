"use client";

import type React from "react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { Eye, EyeOff, Check, X, Shield } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import type { OnboardingData } from "../onboarding-flow";
import { SignIn, SignUp, SignUpButton } from "@clerk/nextjs";

interface SignupScreenProps {
  data: OnboardingData;
  updateData: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
}

export function SignupScreen({ data, updateData, onNext }: SignupScreenProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const { toast } = useToast();

  const validateEmail = (email: string) => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  };

  const validatePassword = (password: string) => {
    return {
      length: password.length >= 8,
      uppercase: /[A-Z]/.test(password),
      lowercase: /[a-z]/.test(password),
      number: /\d/.test(password),
      special: /[!@#$%^&*(),.?":{}|<>]/.test(password),
    };
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.email) {
      newErrors.email = "Email address is required";
    } else if (!validateEmail(data.email)) {
      newErrors.email = "Please enter a valid email address";
    }

    if (!data.password) {
      newErrors.password = "Password is required";
    } else {
      const validation = validatePassword(data.password);
      if (!Object.values(validation).every(Boolean)) {
        newErrors.password = "Password does not meet security requirements";
      }
    }

    if (!confirmPassword) {
      newErrors.confirmPassword = "Please confirm your password";
    } else if (data.password !== confirmPassword) {
      newErrors.confirmPassword = "Passwords do not match";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      toast({
        title: "Account created successfully",
        description: "Welcome! Let's set up your organization.",
      });
      setTimeout(onNext, 800);
    }
  };

  const passwordValidation = validatePassword(data.password);
  const isFormValid =
    data.email &&
    validateEmail(data.email) &&
    data.password &&
    Object.values(passwordValidation).every(Boolean) &&
    confirmPassword &&
    data.password === confirmPassword;

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-8">
      {/* <div className="w-full max-w-md animate-slide-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Shield className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Create your account
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Start your journey with our AI-powered platform
          </p>
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-xl">Account Details</CardTitle>
            <CardDescription>
              Enter your information to create a secure account
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={data.email}
                  onChange={(e) => updateData({ email: e.target.value })}
                  onBlur={() => handleBlur("email")}
                  className={cn(
                    "transition-all duration-200",
                    errors.email && touched.email
                      ? "border-destructive focus-visible:ring-destructive"
                      : data.email && validateEmail(data.email)
                      ? "border-green-500 focus-visible:ring-green-500"
                      : ""
                  )}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  aria-invalid={!!errors.email}
                />
                {errors.email && touched.email && (
                  <p
                    id="email-error"
                    className="text-sm text-destructive flex items-center gap-1"
                  >
                    <X className="h-3 w-3" />
                    {errors.email}
                  </p>
                )}
                {data.email && validateEmail(data.email) && !errors.email && (
                  <p className="text-sm text-green-600 flex items-center gap-1">
                    <Check className="h-3 w-3" />
                    Valid email address
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="text-sm font-medium">
                  Password
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Create a secure password"
                    value={data.password}
                    onChange={(e) => updateData({ password: e.target.value })}
                    onBlur={() => handleBlur("password")}
                    className={cn(
                      "pr-10 transition-all duration-200",
                      errors.password && touched.password
                        ? "border-destructive focus-visible:ring-destructive"
                        : ""
                    )}
                    aria-describedby="password-requirements"
                    aria-invalid={!!errors.password}
                  />
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() => setShowPassword(!showPassword)}
                          aria-label={
                            showPassword ? "Hide password" : "Show password"
                          }
                        >
                          {showPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          {showPassword ? "Hide password" : "Show password"}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {data.password && (
                  <div
                    id="password-requirements"
                    className="space-y-2 rounded-md bg-muted/50 p-3"
                  >
                    <p className="text-xs font-medium text-muted-foreground">
                      Password requirements:
                    </p>
                    <div className="grid grid-cols-1 gap-1 text-xs">
                      {[
                        { key: "length", label: "At least 8 characters" },
                        { key: "uppercase", label: "One uppercase letter" },
                        { key: "lowercase", label: "One lowercase letter" },
                        { key: "number", label: "One number" },
                        { key: "special", label: "One special character" },
                      ].map(({ key, label }) => (
                        <div key={key} className="flex items-center gap-2">
                          {passwordValidation[
                            key as keyof typeof passwordValidation
                          ] ? (
                            <Check className="h-3 w-3 text-green-500" />
                          ) : (
                            <X className="h-3 w-3 text-muted-foreground" />
                          )}
                          <span
                            className={
                              passwordValidation[
                                key as keyof typeof passwordValidation
                              ]
                                ? "text-green-600"
                                : "text-muted-foreground"
                            }
                          >
                            {label}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {errors.password && touched.password && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <X className="h-3 w-3" />
                    {errors.password}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label
                  htmlFor="confirmPassword"
                  className="text-sm font-medium"
                >
                  Confirm password
                </Label>
                <div className="relative">
                  <Input
                    id="confirmPassword"
                    type={showConfirmPassword ? "text" : "password"}
                    placeholder="Confirm your password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    onBlur={() => handleBlur("confirmPassword")}
                    className={cn(
                      "pr-10 transition-all duration-200",
                      errors.confirmPassword && touched.confirmPassword
                        ? "border-destructive focus-visible:ring-destructive"
                        : confirmPassword && data.password === confirmPassword
                        ? "border-green-500 focus-visible:ring-green-500"
                        : ""
                    )}
                    aria-invalid={!!errors.confirmPassword}
                  />
                  <TooltipProvider>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                          onClick={() =>
                            setShowConfirmPassword(!showConfirmPassword)
                          }
                          aria-label={
                            showConfirmPassword
                              ? "Hide password"
                              : "Show password"
                          }
                        >
                          {showConfirmPassword ? (
                            <EyeOff className="h-4 w-4 text-muted-foreground" />
                          ) : (
                            <Eye className="h-4 w-4 text-muted-foreground" />
                          )}
                        </Button>
                      </TooltipTrigger>
                      <TooltipContent>
                        <p>
                          {showConfirmPassword
                            ? "Hide password"
                            : "Show password"}
                        </p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </div>

                {errors.confirmPassword && touched.confirmPassword && (
                  <p className="text-sm text-destructive flex items-center gap-1">
                    <X className="h-3 w-3" />
                    {errors.confirmPassword}
                  </p>
                )}
                {confirmPassword &&
                  data.password === confirmPassword &&
                  !errors.confirmPassword && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <Check className="h-3 w-3" />
                      Passwords match
                    </p>
                  )}
              </div>

              <Button
                type="submit"
                className="w-full transition-all duration-200 hover:shadow-md"
                disabled={!isFormValid}
                size="lg"
              >
                Create Account
              </Button>
            </form>
          </CardContent>
        </Card>
      </div> */}
    </div>
  );
}
