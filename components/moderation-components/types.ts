// types/moderation.ts
export interface PendingAction {
    id: string;
    user: string;
    user_id: string;
    message: string;
    message_id: string;
    rules: string[];
    severity: number;
    channelId: string;
    created_at: string; // Add this field for timestamp-based sorting
  }
  
  export interface ModeratedMessage {
    id: string;
    user: string;
    message: string;
    rules: string[];
    action: string;
    moderator: string;
    date: string;
    action_taken_by: string;
  }
  
  export interface UserAction {
    id: string;
    user: string;
    triggeringMessage: string;
    rules: string[];
    actionType: string;
    duration: string;
    moderator: string;
    action_taken_by: string;
    date: string;
  }
  
  export interface ModerationParameter {
    id: string;
    label: string;
    description: string;
  }
  
  export type ModerationPlatform = 'discord' | 'telegram' | 'twitter' | 'cross-platform';