// components/memory/CustomerProfileDialog.tsx
"use client";

import React from "react";
import { Save } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";

interface CustomerProfile {
  id: string;
  name: string;
  description: string;
  keyNeeds: string;
  preferredContent: string;
}

interface CustomerProfileDialogProps {
  isProfileDialogOpen: boolean;
  setIsProfileDialogOpen: (open: boolean) => void;
  editingProfile: CustomerProfile | null;
  profileForm: {
    name: string;
    description: string;
    keyNeeds: string;
    preferredContent: string;
  };
  setProfileForm: React.Dispatch<React.SetStateAction<{
    name: string;
    description: string;
    keyNeeds: string;
    preferredContent: string;
  }>>;
  handleSaveProfile: () => Promise<void>;
}

export default function CustomerProfileDialog({
  isProfileDialogOpen,
  setIsProfileDialogOpen,
  editingProfile,
  profileForm,
  setProfileForm,
  handleSaveProfile,
}: CustomerProfileDialogProps) {
  return (
    <Dialog open={isProfileDialogOpen} onOpenChange={setIsProfileDialogOpen}>
      <DialogContent className="sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle className="text-xl">
            {editingProfile ? "Edit Customer Profile" : "Add New Customer Profile"}
          </DialogTitle>
          <DialogDescription className="text-base">
            {editingProfile
              ? "Update the customer profile details."
              : "Create a new customer profile to better understand your audience."}
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-6 py-4">
          <div className="space-y-2">
            <Label htmlFor="profile-name" className="text-sm font-semibold">
              Profile Name
            </Label>
            <Input
              id="profile-name"
              value={profileForm.name}
              onChange={(e) =>
                setProfileForm((prev) => ({
                  ...prev,
                  name: e.target.value,
                }))
              }
              placeholder="e.g., Tech-Savvy Entrepreneur"
              className="h-11"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-description" className="text-sm font-semibold">
              Description
            </Label>
            <Textarea
              id="profile-description"
              value={profileForm.description}
              onChange={(e) =>
                setProfileForm((prev) => ({
                  ...prev,
                  description: e.target.value,
                }))
              }
              placeholder="Describe this customer persona in detail"
              className="min-h-[100px] resize-none"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-needs" className="text-sm font-semibold">
              Key Needs
            </Label>
            <Textarea
              id="profile-needs"
              value={profileForm.keyNeeds}
              onChange={(e) =>
                setProfileForm((prev) => ({
                  ...prev,
                  keyNeeds: e.target.value,
                }))
              }
              placeholder="What are their main needs and pain points?"
              className="min-h-[100px] resize-none"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="profile-content" className="text-sm font-semibold">
              Preferred Content
            </Label>
            <Textarea
              id="profile-content"
              value={profileForm.preferredContent}
              onChange={(e) =>
                setProfileForm((prev) => ({
                  ...prev,
                  preferredContent: e.target.value,
                }))
              }
              placeholder="What type of content do they prefer?"
              className="min-h-[100px] resize-none"
            />
          </div>
        </div>
        <DialogFooter className="gap-3">
          <Button
            variant="outline"
            onClick={() => setIsProfileDialogOpen(false)}
            className="bg-transparent"
          >
            Cancel
          </Button>
          <Button
            onClick={handleSaveProfile}
            className="bg-primary hover:bg-primary/90"
          >
            <Save className="h-4 w-4 mr-2" />
            {editingProfile ? "Update Profile" : "Create Profile"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}