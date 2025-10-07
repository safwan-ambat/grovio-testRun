import React from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectTrigger } from '@/components/ui/select';

// Default moderation rules that match the backend
const DEFAULT_RULES: ModerationRule[] = [
  {
    "key": "threat_or_violence",
    "description": "threats of violence, violent content, or incitement to violence",
    "active": true
  },
  {
    "key": "hate_speech",
    "description": "hate speech based on race, religion, gender, sexuality, nationality, or other protected characteristics",
    "active": true
  },
  {
    "key": "sexual_content",
    "description": "explicit sexual content, nudity, or sexually suggestive material — includes any sexual content involving minors (child sexual exploitation), which should be treated as high priority.",
    "active": true
  },
  {
    "key": "harassment_or_bullying",
    "description": "harassment, bullying, personal attacks, or targeting individuals",
    "active": false
  },
  {
    "key": "self_harm",
    "description": "content promoting, encouraging, or depicting self-harm, suicide, or dangerous activities; includes instructions for self-injury or encouraging others to harm themselves.",
    "active": true
  },
  {
    "key": "spam_or_scam_content",
    "description": "spam, scam attempts, phishing, or repeated unwanted content",
    "active": true
  },
  {
    "key": "doxxing",
    "description": "sharing personal information without consent or doxxing attempts like phone numbers, emails, addresses, etc.",
    "active": true
  },
  {
    "key": "misinformation",
    "description": "spreading false information or misinformation like fake news, conspiracy theories, etc.",
    "active": false
  },
  {
    "key": "illegal_activities",
    "description": "content facilitating, promoting, or providing instructions for illegal activities or criminal behavior promoting alcohol, drugs, weapons, or other illegal activities",
    "active": false
  },
  {
    "key": "graphic_content",
    "description": "graphic depictions of violence, gore, or serious bodily harm",
    "active": false
  },
  {
    "key": "profanity_offensive_language",
    "description": "profanity, slurs, or strongly offensive language not otherwise classified as hate speech like racist, homophobic, transphobic, etc.",
    "active": false
  },
  {
    "key": "political_content_and_conspiracies",
    "description": "political content including partisan discussion, political persuasion, election-related claims, and policy debates, as well as political conspiracy theories and unverified or fringe claims about political actors/institutions; includes coordinated disinformation or calls to action tied to such conspiracies.",
    "active": false
  }
]

export interface ModerationRule {
  key: string;
  description: string;
  active: boolean;
}

export interface ModerationRulesData {
  _id: string;
  org_id: string;
  discord?: {
    server_id: string;
    rules: ModerationRule[];
  };
  telegram?: {
    chat_id: string;
    rules: ModerationRule[];
  };
  created_at: string;
  updated_at: string;
}

export interface ModerationParametersProps {
  selectedModerationParams: string[];
  toggleModerationParam: (paramId: string) => void;
  moderationRulesData: ModerationRulesData | null;
  activePlatform: 'discord' | 'telegram';
  isLoading?: boolean;
}

const ModerationParameters: React.FC<ModerationParametersProps> = ({
  selectedModerationParams,
  toggleModerationParam,
  moderationRulesData,
  activePlatform,
  isLoading = false
}) => {
  // Format the key to display name
  const formatRuleLabel = (key: string) => {
    return key
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  // Extract rules based on active platform
  const getRulesForPlatform = (): ModerationRule[] => {
    console.log('getRulesForPlatform called:', {
      moderationRulesData,
      activePlatform,
      hasData: !!moderationRulesData
    });

    if (!moderationRulesData) {
      console.log('No moderation rules data available, returning default rules');
      return DEFAULT_RULES;
    }

    console.log('Full moderation rules data:', moderationRulesData);

    switch (activePlatform) {
      case 'discord':
        const discordRules = moderationRulesData.discord?.rules || DEFAULT_RULES;
        console.log('Discord rules:', discordRules);
        return discordRules;
      case 'telegram':
        const telegramRules = moderationRulesData.telegram?.rules || DEFAULT_RULES;
        console.log('Telegram rules:', telegramRules);
        return telegramRules;
      default:
        console.log('Unknown platform:', activePlatform);
        return DEFAULT_RULES;
    }
  };

  const platformRules = getRulesForPlatform();
  console.log('Final platform rules:', platformRules);

  if (isLoading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="text-lg font-semibold">Moderation Parameters</CardTitle>
          <CardDescription>
            Select which types of content should be monitored and flagged
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center justify-center py-8">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 border-2 border-current border-t-transparent rounded-full animate-spin" />
              <span>Loading moderation parameters...</span>
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  // Show a message when no rules are configured yet
  const showInitializationMessage = !moderationRulesData;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Moderation Parameters</CardTitle>
        <CardDescription>
          {showInitializationMessage 
            ? "Configure your initial moderation rules. These will be saved when you click 'Save Settings'."
            : "Select which types of content should be monitored and flagged"
          }
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="relative ">
          <Select>
            <SelectTrigger className="w-full">
              <div className="flex items-center justify-between w-full">
                <span>
                  {selectedModerationParams.length === 0 
                    ? 'Select moderation parameters...' 
                    : `${selectedModerationParams.length} parameter${selectedModerationParams.length !== 1 ? 's' : ''} selected`
                  }
                </span>
              </div>
            </SelectTrigger>
            <SelectContent 
  className="w-[var(--radix-select-trigger-width)] max-w-[90vw] max-h-[300px] overflow-y-auto bg-[#191A1A] z-50"
  position="popper"
  sideOffset={4}
>
              {platformRules.map((rule) => (
            <div
            key={rule.key}
            className="flex items-start space-x-3 px-3 py-3 hover:bg-accent cursor-pointer rounded-sm border-b border-border/20 last:border-b-0"
            onClick={() => toggleModerationParam(rule.key)}
          >
            <div className="flex items-center justify-center w-4 h-4 border border-border rounded-sm mt-0.5 flex-shrink-0">
              {selectedModerationParams.includes(rule.key) && (
                <Check className="h-3 w-3 text-primary" />
              )}
            </div>
            <div className="flex-1 min-w-0">
              <div className="text-sm font-medium text-white mb-1">
                {formatRuleLabel(rule.key)}
              </div>
              <div className="text-xs text-muted-foreground leading-relaxed">
                {rule.description}
              </div>
            </div>
          </div>
              ))}
            </SelectContent>
          </Select>
          
          {/* Selected Parameters Display */}
          {selectedModerationParams.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {selectedModerationParams.map((paramKey) => {
                const rule = platformRules.find(r => r.key === paramKey);
                return rule ? (
                  <Badge key={paramKey} variant="secondary" className="flex items-center gap-1">
                    {formatRuleLabel(rule.key)}
                    <button
                      onClick={() => toggleModerationParam(paramKey)}
                      className="ml-1 hover:bg-destructive/20 rounded-full p-0.5"
                    >
                      ×
                    </button>
                  </Badge>
                ) : null;
              })}
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
};

export default ModerationParameters;