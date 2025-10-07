import React, { useState } from "react";
import { Settings, AlertCircle, Shield, Power } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";

export interface ModerationSettingsProps {
  selectedModerationParams?: string[];
  serverid?: string;
  platform?: 'discord' | 'telegram' | 'twitter' | 'cross-platform';
  onSettingsChange?: (settings: {
    customConfidence: number;
    moderationEnabled: boolean;
    selectedModerationParams: string[];
  }) => void;
}

const ModerationSettings: React.FC<ModerationSettingsProps> = ({
  selectedModerationParams = [],
  serverid = "",
  platform = "discord",
  onSettingsChange,
}) => {
  const [customConfidence, setCustomConfidence] = useState<number>(75);
  const [moderationEnabled, setModerationEnabled] = useState<boolean>(true);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);

    try {
      // Call the API to save moderation settings
      const response = await fetch("/api/moderation/settings", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          customConfidence,
          moderationEnabled,
          selectedModerationParams,
          serverid,
          platform,
        }),
      });

      const result = await response.json();

      if (response.ok) {
        console.log("Settings saved successfully:", result);

        // Call the callback if provided
        if (onSettingsChange) {
          onSettingsChange({
            customConfidence,
            moderationEnabled,
            selectedModerationParams,
          });
        }
      } else {
        console.error("Failed to save settings:", result.error);
        // You might want to show an error toast here
      }
    } catch (error) {
      console.error("Error saving settings:", error);
      // You might want to show an error toast here
    }

    setIsSubmitting(false);
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 85) return "text-red-500";
    if (confidence >= 70) return "text-yellow-500";
    return "text-green-500";
  };

  const getConfidenceDescription = (confidence: number) => {
    if (confidence >= 85)
      return "High sensitivity - May catch more false positives";
    if (confidence >= 70) return "Balanced sensitivity - Recommended setting";
    return "Low sensitivity - May miss some violations";
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center gap-2">
        <Settings className="h-5 w-5 text-muted-foreground" />
        <h2 className="text-xl font-semibold">Moderation Settings</h2>
      </div>

      {/* Settings Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Custom Confidence Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-blue-500" />
              <CardTitle className="text-lg">
                Custom Confidence Threshold
              </CardTitle>
            </div>
            <CardDescription>
              Set the minimum confidence level for automatic moderation actions
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label
                  htmlFor="custom-confidence"
                  className="text-sm font-medium"
                >
                  Confidence Level
                </Label>
                <span
                  className={`text-2xl font-bold ${getConfidenceColor(
                    customConfidence
                  )}`}
                >
                  {customConfidence}%
                </span>
              </div>

              <Slider
                id="custom-confidence"
                min={50}
                max={100}
                step={5}
                value={[customConfidence]}
                onValueChange={(value) => setCustomConfidence(value[0])}
                className="w-full"
              />

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>50% (Lenient)</span>
                <span>100% (Strict)</span>
              </div>

              <p className="text-xs text-muted-foreground">
                {getConfidenceDescription(customConfidence)}
              </p>
            </div>
          </CardContent>
        </Card>

        {/* System Confidence Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-green-500" />
              <CardTitle className="text-lg">System Confidence</CardTitle>
            </div>
            <CardDescription>
              Maximum confidence level enforced by the system
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label className="text-sm font-medium">System Maximum</Label>
                <span className="text-2xl font-bold text-red-500">90%</span>
              </div>

              <div className="w-full bg-muted rounded-full h-2">
                <div
                  className="bg-red-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `90%` }}
                />
              </div>

              <div className="flex justify-between text-xs text-muted-foreground">
                <span>0%</span>
                <span>100%</span>
              </div>

              <div className="p-3 bg-muted rounded-md">
                <p className="text-xs text-muted-foreground">
                  🔒 This value is set by the system and cannot be modified. It
                  represents the maximum confidence threshold for safety.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Moderation Toggle */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Power
                className={`h-5 w-5 ${
                  moderationEnabled ? "text-green-500" : "text-gray-400"
                }`}
              />
              <div>
                <Label
                  htmlFor="moderation-toggle"
                  className="text-base font-medium cursor-pointer"
                >
                  Enable Automatic Moderation
                </Label>
                <p className="text-sm text-muted-foreground">
                  Turn on/off automatic message moderation based on confidence
                  thresholds
                </p>
              </div>
            </div>
            <Switch
              id="moderation-toggle"
              checked={moderationEnabled}
              onCheckedChange={setModerationEnabled}
            />
          </div>
        </CardContent>
      </Card>

      {/* Selected Moderation Parameters Summary */}
      {selectedModerationParams.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">
              Active Moderation Parameters
            </CardTitle>
            <CardDescription>
              These parameters will be saved with your settings
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {selectedModerationParams.map((param) => (
                <Badge key={param} variant="secondary" className="capitalize">
                  {param.replace("-", " ")}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Submit Button */}
      <div className="flex justify-end">
        <Button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="min-w-[120px]"
        >
          {isSubmitting ? (
            <div className="flex items-center gap-2">
              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
              Saving...
            </div>
          ) : (
            "Save Settings"
          )}
        </Button>
      </div>
    </div>
  );
};

export default ModerationSettings;
