// components/memory/Keywords.tsx
"use client";

import React, { useState } from "react";
import { Hash, Save, Edit, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface KeywordsProps {
  coreKeywords: string;
  avoidKeywords: string;
  topicPreferences: string;
  isSavingKeywords: boolean;
  isAnalyzing: boolean; // Add this
  setCoreKeywords: (value: string) => void;
  setAvoidKeywords: (value: string) => void;
  setTopicPreferences: (value: string) => void;
  handleSaveKeywords: () => Promise<void>;
}

export default function Keywords({
  coreKeywords,
  avoidKeywords,
  topicPreferences,
  isSavingKeywords,
  isAnalyzing, // Add this
  setCoreKeywords,
  setAvoidKeywords,
  setTopicPreferences,
  handleSaveKeywords,
}: KeywordsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [originalValues, setOriginalValues] = useState({
    coreKeywords,
    avoidKeywords,
    topicPreferences,
  });

  // Debug log to verify component renders
  console.log('🎯 Keywords component rendered');

  const handleEdit = () => {
    setOriginalValues({
      coreKeywords,
      avoidKeywords,
      topicPreferences,
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setCoreKeywords(originalValues.coreKeywords);
    setAvoidKeywords(originalValues.avoidKeywords);
    setTopicPreferences(originalValues.topicPreferences);
    setIsEditing(false);
  };

  const handleSave = async () => {
    console.log('🎯 Keywords save button clicked!');
    await handleSaveKeywords();
    setIsEditing(false);
  };

  // Saved textarea display component with subtle gradients
  const SavedTextareaDisplay = ({ content, placeholder }: { content: string, placeholder: string }) => (
    <div className="relative group">
      {content.trim() ? (
        <div className="min-h-[100px] p-4 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden">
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
        <div className="min-h-[100px] p-4 rounded-lg border-2 border-dashed flex items-center justify-center">
          <div className="text-center">
            <p className="text-muted-foreground text-sm">{placeholder}</p>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="space-y-6 ">
      <Card className="relative overflow-hidden  ">
        <CardHeader className="pb-6 p-5 ">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#2D2F2F] rounded-lg">
              <img src="/images/general/keyword.svg" className="h-8 w-8" />
            </div>
            <div>
              <CardTitle className="text-xl">Keywords & Topics</CardTitle>
              <CardDescription className="text-base">
                Define your content focus and SEO strategy
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-4 px-5 ">
          <Card className="p-4">
            <div className="space-y-3">
              <Label
                htmlFor="core-keywords"
                className="text-sm font-semibold text-green-500/90"
              >
                Core Keywords
              </Label>
              {!isEditing ? (
                <SavedTextareaDisplay 
                  content={coreKeywords} 
                  placeholder="Enter core keywords (comma-separated)"
                />
              ) : (
                <Textarea
                  id="core-keywords"
                  value={coreKeywords}
                  onChange={(e) => setCoreKeywords(e.target.value)}
                  placeholder="Enter core keywords (comma-separated)"
                  className="min-h-[100px]"
                />
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="space-y-3">
              <Label
                htmlFor="avoid-keywords"
                className="text-sm font-semibold text-red-500/90"
              >
                Avoid Keywords
              </Label>
              {!isEditing ? (
                <SavedTextareaDisplay 
                  content={avoidKeywords} 
                  placeholder="Keywords to avoid (comma-separated)"
                />
              ) : (
                <Textarea
                  id="avoid-keywords"
                  value={avoidKeywords}
                  onChange={(e) => setAvoidKeywords(e.target.value)}
                  placeholder="Keywords to avoid (comma-separated)"
                  className="min-h-[100px]"
                />
              )}
            </div>
          </Card>

          <Card className="p-4">
            <div className="space-y-3">
              <Label
                htmlFor="topic-preferences"
                className="text-sm font-semibold text-blue-400/90"
              >
                Topic Preferences
              </Label>
              {!isEditing ? (
                <SavedTextareaDisplay 
                  content={topicPreferences} 
                  placeholder="Preferred topics and themes (comma-separated)"
                />
              ) : (
                <Textarea
                  id="topic-preferences"
                  value={topicPreferences}
                  onChange={(e) => setTopicPreferences(e.target.value)}
                  placeholder="Preferred topics and themes (comma-separated)"
                  className="min-h-[100px]"
                />
              )}
            </div>
          </Card>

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
                  disabled={isSavingKeywords}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={isSavingKeywords} 
                  className="px-8"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSavingKeywords ? "Saving..." : "Save Changes"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}