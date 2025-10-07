// components/memory/CustomerProfiles.tsx
"use client";

import React from "react";
import { Users, Plus, Edit, Trash2, Target, Heart, Star, TrendingUp, Eye, MessageCircle } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

interface CustomerProfile {
  id: string;
  name: string;
  description: string;
  keyNeeds: string;
  preferredContent: string;
}

interface CustomerProfilesProps {
  customerProfiles: CustomerProfile[];
  isAnalyzing: boolean; // Add this
  handleAddProfile: () => void;
  handleEditProfile: (profile: CustomerProfile) => void;
  handleDeleteProfile: (id: string) => Promise<void>;
}

export default function CustomerProfiles({
  customerProfiles,
  isAnalyzing, // Add this
  handleAddProfile,
  handleEditProfile,
  handleDeleteProfile,
}: CustomerProfilesProps) {
  const getProfileInitials = (name: string) => {
    return name.split(' ').map(word => word[0]).join('').toUpperCase().slice(0, 2);
  };

  const getProfileColor = (id: string) => {
    const colors = [
      'from-blue-500 to-blue-600',
      'from-purple-500 to-purple-600',
      'from-green-500 to-green-600',
      'from-orange-500 to-orange-600',
      'from-pink-500 to-pink-600',
      'from-indigo-500 to-indigo-600',
    ];
    const index = parseInt(id, 36) % colors.length;
    return colors[index];
  };

  return (
    <Card className="relative overflow-hidden p-5 ">
      {/* Header Section */}
      <div className="flex items-center justify-between pb-6">
        <div className="flex items-center gap-4">
          <div className=" p-2  bg-[#2D2F2F] rounded-xl text-white ">
            <img src="/images/general/profile.svg" className="h-8 w-8" />
          </div>
          <div>
            <h1 className="text-xl ">Customer Profiles</h1>
            <p className="text-base text-white/50">Define and manage your ideal customer personas</p>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-right">
            <div className="text-2xl font-bold text-white">{customerProfiles.length}</div>
            <div className="text-xs text-slate-400">Active Profiles</div>
          </div>
          <Button
  onClick={handleAddProfile}
  disabled={isAnalyzing} // Add this
  className="bg-primary hover:bg-primary/90 transition-all hover:scale-105 h-12 px-6"
>
  <Plus className="h-4 w-4 mr-2" />
  Create Profile
</Button>
        </div>
      </div>

      {/* Main Content */}
      {customerProfiles.length === 0 ? (
        <Card className="">
          <CardContent className="flex flex-col items-center justify-center py-16">
            <div className="p-4  rounded-full mb-6">
              <Users className="h-12 w-12" />
            </div>
            <h3 className="text-xl font-semibold text-white mb-2">No Customer Profiles Yet</h3>
            <p className="text-muted-foreground text-center max-w-md mb-6">
              Start by creating your first customer profile to better understand and target your ideal audience.
            </p>
            <Button
  onClick={handleAddProfile}
  disabled={isAnalyzing} // Add this
  className="bg-primary hover:bg-primary/90 transition-all hover:scale-105"
>
  <Plus className="h-4 w-4 mr-2" />
  Create Your First Profile
</Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
          {customerProfiles.map((profile, index) => (
            <Card
              key={profile.id}
              className="relative overflow-hidden  transition-all duration-300 group h-[420px] flex flex-col"
            >
              {/* Profile Header */}
              <CardHeader className="pb-4 flex-shrink-0 p-5">
                <div className="flex items-start gap-4">
                  <div className={`w-12 h-12 rounded-xl bg-[#191A1A] ${getProfileColor(profile.id)} flex items-center justify-center text-white font-bold text-sm shadow-lg flex-shrink-0`}>
                    {getProfileInitials(profile.name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-start justify-between mb-2">
                      <CardTitle className="text-lg text-white truncate pr-2 p-0">
                        {profile.name}
                      </CardTitle>
                      <Badge variant="secondary" className="bg-white/10 text-slate-300 text-xs flex-shrink-0">
                        #{index + 1}
                      </Badge>
                    </div>
                    <div className="min-h-[2.5rem] flex items-start">
                      <CardDescription className="text-sm text-muted-foreground line-clamp-2">
                        {profile.description || "No description provided"}
                      </CardDescription>
                    </div>
                  </div>
                </div>
              </CardHeader>

              {/* Profile Details */}
              <CardContent className="flex-1 flex flex-col justify-between space-y-0 ">
                <div className="space-y-4 flex-1">
                  {/* Key Needs Section */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {/* <Target className="h-4 w-4 text-blue-400 flex-shrink-0" /> */}
                      <span className="text-sm font-medium text-blue-400/90">Key Needs</span>
                    </div>
                    <div className="">
                      <div className="min-h-[3.5rem] flex items-start">
                        <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                          {profile.keyNeeds || "No key needs specified"}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t "></div>

                  {/* Preferred Content Section */}
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      {/* <Heart className="h-4 w-4 text-green-400 flex-shrink-0" /> */}
                      <span className="text-sm font-medium text-green-500/90">Content Preferences</span>
                    </div>
                    <div className="">
                      <div className="min-h-[3.5rem] flex items-start">
                        <p className="text-sm text-slate-300 leading-relaxed line-clamp-3">
                          {profile.preferredContent || "No content preferences specified"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Profile Stats and Action Buttons */}
                <div className="pt-3 border-t  flex-shrink-0 space-y-3">
                  <div className="flex items-center justify-between text-xs text-slate-400">
                    
                   
                  </div>
                  
                  {/* Action Buttons */}
                  <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                    <Tooltip>
                      <TooltipTrigger asChild>
                      <Button
  size="sm"
  variant="outline"
  onClick={() => handleEditProfile(profile)}
  disabled={isAnalyzing} // Add this
  className="h-8 px-3  transition-all flex-1"
>
  <Edit className="h-3 w-3 mr-1" />
  Edit
</Button>
                      </TooltipTrigger>
                      <TooltipContent>Edit Profile</TooltipContent>
                    </Tooltip>
                    <Tooltip>
                      <TooltipTrigger asChild>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteProfile(profile.id)}
                        disabled={isAnalyzing} // Add this
                        className="h-8 px-3  hover:bg-red-600/20 hover:border-red-600/20 text-slate-300 hover:text-red-400 transition-all flex-1"
                      >
                        <Trash2 className="h-3 w-3 mr-1" />
                        Delete
                      </Button>
                      </TooltipTrigger>
                      <TooltipContent>Delete Profile</TooltipContent>
                    </Tooltip>
                  </div>
                </div>
              </CardContent>

              {/* Hover Overlay */}
              <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity duration-300 pointer-events-none"></div>
            </Card>
          ))}
        </div>
      )}

    </Card>
  );
}