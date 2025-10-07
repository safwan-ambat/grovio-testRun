import React, { useState } from "react";
import { Download, Filter, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

interface AnalyticsHeaderProps {
  dateRange: string;
  setDateRange: (value: string) => void;
  onRefresh: () => void;
  onExport: () => void;
  isLoading: boolean;
  lastUpdated?: string | null;
}

export const AnalyticsHeader = React.memo(({
  dateRange,
  setDateRange,
  onRefresh,
  onExport,
  isLoading,
  lastUpdated,
}: AnalyticsHeaderProps) => {
  return (
    <div className="flex flex-col lg:flex-row lg:items-center justify-between pb-10 ">
      <div className="">
        <p className="text-muted-foreground">
          Comprehensive platform analytics and insights
        </p>
        {!isLoading && lastUpdated && (
          <p className="text-xs text-muted-foreground mt-1">
            Last updated: {lastUpdated}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <Select value={dateRange} onValueChange={setDateRange}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="Select range" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="1d">Last 24 hours</SelectItem>
            <SelectItem value="7d">Last 7 days</SelectItem>
            <SelectItem value="30d">Last 30 days</SelectItem>
            <SelectItem value="90d">Last 90 days</SelectItem>
          </SelectContent>
        </Select>

        <Sheet>
          <SheetTrigger asChild>
            <Button variant="outline" size="sm">
              <Filter className="mr-2 h-4 w-4" />
              Filters
            </Button>
          </SheetTrigger>
          <SheetContent className="w-96">
            <SheetHeader>
              <SheetTitle>Analytics Filters</SheetTitle>
              <SheetDescription>
                Customize your analytics view with advanced filters
              </SheetDescription>
            </SheetHeader>
            <div className="py-6 space-y-6">
              <div>
                <label className="text-sm font-medium">Date Range</label>
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="mt-2">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1d">Last 24 hours</SelectItem>
                    <SelectItem value="7d">Last 7 days</SelectItem>
                    <SelectItem value="30d">Last 30 days</SelectItem>
                    <SelectItem value="90d">Last 90 days</SelectItem>
                    <SelectItem value="custom">Custom range</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="text-sm font-medium">Platform Focus</label>
                <div className="mt-2 space-y-2">
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked />
                    <span className="text-sm">Discord analytics</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked />
                    <span className="text-sm">Telegram analytics</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked />
                    <span className="text-sm">Twitter analytics</span>
                  </label>
                  <label className="flex items-center space-x-2">
                    <input type="checkbox" defaultChecked />
                    <span className="text-sm">Cross-platform insights</span>
                  </label>
                </div>
              </div>

              <div className="pt-4 border-t">
                <Button
                  className="w-full mb-2"
                  onClick={() => {
                    // Apply filters functionality can be added here
                  }}
                >
                  Apply Filters
                </Button>
                <Button
                  variant="outline"
                  className="w-full"
                  onClick={() => {
                    // Reset to default functionality
                    setDateRange("7d");
                  }}
                >
                  Reset to Default
                </Button>
              </div>
            </div>
          </SheetContent>
        </Sheet>

        <Button
          variant="outline"
          size="sm"
          onClick={onRefresh}
          disabled={isLoading}
        >
          <RefreshCw
            className={`mr-2 h-4 w-4 ${isLoading ? "animate-spin" : ""}`}
          />
          {isLoading ? "Refreshing" : "Refresh"}
        </Button>

        <Button variant="outline" size="sm" onClick={onExport}>
          <Download className="mr-2 h-4 w-4" />
          Export
        </Button>
      </div>
    </div>
  );
});
