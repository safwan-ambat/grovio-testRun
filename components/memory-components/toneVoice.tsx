// components/memory/ToneVoice.tsx
"use client";

import React, { useState } from "react";
import { MessageSquare, Save, Sparkles, Edit, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";

interface ToneVoiceProps {
  voiceStyle: string;
  avoidPhrases: string;
  preferredPhrases: string;
  formalityLevel: string;
  emojiUsage: string;
  isSavingToneVoice: boolean;
  isAnalyzing: boolean; // Add this
  setVoiceStyle: (value: string) => void;
  setAvoidPhrases: (value: string) => void;
  setPreferredPhrases: (value: string) => void;
  setFormalityLevel: (value: string) => void;
  setEmojiUsage: (value: string) => void;
  handleSaveToneVoice: () => Promise<void>;
}

export default function ToneVoice({
  voiceStyle,
  avoidPhrases,
  preferredPhrases,
  formalityLevel,
  emojiUsage,
  isSavingToneVoice,
  isAnalyzing, // Add this
  setVoiceStyle,
  setAvoidPhrases,
  setPreferredPhrases,
  setFormalityLevel,
  setEmojiUsage,
  handleSaveToneVoice,
}: ToneVoiceProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [originalValues, setOriginalValues] = useState({
    voiceStyle,
    avoidPhrases,
    preferredPhrases,
    formalityLevel,
    emojiUsage,
  });

  const handleEdit = () => {
    setOriginalValues({
      voiceStyle,
      avoidPhrases,
      preferredPhrases,
      formalityLevel,
      emojiUsage,
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setVoiceStyle(originalValues.voiceStyle);
    setAvoidPhrases(originalValues.avoidPhrases);
    setPreferredPhrases(originalValues.preferredPhrases);
    setFormalityLevel(originalValues.formalityLevel);
    setEmojiUsage(originalValues.emojiUsage);
    setIsEditing(false);
  };

  const handleSave = async () => {
    await handleSaveToneVoice();
    setIsEditing(false);
  };

  // Saved content display component with subtle gradients
  const SavedContentDisplay = ({ content, placeholder, className = "" }: { content: string, placeholder: string, className?: string }) => (
    <div className="relative group">
      {content.trim() ? (
        <div className={`min-h-[44px] p-3 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden ${className}`}>
          {/* Subtle gradients */}
          <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
          
          <div className="flex items-center gap-3 relative z-10">
            <div className="flex-1">
              <p className="text-[14px] leading-relaxed text-white/90 whitespace-pre-wrap">
                {content}
              </p>
            </div>
          </div>

          {/* Bottom gradient border */}
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
        </div>
      ) : (
        <div className={`min-h-[44px] p-3 rounded-lg border-2 border-dashed flex items-center justify-center ${className}`}>
          <div className="text-center">
            <p className="text-muted-foreground text-sm">{placeholder}</p>
          </div>
        </div>
      )}
    </div>
  );

  // Saved textarea display component
  const SavedTextareaDisplay = ({ content, placeholder, className = "" }: { content: string, placeholder: string, className?: string }) => (
    <div className="relative group">
      {content.trim() ? (
        <div className={`min-h-[100px] p-4 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden ${className}`}>
          {/* Subtle gradients */}
          <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
          
          <div className="flex items-start gap-3 relative z-10">
            <div className="flex-1">
              <p className="text-[14px] leading-relaxed text-white/90 whitespace-pre-wrap">
                {content}
              </p>
            </div>
          </div>

          {/* Bottom gradient border */}
          <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
        </div>
      ) : (
        <div className={`min-h-[100px] p-4 rounded-lg border-2 border-dashed flex items-center justify-center ${className}`}>
          <div className="text-center">
            <p className="text-muted-foreground text-sm">{placeholder}</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 ">
      <Card className="relative overflow-hidden p-0 m-0">
        <CardHeader className=" p-5 pb-6 ">
          <div className="flex items-center gap-3 ">
            <div className="p-2  bg-[#2D2F2F] rounded-xl text-white ">
              <img src="/images/vioIcons/chat.svg" className="h-8 w-8" />
            </div>
            <div>
              <CardTitle className="text-xl">Tone & Voice</CardTitle>
              <CardDescription className="text-base">
                Define how your brand communicates
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 px-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="voice-style" className="text-sm font-semibold">
                Voice Style
              </Label>
              {!isEditing ? (
                <SavedContentDisplay 
                  content={voiceStyle} 
                  placeholder="e.g., Professional yet approachable"
                />
              ) : (
                <Input
                  id="voice-style"
                  value={voiceStyle}
                  onChange={(e) => setVoiceStyle(e.target.value)}
                  placeholder="e.g., Professional yet approachable"
                  className="h-11"
                />
              )}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold">Voice Analysis</Label>
              <div className="flex items-center gap-3 h-11 px-3 bg-blue-50 dark:bg-blue-950/20 rounded-md border border-blue-200 dark:border-blue-800">
                <Sparkles className="h-5 w-5 text-blue-600" />
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                  AI Optimized
                </span>
                <Progress value={87} className="flex-1 h-2" />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="border-none  ">
              <div className="space-y-3">
                <Label
                  htmlFor="avoid-phrases"
                  className="text-sm font-semibold text-[#B4413C]"
                >
                  Avoid Phrases
                </Label>
                {!isEditing ? (
                  <SavedTextareaDisplay 
                    content={avoidPhrases} 
                    placeholder="Phrases to avoid (comma-separated)"
                  />
                ) : (
                  <Textarea
                    id="avoid-phrases"
                    value={avoidPhrases}
                    onChange={(e) => setAvoidPhrases(e.target.value)}
                    placeholder="Phrases to avoid (comma-separated)"
                    className="min-h-[100px] !outline-none !ring-0"
                  />
                )}
              </div>
            </Card>

            <Card className="border-none  ">
              <div className="space-y-3">
                <Label
                  htmlFor="preferred-phrases"
                  className="text-sm font-semibold text-green-600"
                >
                  Preferred Phrases
                </Label>
                {!isEditing ? (
                  <SavedTextareaDisplay 
                    content={preferredPhrases} 
                    placeholder="Preferred phrases (comma-separated)"
                  />
                ) : (
                  <Textarea
                    id="preferred-phrases"
                    value={preferredPhrases}
                    onChange={(e) => setPreferredPhrases(e.target.value)}
                    placeholder="Preferred phrases (comma-separated)"
                    className="min-h-[100px] !outline-none !ring-0"
                  />
                )}
              </div>
            </Card>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="space-y-2 ">
              <Label htmlFor="formality" className="text-sm font-semibold">
                Formality Level
              </Label>
              {!isEditing ? (
                <SavedContentDisplay 
                  content={formalityLevel} 
                  placeholder="Select formality level"
                />
              ) : (
                <Select 
                  value={formalityLevel} 
                  onValueChange={setFormalityLevel}
                >
                  <SelectTrigger className="h-11 !outline-none !ring-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#191A1A]">
                    <SelectItem className="text-white" value="very-formal">Very Formal</SelectItem>
                    <SelectItem className="text-white" value="formal">Formal</SelectItem>
                    <SelectItem className="text-white" value="semi-formal">Semi-Formal</SelectItem>
                    <SelectItem className="text-white" value="casual">Casual</SelectItem>
                    <SelectItem className="text-white" value="very-casual">Very Casual</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
            <div className="space-y-2">
              <Label htmlFor="emoji-usage" className="text-sm font-semibold">
                Emoji Usage
              </Label>
              {!isEditing ? (
                <SavedContentDisplay 
                  content={emojiUsage} 
                  placeholder="Select emoji usage"
                />
              ) : (
                <Select 
                  value={emojiUsage} 
                  onValueChange={setEmojiUsage}
                >
                  <SelectTrigger className="h-11 !outline-none !ring-0">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="bg-[#191A1A]">
                    <SelectItem className="text-white" value="none">None</SelectItem>
                    <SelectItem className="text-white" value="minimal">Minimal</SelectItem>
                    <SelectItem className="text-white" value="moderate">Moderate</SelectItem>
                    <SelectItem className="text-white" value="frequent">Frequent</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end gap-3">
            {!isEditing ? (
            <Button 
            onClick={handleEdit} 
            className="px-6"
            disabled={isAnalyzing} // Add this
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit
          </Button>
            ) : (
              <>
                <Button 
                  onClick={handleCancel} 
                  variant="outline" 
                  className="px-6"
                  disabled={isSavingToneVoice}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={isSavingToneVoice} 
                  className="px-8 bg-primary hover:bg-primary/90"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSavingToneVoice ? "Saving..." : "Save Changes"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}