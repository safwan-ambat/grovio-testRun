// components/memory/Channels.tsx
"use client";

import React, { useState, useEffect } from "react";
import { Globe, MessageSquare, Zap, Hash, Save, Edit, X } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

interface ChannelsProps {
  website: string;
  discord: string;
  telegram: string;
  twitter: string;
  linkedin: string;
  isSavingChannels: boolean;
  isAnalyzing: boolean; // Add this
  isInitialLoading?: boolean;
  setWebsite: (value: string) => void;
  setDiscord: (value: string) => void;
  setTelegram: (value: string) => void;
  setTwitter: (value: string) => void;
  setLinkedin: (value: string) => void;
  handleSaveChannels: () => Promise<void>;
}

export default function Channels({
  website,
  discord,
  telegram,
  twitter,
  linkedin,
  isSavingChannels,
  isAnalyzing, // Add this
  isInitialLoading = false,
  setWebsite,
  setDiscord,
  setTelegram,
  setTwitter,
  setLinkedin,
  handleSaveChannels,
}: ChannelsProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [originalValues, setOriginalValues] = useState({
    website,
    discord,
    telegram,
    twitter,
    linkedin,
  });

  // Track when initial loading is complete
  useEffect(() => {
    if (!isInitialLoading && !hasLoaded) {
      setHasLoaded(true);
    }
  }, [isInitialLoading, hasLoaded]);

  const handleEdit = () => {
    setOriginalValues({
      website,
      discord,
      telegram,
      twitter,
      linkedin,
    });
    setIsEditing(true);
  };

  const handleCancel = () => {
    setWebsite(originalValues.website);
    setDiscord(originalValues.discord);
    setTelegram(originalValues.telegram);
    setTwitter(originalValues.twitter);
    setLinkedin(originalValues.linkedin);
    setIsEditing(false);
  };

  const handleSave = async () => {
    await handleSaveChannels();
    setIsEditing(false);
  };

  // Saved content display component for inputs with subtle gradients
  const SavedContentDisplay = ({ content, placeholder }: { content: string, placeholder: string }) => {
    // Show placeholder only during initial loading, not after data has loaded
    const showPlaceholder = !hasLoaded && isInitialLoading;
    
    return (
      <div className="relative group">
        {content.trim() ? (
          <div className="min-h-[44px] p-3 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden">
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
        ) : showPlaceholder ? (
          <div className="min-h-[44px] p-3 rounded-lg border-2 border-dashed flex items-center justify-center">
            <div className="text-center">
              <p className="text-muted-foreground text-sm">{placeholder}</p>
            </div>
          </div>
        ) : (
          // Empty state after loading - just show empty styled container
          <div className="min-h-[44px] p-3 rounded-xl bg-[#191A1A]/100 shadow-sm backdrop-blur-sm relative overflow-hidden">
            <div className="absolute inset-0 rounded-xl bg-gradient-to-b from-white/[0.02] to-transparent pointer-events-none"></div>
            <div className="flex items-center gap-3 relative z-10">
              <div className="flex-1">
                <p className="text-[14px] leading-relaxed text-white/40">
                  Not set
                </p>
              </div>
            </div>
            <div className="absolute bottom-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent"></div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-6 ">
      <Card className="relative overflow-hidden">
        <CardHeader className=" p-5 pb-6">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-[#2D2F2F] rounded-lg">
              <img src="/images/general/connect.svg" className="h-8 w-8" />
            </div>
            <div>
              <CardTitle className="text-xl">Channels & Links</CardTitle>
              <CardDescription className="text-base">
                Manage your brand's online presence
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6 px-5">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <img src="/images/socials/website.svg" className="h-4 w-4" />
                  <Label
                    htmlFor="website"
                    className="text-sm font-semibold"
                  >
                    Website
                  </Label>
                </div>
                {!isEditing ? (
                  <SavedContentDisplay 
                    content={website} 
                    placeholder="https://your-website.com"
                  />
                ) : (
                  <Input
                    id="website"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                    placeholder="https://your-website.com"
                  />
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                <img src="/images/socials/discord.svg" className="h-4 w-4" />
                  <Label
                    htmlFor="discord"
                    className="text-sm font-semibold"
                  >
                    Discord
                  </Label>
                </div>
                {!isEditing ? (
                  <SavedContentDisplay 
                    content={discord} 
                    placeholder="https://discord.gg/your-server"
                  />
                ) : (
                  <Input
                    id="discord"
                    value={discord}
                    onChange={(e) => setDiscord(e.target.value)}
                    placeholder="https://discord.gg/your-server"
                  />
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                <img src="/images/socials/telegram.svg" className="h-4 w-4" />
                  <Label
                    htmlFor="telegram"
                    className="text-sm font-semibold"
                  >
                    Telegram
                  </Label>
                </div>
                {!isEditing ? (
                  <SavedContentDisplay 
                    content={telegram} 
                    placeholder="https://t.me/your-channel"
                  />
                ) : (
                  <Input
                    id="telegram"
                    value={telegram}
                    onChange={(e) => setTelegram(e.target.value)}
                    placeholder="https://t.me/your-channel"
                  />
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                <img src="/images/socials/x.svg" className="h-4 w-4" />
                  <Label
                    htmlFor="twitter"
                    className="text-sm font-semibold"
                  >
                    X (Twitter)
                  </Label>
                </div>
                {!isEditing ? (
                  <SavedContentDisplay 
                    content={twitter} 
                    placeholder="https://x.com/your-handle"
                  />
                ) : (
                  <Input
                    id="twitter"
                    value={twitter}
                    onChange={(e) => setTwitter(e.target.value)}
                    placeholder="https://x.com/your-handle"
                  />
                )}
              </div>
            </Card>

            <Card className="p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                <img src="/images/socials/linkedin.svg" className="h-4 w-4" />
                  <Label
                    htmlFor="linkedin"
                    className="text-sm font-semibold"
                  >
                    LinkedIn
                  </Label>
                </div>
                {!isEditing ? (
                  <SavedContentDisplay 
                    content={linkedin} 
                    placeholder="https://www.linkedin.com/company/your-company"
                  />
                ) : (
                  <Input
                    id="linkedin"
                    value={linkedin}
                    onChange={(e) => setLinkedin(e.target.value)}
                    placeholder="https://www.linkedin.com/company/your-company"
                  />
                )}
              </div>
            </Card>
          </div>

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
                  disabled={isSavingChannels}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button 
                  onClick={handleSave} 
                  disabled={isSavingChannels} 
                  className="px-8 bg-primary hover:bg-primary/90"
                >
                  <Save className="h-4 w-4 mr-2" />
                  {isSavingChannels ? "Saving..." : "Save Changes"}
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}