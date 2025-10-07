// components/memory/Documents.tsx
"use client";

import React from "react";
import { FileText, Upload, Trash2 } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  TooltipProvider,
} from "@/components/ui/tooltip";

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

interface DocumentsProps {
  documents: UploadedDocument[];
  uploading: boolean;
  uploadingFiles: string[];
  dragActive: boolean;
  isAnalyzing: boolean; // Add this
  handleDrag: (e: React.DragEvent) => void;
  handleDrop: (e: React.DragEvent) => void;
  handleInputFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
  removeFile: (index: number) => Promise<void>;
  formatFileSize: (bytes: number) => string;
}

export default function Documents({
  documents,
  uploading,
  uploadingFiles,
  dragActive,
  isAnalyzing, // Add this
  handleDrag,
  handleDrop,
  handleInputFileUpload,
  removeFile,
  formatFileSize,
}: DocumentsProps) {
  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden ">
        <CardHeader className="pb-6 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#2D2F2F] rounded-lg">
                <img src="/images/general/doc.svg" className="h-8 w-8 " />
              </div>
              <div>
                <CardTitle className="text-xl">Documents</CardTitle>
                <CardDescription className="text-base">
                  Upload and manage brand documents of guidance, policies, and
                  other relevant documents
                </CardDescription>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent className="px-5 pb-5">
          <div className="space-y-6 ">
            {/* Drag and Drop Upload Area */}
            <div
  className={`relative rounded-lg border-2 border-dashed p-8 text-center transition-all duration-200 ${
    dragActive
      ? "border-primary bg-primary/5"
      : "border-border hover:border-border/80 hover:bg-muted/25"
  } ${(uploading || isAnalyzing) && "pointer-events-none opacity-50"}`} // Modified this line
  onDragEnter={handleDrag}
  onDragLeave={handleDrag}
  onDragOver={handleDrag}
  onDrop={handleDrop}
>
              {uploading ? (
                <div className="flex flex-col items-center gap-4">
                  <div className="w-8 h-8 border-2 border-current border-t-transparent rounded-full animate-spin" />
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
                            <div className="w-3 h-3 border-2 border-current border-t-transparent rounded-full animate-spin" />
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
                      <label className="text-primary font-bold cursor-pointer hover:underline-offset-2 underline">
                        browse files
                        <input
  type="file"
  multiple
  accept="image/*,.pdf"
  onChange={handleInputFileUpload}
  className="sr-only"
  disabled={uploading || isAnalyzing} // Modified this line
/>
                      </label>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Supports: Images (PNG, JPG, SVG) and PDF files (Max 10MB
                      each)
                    </p>
                  </div>
                </>
              )}
            </div>

            {/* Uploaded Files List */}
            {documents.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm font-medium">
                  Uploaded files ({documents.length})
                </p>
                <div className="space-y-2">
                  {documents.map((doc, index) => (
                    <div
                      key={doc.id}
                      className="flex items-center justify-between rounded-md border bg-muted/25 p-3 transition-colors hover:bg-muted/50"
                    >
                      <div className="flex items-center gap-3">
                        <FileText className="h-4 w-4 text-muted-foreground" />
                        <div>
                          <p className="text-sm font-medium truncate max-w-[200px]">
                            {doc.name}
                          </p>
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <span>{formatFileSize(doc.size)} MB</span>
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
  onClick={() => removeFile(index)}
  disabled={isAnalyzing} // Add this
  className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
  aria-label={`Remove ${doc.name}`}
>
  <Trash2 className="h-4 w-4" />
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
        </CardContent>
      </Card>
    </div>
  );
}