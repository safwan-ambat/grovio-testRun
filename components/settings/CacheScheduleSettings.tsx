"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarClock,
  RefreshCw,
  Save,
  Trash2,
  Clock,
  Globe,
} from "lucide-react";

const TIMEZONES = [
  { value: "UTC", label: "UTC" },
  { value: "Asia/Kolkata", label: "India (IST)" },
  { value: "America/New_York", label: "US Eastern (EST/EDT)" },
  { value: "America/Chicago", label: "US Central (CST/CDT)" },
  { value: "America/Denver", label: "US Mountain (MST/MDT)" },
  { value: "America/Los_Angeles", label: "US Pacific (PST/PDT)" },
  { value: "Europe/London", label: "UK (GMT/BST)" },
  { value: "Europe/Paris", label: "Central Europe (CET/CEST)" },
  { value: "Europe/Berlin", label: "Germany (CET/CEST)" },
  { value: "Asia/Tokyo", label: "Japan (JST)" },
  { value: "Asia/Shanghai", label: "China (CST)" },
  { value: "Australia/Sydney", label: "Australia Eastern (AEST/AEDT)" },
  { value: "Asia/Dubai", label: "UAE (GST)" },
  { value: "Asia/Singapore", label: "Singapore (SGT)" },
];

const PLATFORMS = [
  { id: "discord", label: "Discord" },
  { id: "telegram", label: "Telegram" },
  { id: "twitter", label: "Twitter" },
];

const DATE_RANGES = [
  { id: "1d", label: "Last 24 hours" },
  { id: "7d", label: "Last 7 days" },
  { id: "30d", label: "Last 30 days" },
  { id: "90d", label: "Last 90 days" },
];

interface ScheduleData {
  refresh_time: string;
  timezone: string;
  enabled: boolean;
  platforms: string[];
  date_ranges: string[];
  last_refresh: string | null;
  next_refresh: string;
  refresh_count?: number; // For backward compatibility
  total_refreshes?: number; // New field name
  last_error: string | null;
}

