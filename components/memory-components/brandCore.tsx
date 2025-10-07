// components/memory/BrandCore.tsx
"use client";

import React, { useState } from "react";
import { Building2, Save, CheckCircle, Edit, X, Target, Eye } from "lucide-react";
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
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";

interface BrandCoreProps {
  companyName: string;
  missionStatement: string;
  vision: string;
  isSavingBrandCore: boolean;
  isAnalyzing: boolean; // Add this
  setMissionStatement: (value: string) => void;
  setVision: (value: string) => void;
  handleSaveBrandCore: () => Promise<void>;
}

export default function BrandCore({
  companyName,
  missionStatement,
  vision,
  isSavingBrandCore,
  isAnalyzing, // Add this
  setMissionStatement,
  setVision,
  handleSaveBrandCore,
}: BrandCoreProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [originalMission, setOriginalMission] = useState(missionStatement);
  const [originalVision, setOriginalVision] = useState(vision);

  const handleEdit = () => {
    setOriginalMission(missionStatement);
    setOriginalVision(vision);
    setIsEditing(true);
  };

  const handleCancel = () => {
    setMissionStatement(originalMission);
    setVision(originalVision);
    setIsEditing(false);
  };

  const handleSave = async () => {
    await handleSaveBrandCore();
    setIsEditing(false);
  };

  const completionPercentage = () => {
    let filled = 0;
    if (missionStatement.trim()) filled++;
    if (vision.trim()) filled++;
    return Math.round((filled / 2) * 100);
  };

  // saved card 
 // Updated SavedContentDisplay component to match the exact Linear card design
const SavedContentDisplay = ({ content, placeholder, icon }: { content: string, placeholder: string, icon: string }) => (
  <div className="relative group">
    {content.trim() ? (
      <div className="min-h-[160px] p-5 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden">
        {/* Subtle gradients */}
        <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
        
        <div className="flex items-start gap-3 relative z-10">
    
          <div className="flex-1">
            <p className="text-[14px] leading-relaxed text-white/90 whitespace-pre-wrap ">
              {content}
            </p>
          </div>
        </div>

        {/* Bottom gradient border */}
        <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
      </div>
    ) : (
      <div className="min-h-[160px] p-4 rounded-lg border-2 border-dashed flex items-center justify-center">
        <div className="text-center">
          <img src={`/images/general/${icon}.svg`} className="h-8 w-8 mx-auto mb-2 opacity-50" />
          <p className="text-muted-foreground text-sm">{placeholder}</p>
          <p className="text-xs text-muted-foreground mt-1">Click Edit to add content</p>
        </div>
      </div>
    )}
  </div>
);

  return (
    <div className="max-w-5xl mx-auto">
      <Card className="border shadow-lg overflow-hidden">
        {/* Header */}
        <CardHeader className=" m-0 p-5 pb-1">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div className="p-2 bg-gradient-to-br bg-[#2D2F2F] rounded-xl text-white shadow-l">
                <img
                  src="/images/general/company.svg"
                  className="h-8 w-8"
                  alt="Company"
                />
              </div>
              <div>
                <CardTitle className="text-xl">
                  Brand Foundation
                </CardTitle>
                <CardDescription className="text-base">
                  Define your company's core identity and strategic direction
                </CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="px-4 py-2 bg-green-50 border-green-200 text-green-700 dark:bg-green-950/50 dark:border-green-800 dark:text-green-300">
              <CheckCircle className="h-4 w-4 mr-2" />
              {completionPercentage()}% Complete
            </Badge>
          </div>
        </CardHeader>

        <CardContent className="p-5">
          {/* Company Section */}
          <div className="mb-8">
            <Label className="text-sm font-semibold text-muted-foreground uppercase tracking-wider mb-3 block">
              Organization
            </Label>
            <div className="flex items-center gap-4 p-6 rounded-xl border">
              <div className="p-3 shadow-sm">
                <img
                  src="/images/general/company.svg"
                  className="h-8 w-8"
                  alt="Company"
                />
              </div>
              <div>
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">
                  {companyName || "Your Company Name"}
                </h2>
                <p className="text-muted-foreground mt-1">Primary Organization</p>
              </div>
            </div>
          </div>

          <Separator className="my-8" />

          {/* Mission & Vision Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Mission Statement */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-[#191A1A] rounded-lg">
                  <img src="/images/general/target.svg" className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Mission Statement</h3>
                  <p className="text-sm text-muted-foreground">Your organization's core purpose</p>
                </div>
              </div>
              
              {!isEditing ? (
                <SavedContentDisplay 
                  content={missionStatement} 
                  placeholder="Define your mission statement"
                  icon="target"
                />
              ) : (
                <div className="relative">
                  <Textarea
                    value={missionStatement}
                    onChange={(e) => setMissionStatement(e.target.value)}
                    className="min-h-[160px] resize-none bg-white dark:bg-[#191A1A] p-4 text-base leading-relaxed border transition-all duration-200"
                    placeholder="Enter your mission statement..."
                  />
                  <div className="absolute bottom-2 right-3 text-xs text-muted-foreground">
                    {missionStatement.length}/500
                  </div>
                </div>
              )}
            </div>

            {/* Vision Statement */}
            <div className="space-y-4">
              <div className="flex items-center gap-3 mb-4">
                <div className="p-2 bg-[#191A1A] rounded-lg">
                  <img src="/images/general/vision.svg" className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Vision Statement</h3>
                  <p className="text-sm text-muted-foreground">Your aspirational future goals</p>
                </div>
              </div>
              
              {!isEditing ? (
                <SavedContentDisplay 
                  content={vision} 
                  placeholder="Define your vision statement"
                  icon="vision"
                />
              ) : (
                <div className="relative">
                  <Textarea
                    value={vision}
                    onChange={(e) => setVision(e.target.value)}
                    className="min-h-[160px] resize-none bg-white dark:bg-[#191A1A] p-4 text-base leading-relaxed  transition-all duration-200"
                    placeholder="Enter your vision statement..."
                  />
                  <div className="absolute bottom-2 right-3 text-xs text-muted-foreground">
                    {vision.length}/500
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <Separator className="my-8" />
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
                  disabled={isSavingBrandCore}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={isSavingBrandCore} 
                  className="px-8"
                >
                  {isSavingBrandCore ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Saving...
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      Save Changes
                    </>
                  )}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}