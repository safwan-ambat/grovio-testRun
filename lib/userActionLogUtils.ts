import { IViolation } from "@/app/database/models/UserActionLog";

export interface CreateUserActionLogParams {
  user_id: number;
  username: number;
  message_id: number;
  action_type: 'ban' | 'kick' | 'suspend' | 'delete' | 'warn';
  duration?: number | null;
  triggering_message: string;
  violations: IViolation[];
  confidence_score: number;
  moderator: string;
  action_taken_by: string;
  reason: string;
  chat_id?: number; // For Telegram
  server_id?: string; // For Discord
  channel_id?: string; // For Discord
  message_thread_id?: number; // For Telegram threads
}

export function createUserActionLogEntry(params: CreateUserActionLogParams) {
  const {
    user_id,
    username,
    message_id,
    action_type,
    duration = null,
    triggering_message,
    violations,
    confidence_score,
    moderator,
    action_taken_by,
    reason,
    chat_id,
    server_id,
    channel_id,
    message_thread_id
  } = params;

  const baseEntry = {
    user_id,
    username,
    message_id,
    action_type,
    duration,
    triggering_message,
    violations: violations || [],
    confidence_score: confidence_score || 0,
    moderator,
    action_taken_by,
    reason,
    action_taken_at: new Date()
  };

  // Add platform-specific fields
  if (chat_id !== undefined) {
    return {
      ...baseEntry,
      chat_id,
      ...(message_thread_id && { message_thread_id })
    };
  } else if (server_id !== undefined) {
    return {
      ...baseEntry,
      server_id,
      ...(channel_id && { channel_id })
    };
  }

  return baseEntry;
}

export function parseDurationToSeconds(durationStr: string): number {
  const [amountStr, unit] = durationStr.split("-");
  const amount = parseInt(amountStr);

  const unitToSeconds: Record<string, number> = {
    minute: 60,
    minutes: 60,
    hour: 3600,
    hours: 3600,
    day: 86400, // 24 * 60 * 60
    days: 86400,
    week: 604800, // 7 * 24 * 60 * 60
    weeks: 604800,
    month: 2592000, // 30 * 24 * 60 * 60
    months: 2592000,
    year: 31536000, // 365 * 24 * 60 * 60
    years: 31536000
  };

  return amount * (unitToSeconds[unit] || 0);
}
