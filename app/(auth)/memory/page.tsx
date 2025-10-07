// MemoryPage.tsx - Complete Refactored Version
"use client";

import type React from "react";
import { useEffect, useState } from "react";
import {
  RefreshCw,
  Brain,
  Users,
  FileText,
  Target,
  Globe,
  CheckCircle,
} from "lucide-react";

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TooltipProvider } from "@/components/ui/tooltip";
import { getMemory } from "@/action/getMemory";
import { useAuth, useUser } from "@clerk/nextjs";

// Import the separated components
import BrandCore from "@/components/memory-components/brandCore";
import ToneVoice from "@/components/memory-components/toneVoice";
import CustomerProfiles from "@/components/memory-components/customerProfile";
import Channels from "@/components/memory-components/channels";
import Documents from "@/components/memory-components/documents";
import Keywords from "@/components/memory-components/keywords";
import AISummary from "@/components/memory-components/aiSummary";
import ChangeLog from "@/components/memory-components/changeLog";
import CustomerProfileDialog from "@/components/memory-components/customerProfileDialogue";

import MemoryHeaderCards from "@/components/memory-components/headerCards";

// Import BrandAsset type from onboarding flow
type BrandAsset = {
  originalName: string;
  s3Key: string;
  s3Url: string;
  contentType: string;
  size: number;
};

interface CustomerProfile {
  id: string;
  name: string;
  description: string;
  keyNeeds: string;
  preferredContent: string;
}

interface UploadedDocument {
  id: string;
  name: string;
  content: string;
  type: string;
  size: number;
  uploadDate: Date;
  s3Url: string;
  category: string;
  contentType: string;
}

interface ChangeLogEntry {
  _id?: string;
  tab: string;
  edited_sec: string;
  action: string;
  timestamp: Date;
  previous_state: string;
  new_state: string;
  user: string;
  organization_id: string;
}

