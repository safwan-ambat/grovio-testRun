"use client";

import type React from "react";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
import {
  Upload,
  X,
  Building2,
  Globe,
  FileText,
  Check,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useAuth, useUser } from "@clerk/nextjs";
import { BrandAsset, OnboardingData } from "../onboarding-flow";

interface OrganizationSetupScreenProps {
  data: OnboardingData;
  updateData: (data: Partial<OnboardingData>) => void;
  onNext: () => void;
  currentStep: number;
}

export function OrganizationSetupScreen({
  data,
  updateData,
  onNext,
  currentStep,
}: OrganizationSetupScreenProps) {
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [dragActive, setDragActive] = useState(false);
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [uploading, setUploading] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();
  const { userId, orgId } = useAuth();
  const { user } = useUser();

  const validateUrl = (url: string) => {
    try {
      const trimmed = url.trim();
      if (!trimmed) return false;

      // Ensure we have a protocol for parsing, but only accept http/https
      const withProtocol = /^https?:\/\//i.test(trimmed)
        ? trimmed
        : `https://${trimmed}`;

      const parsed = new URL(withProtocol);
      if (!/^https?:$/.test(parsed.protocol)) return false;

      const hostname = parsed.hostname.toLowerCase();

      // Require a sensible public hostname: must contain a dot and a letter TLD (>=2)
      // This intentionally rejects inputs like "lkjklj" while allowing "example.com" and "sub.domain.co".
      if (!hostname.includes(".")) return false;
      const tld = hostname.split(".").pop() || "";
      if (!/^[a-z]{2,}$/i.test(tld)) return false;

      return true;
    } catch {
      return false;
    }
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const uploadFilesToS3 = async (files: File[]): Promise<BrandAsset[]> => {
    const formData = new FormData();

    files.forEach((file) => {
      formData.append("files", file);
    });

    formData.append("organizationName", data.organizationName || "default");

    const response = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json();
      throw new Error(errorData.error || "Upload failed");
    }

    const result = await response.json();
    return result.files;
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(
      (file) =>
        file.type.startsWith("image/") || file.type === "application/pdf"
    );

    if (validFiles.length !== fileArray.length) {
      toast({
        title: "Invalid file type",
        description: "Only image and PDF files are supported.",
        variant: "destructive",
      });
    }

    if (validFiles.length === 0) return;

    // Set uploading state for individual files
    const fileNames = validFiles.map((f) => f.name);
    setUploadingFiles(fileNames);
    setUploading(true);

    try {
      const uploadedAssets = await uploadFilesToS3(validFiles);

      updateData({
        brandAssets: [...(data.brandAssets || []), ...uploadedAssets],
      });

      toast({
        title: "Files uploaded successfully",
        description: `${uploadedAssets.length} file(s) uploaded to cloud storage.`,
      });
    } catch (error) {
      console.error("Upload error:", error);
      toast({
        title: "Upload failed",
        description:
          error instanceof Error
            ? error.message
            : "Failed to upload files. Please try again.",
        variant: "destructive",
      });
    } finally {
      setUploading(false);
      setUploadingFiles([]);
    }
  };

  const removeFile = (index: number) => {
    const newFiles = [...(data.brandAssets || [])];
    newFiles.splice(index, 1);
    updateData({ brandAssets: newFiles });

    toast({
      title: "File removed",
      description: "The file has been removed from your brand assets.",
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    handleFileUpload(e.dataTransfer.files);
  };

  const saveOnboardingData = async () => {
    try {
      const response = await fetch("/api/onboarding", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          organizationName: data.organizationName,
          websiteUrl: data.websiteUrl,
          socialLinks:
            data.socialLinks &&
            typeof data.socialLinks === "object" &&
            !Array.isArray(data.socialLinks)
              ? data.socialLinks
              : {},
          mission: data.mission,
          brandAssets: data.brandAssets || [],
          connectedChannels: data.connectedChannels || [],
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Failed to save organization data");
      }

      const result = await response.json();

      // Now trigger RAG (server-side) with the g_id from the response
      if (orgId) {
        // Fire-and-forget; handled entirely server-side to avoid CORS and navigation aborts
        fetch("/api/memory/reanalyze", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_email: user?.emailAddresses?.[0]?.emailAddress || "unknown",
          }),
          keepalive: true,
        })
          .then(async (res) => {
            if (!res.ok) {
              const msg = await res.text().catch(() => "");
              console.warn("RAG proxy returned non-OK status", res.status, msg);
            }
          })
          .catch((err) => {
            // Log as warning to avoid noisy red errors in console; do not block UX
            console.warn("RAG trigger failed:", err);
          });
      } else {
        console.warn("No g_id found in onboarding response");
      }

      return result;
    } catch (error) {
      console.error("Error saving onboarding data:", error);
      throw error;
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const newErrors: Record<string, string> = {};

    if (!data.organizationName.trim()) {
      newErrors.organizationName = "Organization name is required";
    }

    if (!data.websiteUrl.trim()) {
      newErrors.websiteUrl = "Website URL is required";
    } else if (!validateUrl(data.websiteUrl)) {
      newErrors.websiteUrl = "Please enter a valid URL";
    }

    setErrors(newErrors);

    if (Object.keys(newErrors).length === 0) {
      setSaving(true);

      try {
        await saveOnboardingData();

        toast({
          title: "Organization details saved",
          description: "Your profile has been configured successfully.",
        });

        setTimeout(onNext, 800);
      } catch (error) {
        console.error("Failed to save organization data:", error);
        toast({
          title: "Save failed",
          description:
            error instanceof Error
              ? error.message
              : "Failed to save organization data. Please try again.",
          variant: "destructive",
        });
      } finally {
        setSaving(false);
      }
    }
  };

  const isFormValid =
    data.organizationName.trim() &&
    data.websiteUrl.trim() &&
    validateUrl(data.websiteUrl);

  const formatFileSize = (bytes: number) => {
    return (bytes / 1024 / 1024).toFixed(2);
  };

  return (
    <div className="container mx-auto flex min-h-[calc(100vh-120px)] items-center justify-center px-4 py-8">
      <div className="w-full max-w-3xl animate-slide-up">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary/10">
            <Building2 className="h-6 w-6 text-primary" />
          </div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Organization Setup
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Tell us about your organization to personalize your experience
          </p>
        </div>

        <Card className="border-border/50 shadow-lg">
          <CardHeader>
            <CardTitle className="text-xl">Organization Details</CardTitle>
            <CardDescription>
              Provide your organization information to customize your AI
              assistant
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email address
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={user?.emailAddresses[0]?.emailAddress || ""}
                  disabled
                  className="bg-muted/50 text-muted-foreground"
                />
                <p className="text-xs text-muted-foreground">
                  This email will be used for account notifications
                </p>
              </div>

              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label
                    htmlFor="organizationName"
                    className="text-sm font-medium"
                  >
                    Organization name{" "}
                    <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="organizationName"
                    placeholder="Enter your organization name"
                    value={data.organizationName}
                    onChange={(e) =>
                      updateData({ organizationName: e.target.value })
                    }
                    onBlur={() => handleBlur("organizationName")}
                    className={cn(
                      "transition-all duration-200",
                      errors.organizationName && touched.organizationName
                        ? "border-destructive focus-visible:ring-destructive"
                        : data.organizationName.trim()
                        ? "border-green-500 focus-visible:ring-green-500"
                        : ""
                    )}
                    aria-invalid={!!errors.organizationName}
                  />
                  {errors.organizationName && touched.organizationName && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <X className="h-3 w-3" />
                      {errors.organizationName}
                    </p>
                  )}
                  {data.organizationName.trim() && !errors.organizationName && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <Check className="h-3 w-3" />
                      Organization name set
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="websiteUrl" className="text-sm font-medium">
                    Website URL <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <Globe className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="websiteUrl"
                      placeholder="https://example.com"
                      value={data.websiteUrl}
                      onChange={(e) =>
                        updateData({ websiteUrl: e.target.value })
                      }
                      onBlur={() => handleBlur("websiteUrl")}
                      className={cn(
                        "pl-10 transition-all duration-200",
                        errors.websiteUrl && touched.websiteUrl
                          ? "border-destructive focus-visible:ring-destructive"
                          : data.websiteUrl && validateUrl(data.websiteUrl)
                          ? "border-green-500 focus-visible:ring-green-500"
                          : ""
                      )}
                      aria-invalid={!!errors.websiteUrl}
                    />
                  </div>
                  {errors.websiteUrl && touched.websiteUrl && (
                    <p className="text-sm text-destructive flex items-center gap-1">
                      <X className="h-3 w-3" />
                      {errors.websiteUrl}
                    </p>
                  )}
                  {data.websiteUrl &&
                    validateUrl(data.websiteUrl) &&
                    !errors.websiteUrl && (
                      <p className="text-sm text-green-600 flex items-center gap-1">
                        <Check className="h-3 w-3" />
                        Valid website URL
                      </p>
                    )}
                </div>
              </div>

              <div className="space-y-4">
                <Label className="text-sm font-medium">
                  Social links (optional)
                </Label>
                <p className="text-xs text-muted-foreground">
                  Connect your social media accounts to enhance brand analysis
                </p>
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {[
                    {
                      key: "discord",
                      placeholder: "Discord server invite",
                      icon: "🎮",
                    },
                    {
                      key: "telegram",
                      placeholder: "Telegram channel",
                      icon: "✈️",
                    },
                    {
                      key: "x",
                      placeholder: "X (Twitter) profile",
                      icon: "🐦",
                    },
                    {
                      key: "linkedin",
                      placeholder: "LinkedIn profile",
                      icon: "💼",
                    },
                  ].map(({ key, placeholder, icon }) => (
                    <div key={key} className="relative">
                      <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm">
                        {icon}
                      </span>
                      <Input
                        placeholder={placeholder}
                        value={
                          data.socialLinks[
                            key as keyof typeof data.socialLinks
                          ] || ""
                        }
                        onChange={(e) =>
                          updateData({
                            socialLinks: {
                              ...data.socialLinks,
                              [key]: e.target.value,
                            },
                          })
                        }
                        className="pl-10 transition-all duration-200 hover:border-border/80"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mission" className="text-sm font-medium">
                  Mission statement (optional)
                </Label>
                <Textarea
                  id="mission"
                  placeholder="Describe your organization's mission, values, or key messaging..."
                  value={data.mission || ""}
                  onChange={(e) => updateData({ mission: e.target.value })}
                  className="min-h-[100px] resize-none transition-all duration-200 hover:border-border/80"
                />
                <p className="text-xs text-muted-foreground">
                  This helps our AI understand your brand voice and messaging
                  style
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex items-center gap-2">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <Label className="text-sm font-medium">
                    Brand assets (optional)
                  </Label>
                </div>
                <p className="text-xs text-muted-foreground">
                  Upload brand guidelines, logos, or style guides to enhance AI
                  personalization
                </p>

                <div
                  className={cn(
                    "relative rounded-lg border-2 border-dashed p-8 text-center transition-all duration-200",
                    dragActive
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-border/80 hover:bg-muted/25",
                    uploading && "pointer-events-none opacity-50"
                  )}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                >
                  {uploading ? (
                    <div className="flex flex-col items-center gap-4">
                      <Loader2 className="h-8 w-8 text-primary animate-spin" />
                      <div className="space-y-2">
                        <p className="text-sm font-medium text-primary">
                          Uploading files to cloud storage...
                        </p>
                        {uploadingFiles.length > 0 && (
                          <div className="text-xs text-muted-foreground">
                            {uploadingFiles.map((fileName, index) => (
                              <div
                                key={index}
                                className="flex items-center justify-center gap-2"
                              >
                                <Loader2 className="h-3 w-3 animate-spin" />
                                {fileName}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <>
                      <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-4" />
                      <div className="space-y-2">
                        <p className="text-sm font-medium">
                          Drag and drop files here, or{" "}
                          <label className="text-primary cursor-pointer hover:underline">
                            browse files
                            <input
                              type="file"
                              multiple
                              accept="image/*,.pdf"
                              onChange={(e) => handleFileUpload(e.target.files)}
                              className="sr-only"
                              disabled={uploading}
                            />
                          </label>
                        </p>
                        <p className="text-xs text-muted-foreground">
                          Supports: Images (PNG, JPG, SVG) and PDF files (Max
                          10MB each)
                        </p>
                      </div>
                    </>
                  )}
                </div>

                {data.brandAssets && data.brandAssets.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-sm font-medium">
                      Uploaded files ({data.brandAssets.length})
                    </p>
                    <div className="space-y-2">
                      {data.brandAssets.map((asset, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between rounded-md border bg-muted/25 p-3 transition-colors hover:bg-muted/50"
                        >
                          <div className="flex items-center gap-3">
                            <FileText className="h-4 w-4 text-muted-foreground" />
                            <div>
                              <p className="text-sm font-medium truncate max-w-[200px]">
                                {asset.originalName}
                              </p>
                              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                                <span>{formatFileSize(asset.size)} MB</span>
                                <span>•</span>
                                <span className="text-green-600">
                                  Uploaded to cloud
                                </span>
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() =>
                                      window.open(asset.s3Url, "_blank")
                                    }
                                    className="h-8 w-8 p-0 hover:bg-primary/10 hover:text-primary"
                                    aria-label={`View ${asset.originalName}`}
                                  >
                                    <Globe className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>View file</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                            <TooltipProvider>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeFile(index)}
                                    className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                                    aria-label={`Remove ${asset.originalName}`}
                                  >
                                    <X className="h-4 w-4" />
                                  </Button>
                                </TooltipTrigger>
                                <TooltipContent>
                                  <p>Remove file</p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex justify-end pt-4">
                <Button
                  type="submit"
                  className="min-w-[120px] transition-all duration-200 hover:shadow-md"
                  disabled={!isFormValid || uploading || saving}
                  size="lg"
                >
                  {uploading || saving ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      {uploading ? "Uploading..." : "Saving..."}
                    </>
                  ) : (
                    "Continue"
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
