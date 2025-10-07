// components/memory/ChangeLog.tsx
"use client";

import React from "react";
import { Clock, RefreshCw, Eye, Calendar, User, FileText } from "lucide-react";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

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

interface ChangeLogProps {
  changeLog: ChangeLogEntry[];
  isLoadingLogs: boolean;
  isAnalyzing: boolean; // Add this
  fetchChangeLogs: () => Promise<void>;
  getActionBadge: (action: string) => string;
}

export default function ChangeLog({
  changeLog,
  isLoadingLogs,
  isAnalyzing, // Add this
  fetchChangeLogs,
  getActionBadge,
}: ChangeLogProps) {

  // Format timestamp with better options
  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }) + ' (Today)';
    } else if (diffDays === 1) {
      return date.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      }) + ' (Yesterday)';
    } else if (diffDays < 7) {
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
  };

  // Format field names to be more readable
  const formatFieldName = (fieldName: string) => {
    // Handle special cases first
    const specialCases: { [key: string]: string } = {
      'customer_profile_add': 'Customer Profile Added',
      'customer_profile_edit': 'Customer Profile Updated', 
      'customer_profile_delete': 'Customer Profile Deleted',
      'mission_statement': 'Mission Statement',
      'vision_statement': 'Vision Statement',
      'tone_and_voice': 'Tone & Voice',
      'avoid_phrases': 'Avoid Phrases',
      'preferred_phrases': 'Preferred Phrases',
      'formality_level': 'Formality Level',
      'emoji_usage': 'Emoji Usage',
      'website_url': 'Website URL',
      'primary_keywords': 'Primary Keywords',
      'content_keywords': 'Content Keywords',
      'avoid_keywords': 'Avoid Keywords',
      'x': 'X (Twitter)',
      'linkedin': 'LinkedIn',
      'discord': 'Discord',
      'telegram': 'Telegram'
    };

    if (specialCases[fieldName]) {
      return specialCases[fieldName];
    }

    // Default formatting
    return fieldName
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Format and prettify JSON or long text for detail view
  const formatValue = (value: string | null): React.ReactNode => {
    if (!value || value === 'null') return 'None';
    
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed)) {
          if (parsed.length === 0) return 'No items';
          return (
            <div className="space-y-1">
              {parsed.map((item: any, index: number) => (
                <div key={index} className="flex items-start gap-2">
                  <span className="text-gray-400 mt-0.5">•</span>
                  <span>{String(item)}</span>
                </div>
              ))}
            </div>
          );
        }
        
        // For objects, format as key-value pairs with proper HTML
        const entries = Object.entries(parsed as Record<string, any>);
        if (entries.length === 0) return 'No data';
        
        return (
          <div className="space-y-4">
            {entries.map(([key, val]: [string, any], index: number) => {
              const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
              
              if (Array.isArray(val)) {
                return (
                  <div key={index} className="space-y-2">
                    <div className="font-semibold text-sm">{formattedKey}:</div>
                    <div className="ml-4 space-y-1">
                      {val.map((item: any, subIndex: number) => (
                        <div key={subIndex} className="flex items-start gap-2">
                          <span className="text-gray-400 mt-0.5">•</span>
                          <span className="text-sm">{String(item)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              } else if (typeof val === 'object' && val !== null) {
                const subEntries = Object.entries(val as Record<string, any>);
                return (
                  <div key={index} className="space-y-2">
                    <div className="font-semibold text-sm">{formattedKey}:</div>
                    <div className="ml-4 space-y-1">
                      {subEntries.map(([subKey, subVal]: [string, any], subIndex: number) => (
                        <div key={subIndex} className="flex items-start gap-2">
                          <span className="text-gray-400 mt-0.5">•</span>
                          <span className="text-sm">{subKey}: {String(subVal)}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              } else {
                return (
                  <div key={index} className="space-y-1">
                    <div className="font-semibold text-sm">{formattedKey}:</div>
                    <div className="ml-4 text-sm text-gray-700 dark:text-gray-300">{String(val)}</div>
                  </div>
                );
              }
            })}
          </div>
        );
      }
      return String(parsed);
    } catch {
      // If not JSON, return the full value
      return value;
    }
  };

  // Get a readable summary of JSON objects - IMPROVED VERSION
  const getReadableSummary = (value: string | null) => {
    if (!value || value === 'null') return 'None';
    
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        // For arrays (like keywords)
        if (Array.isArray(parsed)) {
          if (parsed.length === 0) return 'Empty list';
          if (parsed.length <= 3) {
            return parsed.join(', ');
          }
          return `${parsed.slice(0, 2).join(', ')} and ${parsed.length - 2} more`;
        }
        
        // For objects, always try to show meaningful content
        const entries = Object.entries(parsed as Record<string, any>);
        if (entries.length === 0) return 'Empty object';
        
        // Priority order for meaningful fields
        const meaningfulFields = ['name', 'title', 'description', 'text', 'content', 'message', 'value'];
        
        // First, try to find a high-priority meaningful field
        for (const field of meaningfulFields) {
          if (parsed[field] && typeof parsed[field] === 'string' && parsed[field].trim()) {
            const content = parsed[field].trim();
            return content.length > 60 ? content.substring(0, 60) + '...' : content;
          }
        }
        
        // If no high-priority field, show all string values concatenated
        const stringValues = entries
          .filter(([key, val]: [string, any]) => typeof val === 'string' && val.trim())
          .map(([key, val]: [string, any]) => (val as string).trim())
          .join(', ');
        
        if (stringValues) {
          return stringValues.length > 60 ? stringValues.substring(0, 60) + '...' : stringValues;
        }
        
        // If no string values, show key-value pairs
        const summary = entries
          .slice(0, 2)
          .map(([key, val]: [string, any]) => `${key}: ${val}`)
          .join(', ');
        
        return summary.length > 60 ? summary.substring(0, 60) + '...' : summary;
      }
      
      // If it's a simple value after JSON parsing
      return parsed.toString();
    } catch {
      // If not JSON, return the raw text (truncated if too long)
      return value.length > 80 ? value.substring(0, 80) + '...' : value;
    }
  };

  // Better function for tooltip content
  const getDetailedSummary = (value: string | null) => {
    if (!value || value === 'null') return 'None';
    
    try {
      const parsed = JSON.parse(value);
      if (typeof parsed === 'object' && parsed !== null) {
        if (Array.isArray(parsed)) {
          if (parsed.length === 0) return 'Empty list';
          return '• ' + parsed.join('\n• ');
        }
        
        // For objects, show all key-value pairs nicely formatted
        const entries = Object.entries(parsed);
        if (entries.length === 0) return 'Empty object';
        
        return entries.map(([key, val]) => {
          // Format the key to be more readable
          const formattedKey = key.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
          
          // Handle different value types
          if (Array.isArray(val)) {
            return `${formattedKey}: ${val.join(', ')}`;
          } else if (typeof val === 'object' && val !== null) {
            return `${formattedKey}: ${JSON.stringify(val)}`;
          } else {
            return `${formattedKey}: ${val}`;
          }
        }).join('\n');
      }
      return parsed.toString();
    } catch {
      // If it's not JSON, return the raw value
      return value;
    }
  };

  // Get a short preview of the change
  const getChangePreview = (previous: string, newValue: string) => {
    const prev = getReadableSummary(previous);
    const curr = getReadableSummary(newValue);
    
    return `${prev} → ${curr}`;
  };

  // Get user initials for avatar
  const getUserInitials = (email: string) => {
    if (!email) return 'U';
    const parts = email.split('@')[0].split('.');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return email.substring(0, 2).toUpperCase();
  };

  const ChangeDetailDialog = ({ entry }: { entry: ChangeLogEntry }) => (
    <Dialog>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="h-8 w-8 p-0">
          <Eye className="h-4 w-4" />
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-6xl max-h-[90vh]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <FileText className="h-5 w-5" />
            Change Details - {formatFieldName(entry.edited_sec)}
          </DialogTitle>
          <DialogDescription>
            {entry.action} by {entry.user} on {formatTimestamp(entry.timestamp)}
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                
                <h4 className="font-semibold text-lg">Previous Value</h4>
              </div>
              <div className="p-6 rounded-lg border  max-h-80 overflow-auto">
                <div className="text-sm leading-relaxed">
                  {formatValue(entry.previous_state)}
                </div>
              </div>
            </div>
            
            <div className="space-y-4">
              <div className="flex items-center gap-2">
             
                <h4 className="font-semibold text-lg ">New Value</h4>
              </div>
              <div className="p-6 rounded-lg border  max-h-80 overflow-auto">
                <div className="text-sm leading-relaxed">
                  {formatValue(entry.new_state)}
                </div>
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-8 pt-6 border-t text-sm text-gray-600 dark:text-gray-400">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4" />
              <span className="font-medium">Full Date:</span>
              {entry.timestamp.toLocaleString('en-US', {
                weekday: 'long',
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
                hour12: true
              })}
            </div>
            <div className="flex items-center gap-2">
              <User className="h-4 w-4" />
              <span className="font-medium">Changed by:</span>
              {entry.user}
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );

  return (
    <div className="space-y-6">
      <Card className="relative overflow-hidden">
        <CardHeader className="pb-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-[#2D2F2F] rounded-lg">
                <img src="/images/general/log.svg" className="h-8 w-8" />
              </div>
              <div>
                <CardTitle className="text-xl">Change Log</CardTitle>
                <CardDescription className="text-base">
                  Track all updates and modifications to your brand memory
                </CardDescription>
              </div>
            </div>
            <Button
  onClick={fetchChangeLogs}
  disabled={isLoadingLogs || isAnalyzing} // Modified this line
  variant="outline"
  size="sm"
  className="bg-transparent hover:bg-gray-100 dark:hover:bg-gray-800"
>
  <RefreshCw
    className={`h-4 w-4 mr-2 ${isLoadingLogs ? "animate-spin" : ""}`}
  />
  Refresh
</Button>
          </div>
        </CardHeader>
        
        <CardContent>
          <div className="overflow-x-auto">
            {/* Custom Table Implementation */}
            <div className="min-w-full">
              {/* Table Header */}
              <div className=" grid grid-cols-12 gap-2 pb-4 border-b border-white/5 font-semibold text-sm text-gray-600 dark:text-gray-400">




              
                
                <div className=" col-span-6">
                    <div className="grid grid-cols-8 gap-4">
                      <div className="col-span-3">When</div>
                      <div className="col-span-2">Action</div>
                      <div className=" col-span-2">Field</div>
                    </div>
                </div>
                <div className="  col-span-4">Change Summary</div>
                <div className=" col-span-1 text-center">User</div>
                <div className=" col-span-1 text-center">Details</div>
              </div>


              {/* Table Body */}
              <div className="space-y-4">
                {isLoadingLogs ? (
                  <div className="py-12 text-center">
                    <div className="flex flex-col items-center gap-3">
                      <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
                      <p className="text-gray-500">Loading change logs...</p>
                    </div>
                  </div>
                ) : changeLog.length > 0 ? (
                  changeLog.map((entry) => (
                    <div
                      key={entry._id || entry.timestamp.getTime()}
                      className="grid grid-cols-12 gap-2 py-3 border-b border-white/5 last:border-b-0"
                    >
                    
                      
                      {/* Action Badge & Field */}
                      <div className="col-span-6">

                    


                        <div className="grid grid-cols-8 gap-2">
                                {/* Timestamp */}
                      <div className="col-span-3 font-mono text-sm">
                        <div className="flex flex-col">
                          <span className="font-medium text-xs">
                            {formatTimestamp(entry.timestamp)}
                          </span>
                        </div>
                      </div>

                          <div className="col-span-2">
                            <Badge className={getActionBadge(entry.action) + " font-medium text-xs px-2 py-1"}>
                              {entry.action.charAt(0).toUpperCase() + entry.action.slice(1)}
                            </Badge>
                          </div>
                          <span className="text-sm col-span-2">{formatFieldName(entry.edited_sec)}</span>
                        </div>
                      </div>
                      
                      {/* Change Preview */}
                      <div className="col-span-4">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div className="cursor-pointer">
                              <div className="text-sm text-gray-600 dark:text-gray-400 truncate">
                                {getChangePreview(entry.previous_state, entry.new_state)}
                              </div>
                            </div>
                          </TooltipTrigger>
                          <TooltipContent
                            side="left"
                            className="max-w-md p-4 bg-[#191A1A] border shadow-lg"
                          >
                            <div className="space-y-3 text-sm">
                              <div>
                                <div className="font-medium mb-1 text-white">
                                  Previous:
                                </div>
                                <div className="p-2 rounded text-xs font-mono max-h-32 overflow-auto border text-white bg-[#202222] whitespace-pre-wrap">
                                  {getDetailedSummary(entry.previous_state)}
                                </div>
                              </div>
                              <div>
                                <div className="font-medium mb-1 text-white">
                                  New:
                                </div>
                                <div className="text-white p-2 rounded text-xs font-mono max-h-32 overflow-auto border bg-[#202222] whitespace-pre-wrap">
                                  {getDetailedSummary(entry.new_state)}
                                </div>
                              </div>
                            </div>
                          </TooltipContent>
                        </Tooltip>
                      </div>
                      
                      {/* User */}
                      <div className="col-span-1">
                        <div className="flex items-center justify-center">
                          <div className="h-7 w-7 bg-black/10 rounded-full flex items-center justify-center text-xs font-medium text-white/30">
                            {getUserInitials(entry.user)}
                          </div>
                        </div>
                      </div>
                      
                      {/* Details Button */}
                      <div className="col-span-1 justify-center flex">
                        <ChangeDetailDialog entry={entry} />
                      </div>
                    </div>
                  ))
                ) : (
                  <div className="py-12 text-center">
                    <div className="flex flex-col items-center gap-4">
                      <div className="h-16 w-16 bg-white/10 rounded-full flex items-center justify-center">
                        <img src="/images/general/log.svg" className="h-8 w-8 text-gray-400" />
                      </div>
                      <div className="space-y-2">
                        <p className="text-lg font-medium text-gray-500 dark:text-gray-400">
                          No change logs found
                        </p>
                        <p className="text-sm text-gray-400">
                          Changes will appear here when you edit your brand memory
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}