export default function MemoryPage() {
  const { user } = useUser();
  const { orgId } = useAuth();

  // Brand Core & Vision
  const [companyName, setCompanyName] = useState("");
  const [missionStatement, setMissionStatement] = useState("");
  const [vision, setVision] = useState("");

  // Track previous values for logging
  const [previousMissionStatement, setPreviousMissionStatement] = useState("");
  const [previousVision, setPreviousVision] = useState("");
  const [previousVoiceStyle, setPreviousVoiceStyle] = useState("");
  const [previousAvoidPhrases, setPreviousAvoidPhrases] = useState("");
  const [previousPreferredPhrases, setPreviousPreferredPhrases] = useState("");
  const [previousFormalityLevel, setPreviousFormalityLevel] = useState("");
  const [previousEmojiUsage, setPreviousEmojiUsage] = useState("");
  const [previousWebsite, setPreviousWebsite] = useState("");
  const [previousDiscord, setPreviousDiscord] = useState("");
  const [previousTelegram, setPreviousTelegram] = useState("");
  const [previousTwitter, setPreviousTwitter] = useState("");
  const [previousLinkedin, setPreviousLinkedin] = useState("");
  const [previousCoreKeywords, setPreviousCoreKeywords] = useState("");
  const [previousAvoidKeywords, setPreviousAvoidKeywords] = useState("");
  const [previousTopicPreferences, setPreviousTopicPreferences] = useState("");

  // Tone & Voice
  const [voiceStyle, setVoiceStyle] = useState("");
  const [avoidPhrases, setAvoidPhrases] = useState("");
  const [preferredPhrases, setPreferredPhrases] = useState("");
  const [formalityLevel, setFormalityLevel] = useState("");
  const [emojiUsage, setEmojiUsage] = useState("");
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  // Customer Profiles
  const [customerProfiles, setCustomerProfiles] = useState<CustomerProfile[]>(
    []
  );

  // Channels & Links
  const [website, setWebsite] = useState("");
  const [discord, setDiscord] = useState("");
  const [telegram, setTelegram] = useState("");
  const [twitter, setTwitter] = useState("");
  const [linkedin, setLinkedin] = useState("");

  // Guidelines & Resources
  const [documents, setDocuments] = useState<UploadedDocument[]>([]);

  // Keywords & Topics
  const [coreKeywords, setCoreKeywords] = useState("");
  const [avoidKeywords, setAvoidKeywords] = useState("");
  const [topicPreferences, setTopicPreferences] = useState("");

  // Raw summary data for display
  const [rawSummary, setRawSummary] = useState("");

  // Change Log
  const [changeLog, setChangeLog] = useState<ChangeLogEntry[]>([]);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [email, setEmail] = useState<string>("");

  // Dialog states
  const [isProfileDialogOpen, setIsProfileDialogOpen] = useState(false);
  const [editingProfile, setEditingProfile] = useState<CustomerProfile | null>(
    null
  );
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isSavingBrandCore, setIsSavingBrandCore] = useState(false);
  const [isSavingToneVoice, setIsSavingToneVoice] = useState(false);
  const [isSavingChannels, setIsSavingChannels] = useState(false);
  const [isSavingKeywords, setIsSavingKeywords] = useState(false);
  const [completenessPercentage, setCompletenessPercentage] = useState(0);

  // Form states for profile dialog
  const [profileForm, setProfileForm] = useState({
    name: "",
    description: "",
    keyNeeds: "",
    preferredContent: "",
  });

  // File upload states
  const [uploading, setUploading] = useState(false);
  const [uploadingFiles, setUploadingFiles] = useState<string[]>([]);
  const [dragActive, setDragActive] = useState(false);

  // Customer Profile handlers
  const handleAddProfile = () => {
    setEditingProfile(null);
    setProfileForm({
      name: "",
      description: "",
      keyNeeds: "",
      preferredContent: "",
    });
    setIsProfileDialogOpen(true);
  };

  const handleEditProfile = (profile: CustomerProfile) => {
    setEditingProfile(profile);
    setProfileForm({
      name: profile.name,
      description: profile.description,
      keyNeeds: profile.keyNeeds,
      preferredContent: profile.preferredContent,
    });
    setIsProfileDialogOpen(true);
  };

  const handleSaveProfile = async () => {
    if (!orgId) return;

    let updatedProfiles;
    if (editingProfile) {
      updatedProfiles = customerProfiles.map((p) =>
        p.id === editingProfile.id ? { ...editingProfile, ...profileForm } : p
      );
    } else {
      const newProfile: CustomerProfile = {
        id: Date.now().toString(),
        ...profileForm,
      };
      updatedProfiles = [...customerProfiles, newProfile];
    }

    try {
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customer_profiles: updatedProfiles.map((profile) => ({
              id: profile.id,
              name: profile.name,
              description: profile.description,
              key_needs: profile.keyNeeds,
              preferred_content: profile.preferredContent,
            })),
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setCustomerProfiles(updatedProfiles);
        setToastMessage(
          editingProfile
            ? "Profile updated successfully"
            : "Profile added successfully"
        );
        setShowToast(true);
        setIsProfileDialogOpen(false);

        try {
          const section = editingProfile
            ? "customer_profile_edit"
            : "customer_profile_add";
          const profileData = {
            name: profileForm.name,
            description: profileForm.description,
            key_needs: profileForm.keyNeeds,
            preferred_content: profileForm.preferredContent,
          };

          await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              section,
              previous_value: editingProfile
                ? JSON.stringify({
                    name: editingProfile.name,
                    description: editingProfile.description,
                    key_needs: editingProfile.keyNeeds,
                    preferred_content: editingProfile.preferredContent,
                  })
                : null,
              new_value: JSON.stringify(profileData),
              user_email: email,
            }),
          });
        } catch (logError) {
          console.error("Error logging profile changes:", logError);
        }

        fetchCompleteness();
        fetchChangeLogs();
      } else {
        setToastMessage("Failed to save profile");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving profile:", error);
      setToastMessage("An error occurred while saving. Please try again.");
      setShowToast(true);
    }
  };

  const handleDeleteProfile = async (id: string) => {
    if (!orgId) return;

    const updatedProfiles = customerProfiles.filter((p) => p.id !== id);

    try {
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            customer_profiles: updatedProfiles.map((profile) => ({
              id: profile.id,
              name: profile.name,
              description: profile.description,
              key_needs: profile.keyNeeds,
              preferred_content: profile.preferredContent,
            })),
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setCustomerProfiles(updatedProfiles);
        setToastMessage("Profile deleted successfully");
        setShowToast(true);

        try {
          const profileToDelete = customerProfiles.find((p) => p.id === id);
          if (profileToDelete) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "customer_profile_delete",
                previous_value: JSON.stringify({
                  name: profileToDelete.name,
                  description: profileToDelete.description,
                  key_needs: profileToDelete.keyNeeds,
                  preferred_content: profileToDelete.preferredContent,
                }),
                new_value: null,
                user_email: email,
              }),
            });
          }
        } catch (logError) {
          console.error("Error logging profile deletion:", logError);
        }

        fetchCompleteness();
        fetchChangeLogs();
      } else {
        setToastMessage("Failed to delete profile");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error deleting profile:", error);
      setToastMessage("An error occurred while deleting. Please try again.");
      setShowToast(true);
    }
  };

  // File upload helper functions
  const uploadFilesToS3 = async (files: File[]): Promise<BrandAsset[]> => {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append("files", file);
    });
    formData.append("organizationName", companyName || "default");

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

  const saveDocumentsToDatabase = async (uploadedAssets: BrandAsset[]) => {
    if (!orgId) {
      console.log("No orgId available for saving documents");
      return [];
    }

    try {
      const documentsToSave = uploadedAssets.map((asset) => ({
        source: asset.s3Url,
        source_type: "brand_asset",
        category: "brand_asset",
        content: asset.originalName,
        organization_id: orgId,
        metadata: {
          url: asset.s3Url,
          title: asset.originalName,
          section_index: 0,
          category: "brand_asset",
          organization_id: orgId,
          content_length: asset.size,
          file_type: asset.contentType,
          file_size: asset.size,
          s3_key: asset.s3Key,
          s3_url: asset.s3Url,
          original_name: asset.originalName,
          content_type: asset.contentType,
          size: asset.size,
        },
      }));

      const response = await fetch(
        `/api/memory/brand_documents?organization_id=${orgId}`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            documents: documentsToSave,
            user_email: email,
          }),
        }
      );

      const responseData = await response.json();

      if (!response.ok) {
        throw new Error(
          `Failed to save documents to database: ${
            responseData.error || response.statusText
          }`
        );
      }

      return responseData.data || [];
    } catch (error) {
      console.error("Error saving documents to database:", error);
      return [];
    }
  };

  const handleFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const fileArray = Array.from(files);
    const validFiles = fileArray.filter(
      (file) =>
        file.type.startsWith("image/") || file.type === "application/pdf"
    );

    if (validFiles.length !== fileArray.length) {
      setToastMessage("Only image and PDF files are supported.");
      setShowToast(true);
      return;
    }

    if (validFiles.length === 0) return;

    const fileNames = validFiles.map((f) => f.name);
    setUploadingFiles(fileNames);
    setUploading(true);

    try {
      const uploadedAssets = await uploadFilesToS3(validFiles);
      const saveResponse = await saveDocumentsToDatabase(uploadedAssets);

      const newDocs: UploadedDocument[] =
        saveResponse && saveResponse.length > 0
          ? saveResponse.map((savedDoc: any) => ({
              id: savedDoc._id.toString(),
              name:
                savedDoc.metadata?.original_name ||
                savedDoc.content ||
                "Unknown Document",
              content: savedDoc.content || "",
              type:
                savedDoc.metadata?.content_type || "application/octet-stream",
              size: savedDoc.metadata?.size || 0,
              uploadDate: savedDoc.created_at || new Date(),
              s3Url: savedDoc.metadata?.s3_url || savedDoc.source || "",
              category: savedDoc.category || "brand_asset",
              contentType:
                savedDoc.metadata?.content_type || "application/octet-stream",
            }))
          : uploadedAssets.map((asset) => ({
              id: Date.now().toString() + Math.random(),
              name: asset.originalName,
              content: asset.originalName,
              type: asset.contentType,
              size: asset.size,
              uploadDate: new Date(),
              s3Url: asset.s3Url,
              category: "brand_asset",
              contentType: asset.contentType,
            }));

      setDocuments((prev) => [...prev, ...newDocs]);
      setToastMessage(
        `${uploadedAssets.length} file(s) uploaded successfully.`
      );
      setShowToast(true);
    } catch (error) {
      console.error("Upload error:", error);
      setToastMessage(
        error instanceof Error
          ? error.message
          : "Failed to upload files. Please try again."
      );
      setShowToast(true);
    } finally {
      setUploading(false);
      setUploadingFiles([]);
    }
  };

  const removeFile = async (index: number) => {
    const fileToRemove = documents[index];
    const newFiles = [...documents];
    newFiles.splice(index, 1);
    setDocuments(newFiles);

    if (fileToRemove.id && orgId) {
      try {
        const response = await fetch(
          `/api/memory/brand_documents?organization_id=${orgId}`,
          {
            method: "DELETE",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              documentId: fileToRemove.id,
              user_email: email,
            }),
          }
        );

        if (!response.ok) {
          console.error("Failed to remove document from database");
        }
      } catch (error) {
        console.error("Error removing document from database:", error);
      }
    }

    setToastMessage("The file has been removed from your brand assets.");
    setShowToast(true);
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

  const handleInputFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFileUpload(e.target.files);
  };

  const formatFileSize = (bytes: number) => {
    if (bytes === 0) return "0 MB";
    const mb = bytes / (1024 * 1024);
    return mb.toFixed(2) + " MB";
  };

  // Main action handlers
  const handleUpdateAndReanalyze = async () => {
    if (!orgId) {
      setToastMessage("Organization not found");
      setShowToast(true);
      return;
    }

    setIsAnalyzing(true);
    try {
      const response = await fetch("/api/memory/reanalyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          user_email: email,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setToastMessage("Reanalysis triggered successfully!");
        setShowToast(true);

        setTimeout(() => {
          fetchBrandSummary();
          fetchDocuments();
          fetchCompleteness();
          fetchChangeLogs();
        }, 3000);
      } else {
        setToastMessage(`Failed to trigger reanalysis: ${result.message}`);
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error triggering reanalysis:", error);
      setToastMessage("An error occurred while triggering reanalysis.");
      setShowToast(true);
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSaveBrandCore = async () => {
    if (!orgId) return;

    setIsSavingBrandCore(true);
    try {
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            mission_statement: missionStatement,
            vision_statement: vision,
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setToastMessage("Brand core and vision saved successfully");
        setShowToast(true);

        try {
          if (missionStatement !== previousMissionStatement) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "mission_statement",
                previous_value: previousMissionStatement,
                new_value: missionStatement,
                user_email: email,
              }),
            });
            setPreviousMissionStatement(missionStatement);
          }

          if (vision !== previousVision) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "vision_statement",
                previous_value: previousVision,
                new_value: vision,
                user_email: email,
              }),
            });
            setPreviousVision(vision);
          }
        } catch (logError) {
          console.error("Error logging changes:", logError);
        }

        fetchCompleteness();
        fetchChangeLogs();
      } else {
        setToastMessage("Failed to save brand core and vision");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving brand core and vision:", error);
      setToastMessage("An error occurred while saving.");
      setShowToast(true);
    } finally {
      setIsSavingBrandCore(false);
    }
  };

  const handleSaveToneVoice = async () => {
    if (!orgId) return;

    setIsSavingToneVoice(true);
    try {
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            tone_and_voice: voiceStyle,
            avoid_phrases: avoidPhrases,
            preferred_phrases: preferredPhrases,
            formality_level: formalityLevel,
            emoji_usage: emojiUsage,
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        console.log("Tone and voice saved successfully");
        setToastMessage("Tone and voice saved successfully");
        setShowToast(true);

        // Log changes to summary_logs
        try {
          // Log voice style changes if it was modified
          if (voiceStyle !== previousVoiceStyle) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "tone_and_voice",
                previous_value: previousVoiceStyle,
                new_value: voiceStyle,
                user_email: email,
              }),
            });
            setPreviousVoiceStyle(voiceStyle);
          }

          // Log avoid phrases changes if it was modified
          if (avoidPhrases !== previousAvoidPhrases) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "avoid_phrases",
                previous_value: previousAvoidPhrases,
                new_value: avoidPhrases,
                user_email: email,
              }),
            });
            setPreviousAvoidPhrases(avoidPhrases);
          }

          // Log preferred phrases changes if it was modified
          if (preferredPhrases !== previousPreferredPhrases) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "preferred_phrases",
                previous_value: previousPreferredPhrases,
                new_value: preferredPhrases,
                user_email: email,
              }),
            });
            setPreviousPreferredPhrases(preferredPhrases);
          }

          // Log formality level changes if it was modified
          if (formalityLevel !== previousFormalityLevel) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "formality_level",
                previous_value: previousFormalityLevel,
                new_value: formalityLevel,
                user_email: email,
              }),
            });
            setPreviousFormalityLevel(formalityLevel);
          }

          // Log emoji usage changes if it was modified
          if (emojiUsage !== previousEmojiUsage) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "emoji_usage",
                previous_value: previousEmojiUsage,
                new_value: emojiUsage,
                user_email: email,
              }),
            });
            setPreviousEmojiUsage(emojiUsage);
          }
        } catch (logError) {
          console.error("Error logging changes:", logError);
          // Don't show error to user for logging failures
        }

        // Refresh completeness and logs after saving
        fetchCompleteness();
        fetchChangeLogs();
      } else {
        console.error("Failed to save tone and voice:", result.message);
        setToastMessage("Failed to save tone and voice");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving tone and voice:", error);
      setToastMessage("An error occurred while saving. Please try again.");
      setShowToast(true);
    } finally {
      setIsSavingToneVoice(false);
    }
  };

  const handleSaveChannels = async () => {
    if (!orgId) return;

    setIsSavingChannels(true);
    try {
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            website_url: website,
            social_links: {
              discord: discord,
              telegram: telegram,
              x: twitter,
              linkedin: linkedin,
            },
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        console.log("Channels and links saved successfully");
        setToastMessage("Channels and links saved successfully");
        setShowToast(true);

        // Log changes to summary_logs
        try {
          // Log website changes if it was modified
          if (website !== previousWebsite) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "website_url",
                previous_value: previousWebsite,
                new_value: website,
                user_email: email,
              }),
            });
            setPreviousWebsite(website);
          }

          // Log discord changes if it was modified
          if (discord !== previousDiscord) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "discord",
                previous_value: previousDiscord,
                new_value: discord,
                user_email: email,
              }),
            });
            setPreviousDiscord(discord);
          }

          // Log telegram changes if it was modified
          if (telegram !== previousTelegram) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "telegram",
                previous_value: previousTelegram,
                new_value: telegram,
                user_email: email,
              }),
            });
            setPreviousTelegram(telegram);
          }

          // Log twitter changes if it was modified
          if (twitter !== previousTwitter) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "x",
                previous_value: previousTwitter,
                new_value: twitter,
                user_email: email,
              }),
            });
            setPreviousTwitter(twitter);
          }

          // Log linkedin changes if it was modified
          if (linkedin !== previousLinkedin) {
            await fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify({
                section: "linkedin",
                previous_value: previousLinkedin,
                new_value: linkedin,
                user_email: email,
              }),
            });
            setPreviousLinkedin(linkedin);
          }
        } catch (logError) {
          console.error("Error logging changes:", logError);
          // Don't show error to user for logging failures
        }

        // Refresh completeness and logs after saving
        fetchCompleteness();
        fetchChangeLogs();
      } else {
        console.error("Failed to save channels and links:", result.message);
        setToastMessage("Failed to save channels and links");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving channels and links:", error);
      setToastMessage("An error occurred while saving. Please try again.");
      setShowToast(true);
    } finally {
      setIsSavingChannels(false);
    }
  };

  const handleSaveKeywords = async () => {
    if (!orgId || !email) {
      setToastMessage("Authentication error - please refresh and try again");
      setShowToast(true);
      return;
    }

    setIsSavingKeywords(true);

    try {
      // Save keywords to database
      const response = await fetch(
        `/api/memory/brand_summary?organization_id=${orgId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            strategic_keywords_seo: {
              Primary_keywords: coreKeywords,
              Content_keywords: topicPreferences,
              avoid_keywords: avoidKeywords,
            },
          }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setToastMessage("Keywords and topics saved successfully");
        setShowToast(true);

        // Log changes for change log
        await Promise.all([
          // Log core keywords if changed
          coreKeywords !== previousCoreKeywords &&
            fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                section: "primary_keywords",
                previous_value: previousCoreKeywords,
                new_value: coreKeywords,
                user_email: email,
              }),
            }).then(() => setPreviousCoreKeywords(coreKeywords)),

          // Log avoid keywords if changed
          avoidKeywords !== previousAvoidKeywords &&
            fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                section: "avoid_keywords",
                previous_value: previousAvoidKeywords,
                new_value: avoidKeywords,
                user_email: email,
              }),
            }).then(() => setPreviousAvoidKeywords(avoidKeywords)),

          // Log topic preferences if changed
          topicPreferences !== previousTopicPreferences &&
            fetch(`/api/memory/summary_logs?organization_id=${orgId}`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                section: "content_keywords",
                previous_value: previousTopicPreferences,
                new_value: topicPreferences,
                user_email: email,
              }),
            }).then(() => setPreviousTopicPreferences(topicPreferences)),
        ]);

        fetchCompleteness();
        fetchChangeLogs();
      } else {
        setToastMessage("Failed to save keywords and topics");
        setShowToast(true);
      }
    } catch (error) {
      console.error("Error saving keywords:", error);
      setToastMessage("An error occurred while saving");
      setShowToast(true);
    } finally {
      setIsSavingKeywords(false);
    }
  };

  // Fetch functions
  const fetchDocuments = async () => {
    if (!orgId) return;

    try {
      const response = await fetch(
        `/api/memory/brand_documents?organization_id=${orgId}`
      );
      const result = await response.json();

      if (result.success && result.data) {
        setDocuments(result.data);
      } else {
        setDocuments([]);
      }
    } catch (error) {
      console.error("Error fetching documents:", error);
      setDocuments([]);
    }
  };

  const fetchCompleteness = async () => {
    if (!orgId) return;

    try {
      const response = await fetch(
        `/api/memory/completeness?organization_id=${orgId}`
      );
      const result = await response.json();

      if (result.success && result.data) {
        setCompletenessPercentage(result.data.completeness);
      } else {
        setCompletenessPercentage(0);
      }
    } catch (error) {
      console.error("Error fetching completeness:", error);
      setCompletenessPercentage(0);
    }
  };

  const fetchChangeLogs = async () => {
    if (!orgId) return;

    setIsLoadingLogs(true);
    try {
      const response = await fetch(
        `/api/memory/summary_logs?organization_id=${orgId}`
      );
      const result = await response.json();

      if (result.success && result.data) {
        const logsWithDates = result.data.map((log: any) => ({
          ...log,
          timestamp: new Date(log.timestamp),
        }));
        setChangeLog(logsWithDates);
      } else {
        setChangeLog([]);
      }
    } catch (error) {
      console.error("Error fetching change logs:", error);
      setChangeLog([]);
    } finally {
      setIsLoadingLogs(false);
    }
  };

  const fetchBrandSummary = async () => {
    if (orgId) {
      try {
        const response = await fetch(
          `/api/memory/brand_summary?organization_id=${orgId}`
        );
        const result = await response.json();

        if (result.success && result.data) {
          const brandData = result.data;

          const missionValue =
            brandData.brand_core_and_vision?.mission_statement || "";
          const visionValue =
            brandData.brand_core_and_vision?.vision_statement || "";
          setMissionStatement(missionValue);
          setVision(visionValue);
          setPreviousMissionStatement(missionValue);
          setPreviousVision(visionValue);

          setCompanyName(brandData.organization_name || "");

          const websiteValue = brandData.metadata?.website_url || "";
          setWebsite(websiteValue);
          setPreviousWebsite(websiteValue);

          if (brandData.metadata?.social_links) {
            const socialLinks = brandData.metadata.social_links;
            const discordValue = socialLinks.discord || "";
            const telegramValue = socialLinks.telegram || "";
            const twitterValue = socialLinks.x || "";
            const linkedinValue = socialLinks.linkedin || "";

            setDiscord(discordValue);
            setTelegram(telegramValue);
            setTwitter(twitterValue);
            setLinkedin(linkedinValue);

            setPreviousDiscord(discordValue);
            setPreviousTelegram(telegramValue);
            setPreviousTwitter(twitterValue);
            setPreviousLinkedin(linkedinValue);
          }

          const brandIdentity =
            brandData.brand_identity_and_communication || {};
          const voiceStyleValue = brandIdentity.tone_and_voice || "";
          const avoidPhrasesValue = brandIdentity.avoid_phrases || "";
          const preferredPhrasesValue = brandIdentity.preferred_phrases || "";
          const formalityLevelValue = brandIdentity.formality_level || "";
          const emojiUsageValue = brandIdentity.emoji_usage || "";

          setVoiceStyle(voiceStyleValue);
          setAvoidPhrases(avoidPhrasesValue);
          setPreferredPhrases(preferredPhrasesValue);
          setFormalityLevel(formalityLevelValue);
          setEmojiUsage(emojiUsageValue);

          setPreviousVoiceStyle(voiceStyleValue);
          setPreviousAvoidPhrases(avoidPhrasesValue);
          setPreviousPreferredPhrases(preferredPhrasesValue);
          setPreviousFormalityLevel(formalityLevelValue);
          setPreviousEmojiUsage(emojiUsageValue);

          const strategicKeywords = brandData.strategic_keywords_seo;
          if (strategicKeywords) {
            const coreKeywordsValue = strategicKeywords.Primary_keywords || "";
            const topicPreferencesValue =
              strategicKeywords.Content_keywords || "";
            const avoidKeywordsValue = strategicKeywords.avoid_keywords || "";

            setCoreKeywords(coreKeywordsValue);
            setTopicPreferences(topicPreferencesValue);
            setAvoidKeywords(avoidKeywordsValue);

            setPreviousCoreKeywords(coreKeywordsValue);
            setPreviousTopicPreferences(topicPreferencesValue);
            setPreviousAvoidKeywords(avoidKeywordsValue);
          }

          if (
            brandData.customer_profiles &&
            brandData.customer_profiles.length > 0
          ) {
            const profiles = brandData.customer_profiles.map(
              (profile: any, index: number) => ({
                id: profile.id || (index + 1).toString(),
                name: profile.name || "",
                description: profile.description || "",
                keyNeeds: profile.key_needs || "",
                preferredContent: profile.preferred_content || "",
              })
            );
            setCustomerProfiles(profiles);
          } else {
            setCustomerProfiles([]);
          }

          setRawSummary(brandData.summary || "");
        } else {
          const memory = await getMemory(user?.publicMetadata.gId as string);
          if (memory && memory.length > 0) {
            const brandData = memory[0];

            const summary = brandData.summary;
            setRawSummary(summary);

            const missionMatch = summary.match(
              /(?:\*\*Mission Statement:\*\*|#### Mission Statement:)\s*(?:\n)?(?:-\s*\*\*Inferred Mission Statement:\*\*\s*)?([\s\S]*?)(?=\n\n|#### |### |\*\*|$)/
            );
            if (missionMatch) {
              let mission = missionMatch[1].trim();
              mission = mission.replace(/^["']|["']$/g, "");
              setMissionStatement(mission);
              setPreviousMissionStatement(mission);
            }

            const visionMatch = summary.match(
              /(?:\*\*Vision Statement:\*\*|#### Vision Statement:)\s*(?:\n)?(?:-\s*\*\*Inferred Vision Statement:\*\*\s*)?([\s\S]*?)(?=\n\n|#### |### |\*\*|$)/
            );
            if (visionMatch) {
              let vision = visionMatch[1].trim();
              vision = vision.replace(/^["']|["']$/g, "");
              setVision(vision);
              setPreviousVision(vision);
            }

            setCompanyName(brandData.organization_name || "");

            const websiteValue = brandData.metadata?.website_url || "";
            setWebsite(websiteValue);
            setPreviousWebsite(websiteValue);

            if (brandData.metadata?.social_links) {
              const socialLinks = brandData.metadata.social_links;
              const discordValue = socialLinks.discord || "";
              const telegramValue = socialLinks.telegram || "";
              const twitterValue = socialLinks.x || "";
              const linkedinValue = socialLinks.linkedin || "";

              setDiscord(discordValue);
              setTelegram(telegramValue);
              setTwitter(twitterValue);
              setLinkedin(linkedinValue);

              setPreviousDiscord(discordValue);
              setPreviousTelegram(telegramValue);
              setPreviousTwitter(twitterValue);
              setPreviousLinkedin(linkedinValue);
            }
          }
        }
      } catch (error) {
        console.error("Failed to fetch brand summary:", error);
      }
    }
  };

  const getActionBadge = (action: string) => {
    switch (action.toLowerCase()) {
      case "updated":
      case "edited":
        return "bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200";
      case "added":
        return "bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200";
      case "removed":
        return "bg-red-100 text-red-500 dark:bg-red-600 dark:text-red-200";
      case "deleted":
        return "bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200";
      case "uploaded":
        return "bg-purple-100 text-orange-800 dark:bg-orange-900 dark:text-orange-200";
      case "ai_generated":
        return "bg-purple-100 text-purple-800 dark:bg-purple-900 dark:text-purple-200";
      default:
        return "bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200";
    }
  };

  // Effects
  useEffect(() => {
    fetchBrandSummary();
    fetchDocuments();
    fetchCompleteness();
    fetchChangeLogs();
  }, [orgId, user]);

  useEffect(() => {
    if (user?.primaryEmailAddress?.emailAddress) {
      setEmail(user.primaryEmailAddress.emailAddress);
    } else if (user?.emailAddresses?.[0]?.emailAddress) {
      setEmail(user.emailAddresses[0].emailAddress);
    }
  }, [user]);

  useEffect(() => {
    if (showToast) {
      const timer = setTimeout(() => {
        setShowToast(false);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [showToast]);

  return (
    <TooltipProvider>
      <div className="flex flex-col h-full w-full max-w-5xl mx-auto py-6 space-y-8 ">
        {/* Enhanced Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-3">
                <p className="text-muted-foreground">
                  Manage your AI's knowledge base and brand information
                </p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Button
              onClick={handleUpdateAndReanalyze}
              disabled={isAnalyzing}
              className="bg-primary hover:bg-primary/90 transition-all hover:scale-105"
            >
              <RefreshCw
                className={`h-4 w-4 mr-2 ${isAnalyzing ? "animate-spin" : ""}`}
              />
              {isAnalyzing ? "Analyzing..." : "Update & Re-analyze"}
            </Button>
          </div>
        </div>

{/* Header Cards */}
<MemoryHeaderCards 
  customerProfiles={customerProfiles}
  documents={documents}
  website={website}
  discord={discord}
  telegram={telegram}
  twitter={twitter}
  linkedin={linkedin}
  completenessPercentage={completenessPercentage}
/>

        {/* Enhanced Tabs */}
        <Tabs defaultValue="brand-core" className="flex-1">
          <TabsList className="flex  mb-4 w-full min-h-[20px] bg-[#191A1A] backdrop-blur-sm border  rounded-xl p-1 shadow-lg gap-1">
            <TabsTrigger value="brand-core" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Brand Core
            </TabsTrigger>
            <TabsTrigger value="tone-voice" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Tone & Voice
            </TabsTrigger>
            <TabsTrigger value="customer-profiles" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Customers
            </TabsTrigger>
            <TabsTrigger value="channels" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Channels
            </TabsTrigger>
            <TabsTrigger value="documents" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Documents
            </TabsTrigger>
            <TabsTrigger value="keywords" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Keywords
            </TabsTrigger>
            <TabsTrigger value="summary" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              AI Summary
            </TabsTrigger>
            <TabsTrigger value="changelog" className="flex items-center justify-center h-full w-full rounded-md px-4  text-sm font-medium transition-all duration-200 data-[state=active]:bg-[#3241C6]/15 data-[state=active]:border-[#3241C6]/20 data-[state=active]:text-white text-[#FAFAFA] hover:text-white hover:bg-slate-700/20">
              Change Log
            </TabsTrigger>
          </TabsList>

          <TabsContent value="brand-core">
  <BrandCore
    companyName={companyName}
    missionStatement={missionStatement}
    vision={vision}
    isSavingBrandCore={isSavingBrandCore}
    isAnalyzing={isAnalyzing} // Add this
    setMissionStatement={setMissionStatement}
    setVision={setVision}
    handleSaveBrandCore={handleSaveBrandCore}
  />
</TabsContent>

<TabsContent value="tone-voice">
  <ToneVoice
    voiceStyle={voiceStyle}
    avoidPhrases={avoidPhrases}
    preferredPhrases={preferredPhrases}
    formalityLevel={formalityLevel}
    emojiUsage={emojiUsage}
    isSavingToneVoice={isSavingToneVoice}
    isAnalyzing={isAnalyzing} // Add this
    setVoiceStyle={setVoiceStyle}
    setAvoidPhrases={setAvoidPhrases}
    setPreferredPhrases={setPreferredPhrases}
    setFormalityLevel={setFormalityLevel}
    setEmojiUsage={setEmojiUsage}
    handleSaveToneVoice={handleSaveToneVoice}
  />
</TabsContent>

<TabsContent value="customer-profiles">
  <CustomerProfiles
    customerProfiles={customerProfiles}
    isAnalyzing={isAnalyzing} // Add this
    handleAddProfile={handleAddProfile}
    handleEditProfile={handleEditProfile}
    handleDeleteProfile={handleDeleteProfile}
  />
</TabsContent>

<TabsContent value="channels">
  <Channels
    website={website}
    discord={discord}
    telegram={telegram}
    twitter={twitter}
    linkedin={linkedin}
    isSavingChannels={isSavingChannels}
    isAnalyzing={isAnalyzing} // Add this
    setWebsite={setWebsite}
    setDiscord={setDiscord}
    setTelegram={setTelegram}
    setTwitter={setTwitter}
    setLinkedin={setLinkedin}
    handleSaveChannels={handleSaveChannels}
  />
</TabsContent>

<TabsContent value="documents">
  <Documents
    documents={documents}
    uploading={uploading}
    uploadingFiles={uploadingFiles}
    dragActive={dragActive}
    isAnalyzing={isAnalyzing} // Add this
    handleDrag={handleDrag}
    handleDrop={handleDrop}
    handleInputFileUpload={handleInputFileUpload}
    removeFile={removeFile}
    formatFileSize={formatFileSize}
  />
</TabsContent>

<TabsContent value="keywords">
  <Keywords
    coreKeywords={coreKeywords}
    avoidKeywords={avoidKeywords}
    topicPreferences={topicPreferences}
    isSavingKeywords={isSavingKeywords}
    isAnalyzing={isAnalyzing} // Add this
    setCoreKeywords={setCoreKeywords}
    setAvoidKeywords={setAvoidKeywords}
    setTopicPreferences={setTopicPreferences}
    handleSaveKeywords={handleSaveKeywords}
  />
</TabsContent>

          <TabsContent value="summary">
            <AISummary rawSummary={rawSummary} />
          </TabsContent>

          <TabsContent value="changelog">
  <ChangeLog
    changeLog={changeLog}
    isLoadingLogs={isLoadingLogs}
    isAnalyzing={isAnalyzing} // Add this
    fetchChangeLogs={fetchChangeLogs}
    getActionBadge={getActionBadge}
  />
</TabsContent>
        </Tabs>

        {/* Customer Profile Dialog */}
        <CustomerProfileDialog
          isProfileDialogOpen={isProfileDialogOpen}
          setIsProfileDialogOpen={setIsProfileDialogOpen}
          editingProfile={editingProfile}
          profileForm={profileForm}
          setProfileForm={setProfileForm}
          handleSaveProfile={handleSaveProfile}
        />
      </div>

      {/* Toast Notification */}
      {showToast && (
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 z-50 animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
          <div className="text-green-600 bg-black font-satoshi px-6 py-3 rounded-lg shadow-lg flex items-center gap-2">
            <CheckCircle className="h-5 w-5" />
            <span className="font-medium">{toastMessage}</span>
          </div>
        </div>
      )}
    </TooltipProvider>
  );
}
