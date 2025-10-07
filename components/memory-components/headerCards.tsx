// MemoryHeaderCards.tsx
"use client";

import { Users, FileText, Globe, Target } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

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

interface MemoryHeaderCardsProps {
  customerProfiles: CustomerProfile[];
  documents: UploadedDocument[];
  website: string;
  discord: string;
  telegram: string;
  twitter: string;
  linkedin: string;
  completenessPercentage: number;
}

export default function MemoryHeaderCards({
  customerProfiles,
  documents,
  website,
  discord,
  telegram,
  twitter,
  linkedin,
  completenessPercentage,
}: MemoryHeaderCardsProps) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      <Card className="relative overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold mb-1">
                {customerProfiles.length}
              </div>
              <div className="text-sm font-medium">
                Customer Profiles
              </div>
              <div className="text-xs mt-1 text-muted-foreground">
                Active personas
              </div>
            </div>
            <div className="p-3 bg-[#2D2F2F] rounded-xl">
             <img src="/images/general/profile.svg" className="h-8 w-8"/>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="relative overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold mb-1">
                {documents.length}
              </div>
              <div className="text-sm font-medium">
                Documents
              </div>
              <div className="text-xs mt-1 text-muted-foreground">
                Brand resources
              </div>
            </div>
            <div className="p-3 bg-[#2D2F2F] rounded-xl">
            <img src="/images/general/doc.svg" className="h-8 w-8"/>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="relative overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold mb-1">
                {
                  [website, discord, telegram, twitter, linkedin].filter(Boolean)
                    .length
                }
              </div>
              <div className="text-sm font-medium">
                Channels
              </div>
              <div className="text-xs mt-1 text-muted-foreground">
                Connected platforms
              </div>
            </div>
            <div className="p-3 bg-[#2D2F2F] rounded-xl">
            <img src="/images/general/connect.svg" className="h-8 w-8"/>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card className="relative overflow-hidden">
        <CardContent className="p-5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-3xl font-bold mb-1">
                {completenessPercentage}%
              </div>
              <div className="text-sm font-medium">
                Completeness
              </div>
              <div className="text-xs mt-1 text-muted-foreground">
                Knowledge base
              </div>
            </div>
            <div className="p-3 bg-[#2D2F2F] rounded-xl">
            <img src="/images/general/completness.svg" className="h-8 w-8"/>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}