export function CacheScheduleSettings() {
  const { toast } = useToast();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [triggering, setTriggering] = useState(false);
  const [hasSchedule, setHasSchedule] = useState(false);
  const [schedule, setSchedule] = useState<ScheduleData | null>(null);

  // Form state
  const [refreshTime, setRefreshTime] = useState("08:00");
  const [timezone, setTimezone] = useState("UTC");
  const [enabled, setEnabled] = useState(true);
  const [platforms, setPlatforms] = useState<string[]>([
    "discord",
    "telegram",
    "twitter",
  ]);
  const [dateRanges, setDateRanges] = useState<string[]>([
    "1d",
    "7d",
    "30d",
    "90d",
  ]);

  // Load existing schedule
  useEffect(() => {
    fetchSchedule();
  }, []);

  const fetchSchedule = async () => {
    try {
      const response = await fetch("/api/cache-schedule");
      const data = await response.json();

      if (data.success && data.schedule) {
        setHasSchedule(true);
        setSchedule(data.schedule);
        setRefreshTime(data.schedule.refresh_time);
        setTimezone(data.schedule.timezone);
        setEnabled(data.schedule.enabled);
        setPlatforms(data.schedule.platforms);
        setDateRanges(data.schedule.date_ranges);
      } else {
        setHasSchedule(false);
      }
    } catch (error) {
      console.error("Failed to fetch schedule:", error);
      toast({
        title: "Error",
        description: "Failed to load cache schedule settings",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const response = await fetch("/api/cache-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          refresh_time: refreshTime,
          timezone,
          enabled,
          platforms,
          date_ranges: dateRanges,
        }),
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Cache schedule saved successfully",
        });
        setHasSchedule(true);
        await fetchSchedule();
      } else {
        throw new Error(data.error || "Failed to save schedule");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to save schedule",
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (
      !confirm("Are you sure you want to delete the cache refresh schedule?")
    ) {
      return;
    }

    try {
      const response = await fetch("/api/cache-schedule", {
        method: "DELETE",
      });

      const data = await response.json();

      if (data.success) {
        toast({
          title: "Success",
          description: "Cache schedule deleted successfully",
        });
        setHasSchedule(false);
        setSchedule(null);
        // Reset to defaults
        setRefreshTime("08:00");
        setTimezone("UTC");
        setEnabled(true);
        setPlatforms(["discord", "telegram", "twitter"]);
        setDateRanges(["1d", "7d", "30d", "90d"]);
      } else {
        throw new Error(data.error || "Failed to delete schedule");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to delete schedule",
        variant: "destructive",
      });
    }
  };

  const handleTriggerRefresh = async () => {
    setTriggering(true);
    try {
      console.log("🔄 Manual refresh triggered - starting...");
      const response = await fetch("/api/cache-schedule/trigger", {
        method: "POST",
      });

      const data = await response.json();
      console.log("🔄 Manual refresh response:", data);

      if (data.success) {
        toast({
          title: "Success",
          description: "Cache refresh triggered successfully",
        });
        // Wait a moment for the refresh to complete, then refetch schedule
        console.log("🔄 Waiting 2 seconds before refetching schedule...");
        setTimeout(async () => {
          console.log("🔄 Refetching schedule after manual refresh...");
          await fetchSchedule();
        }, 2000);
      } else {
        throw new Error(data.error || "Failed to trigger refresh");
      }
    } catch (error) {
      console.error("🔄 Manual refresh error:", error);
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to trigger refresh",
        variant: "destructive",
      });
    } finally {
      setTriggering(false);
    }
  };

  const handleToggleEnabled = async () => {
    try {
      const response = await fetch("/api/cache-schedule", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled: !enabled }),
      });

      const data = await response.json();

      if (data.success) {
        setEnabled(!enabled);
        toast({
          title: "Success",
          description: `Cache schedule ${
            !enabled ? "enabled" : "disabled"
          } successfully`,
        });
      } else {
        throw new Error(data.error || "Failed to update schedule");
      }
    } catch (error) {
      toast({
        title: "Error",
        description:
          error instanceof Error ? error.message : "Failed to update schedule",
        variant: "destructive",
      });
    }
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "Never";
    const date = new Date(dateString);
    return date.toLocaleString();
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="animate-pulse space-y-4">
            <div className="h-4 bg-gray-200 rounded w-1/4"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
            <div className="h-10 bg-gray-200 rounded"></div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <CalendarClock className="h-5 w-5" />
                Automated Cache Refresh
              </CardTitle>
              <CardDescription>
                Schedule automatic cache refreshes at specific times
              </CardDescription>
            </div>
            {hasSchedule && (
              <Badge variant={enabled ? "default" : "secondary"}>
                {enabled ? "Active" : "Inactive"}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Schedule Status */}
          {hasSchedule && schedule && (
            <div className="bg-gray-50 dark:bg-gray-900 rounded-lg p-4 space-y-2">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-gray-500">Last Refresh:</span>
                  <p className="font-medium">
                    {formatDateTime(schedule.last_refresh)}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Next Refresh:</span>
                  <p className="font-medium">
                    {formatDateTime(schedule.next_refresh)}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Total Refreshes:</span>
                  <p className="font-medium">
                    {schedule.refresh_count || schedule.total_refreshes || 0}
                  </p>
                </div>
                <div>
                  <span className="text-gray-500">Status:</span>
                  <p className="font-medium">
                    {schedule.last_error ? (
                      <span className="text-red-600">
                        Error: {schedule.last_error}
                      </span>
                    ) : (
                      <span className="text-green-600">Healthy</span>
                    )}
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Schedule Configuration */}
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label
                  htmlFor="refresh-time"
                  className="flex items-center gap-2"
                >
                  <Clock className="h-4 w-4" />
                  Refresh Time (24-hour format)
                </Label>
                <Input
                  id="refresh-time"
                  type="time"
                  value={refreshTime}
                  onChange={(e) => setRefreshTime(e.target.value)}
                  placeholder="HH:MM"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="timezone" className="flex items-center gap-2">
                  <Globe className="h-4 w-4" />
                  Timezone
                </Label>
                <Select value={timezone} onValueChange={setTimezone}>
                  <SelectTrigger id="timezone">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent>
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz.value} value={tz.value}>
                        {tz.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Platforms Selection */}
            {/* <div className="space-y-2">
              <Label>Platforms to Refresh</Label>
              <div className="flex gap-4">
                {PLATFORMS.map((platform) => (
                  <label
                    key={platform.id}
                    className="flex items-center space-x-2 cursor-pointer"
                  >
                    <Checkbox
                      checked={platforms.includes(platform.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setPlatforms([...platforms, platform.id]);
                        } else {
                          setPlatforms(
                            platforms.filter((p) => p !== platform.id)
                          );
                        }
                      }}
                    />
                    <span className="text-sm">{platform.label}</span>
                  </label>
                ))}
              </div>
            </div> */}

            {/* Date Ranges Selection
            <div className="space-y-2">
              <Label>Date Ranges to Cache</Label>
              <div className="flex gap-4 flex-wrap">
                {DATE_RANGES.map((range) => (
                  <label
                    key={range.id}
                    className="flex items-center space-x-2 cursor-pointer"
                  >
                    <Checkbox
                      checked={dateRanges.includes(range.id)}
                      onCheckedChange={(checked) => {
                        if (checked) {
                          setDateRanges([...dateRanges, range.id]);
                        } else {
                          setDateRanges(
                            dateRanges.filter((r) => r !== range.id)
                          );
                        }
                      }}
                    />
                    <span className="text-sm">{range.label}</span>
                  </label>
                ))}
              </div>
            </div> */}

            {/* Enable/Disable Toggle */}
            {hasSchedule && (
              <div className="flex items-center justify-between p-4 bg-gray-50 dark:bg-gray-900 rounded-lg">
                <div>
                  <Label htmlFor="enabled" className="text-base">
                    Schedule Enabled
                  </Label>
                  <p className="text-sm text-gray-500">
                    Turn on to automatically refresh cache at scheduled time
                  </p>
                </div>
                <Switch
                  id="enabled"
                  checked={enabled}
                  onCheckedChange={handleToggleEnabled}
                />
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3">
            <Button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2"
            >
              <Save className="h-4 w-4" />
              {saving
                ? "Saving..."
                : hasSchedule
                ? "Update Schedule"
                : "Create Schedule"}
            </Button>

            {hasSchedule && (
              <>
                <Button
                  onClick={handleTriggerRefresh}
                  disabled={triggering}
                  variant="outline"
                  className="flex items-center gap-2"
                >
                  <RefreshCw
                    className={`h-4 w-4 ${triggering ? "animate-spin" : ""}`}
                  />
                  {triggering ? "Refreshing..." : "Refresh Now"}
                </Button>

                <Button
                  onClick={handleDelete}
                  variant="destructive"
                  className="flex items-center gap-2"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Schedule
                </Button>
              </>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
