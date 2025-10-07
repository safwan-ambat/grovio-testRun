import mongoose, { Document, Schema } from 'mongoose';

export interface IViolation {
  confidence: number;
  rule: string;
}

export interface IUserActionLog extends Document {
  user_id: number;
  username: number;
  message_id: number;
  action_type: string;
  duration: number | null;
  triggering_message: string;
  violations: IViolation[];
  confidence_score: number;
  moderator: string;
  action_taken_by: string;
  reason: string;
  action_taken_at: Date;
  chat_id?: number; // For Telegram
  server_id?: string; // For Discord
  channel_id?: string; // For Discord
  message_thread_id?: number; // For Telegram threads
}

const ViolationSchema = new Schema<IViolation>({
  confidence: { type: Number, required: true },
  rule: { type: String, required: true }
});

const UserActionLogSchema = new Schema<IUserActionLog>({
  user_id: { type: Number, required: true, index: true },
  username: { type: Number, required: true },
  message_id: { type: Number, required: true },
  action_type: { type: String, required: true, enum: ['ban', 'kick', 'suspend', 'delete', 'warn'] },
  duration: { type: Number, default: null }, // Duration in seconds for temporary actions
  triggering_message: { type: String, required: true },
  violations: [ViolationSchema],
  confidence_score: { type: Number, required: true, min: 0, max: 100 },
  moderator: { type: String, required: true },
  action_taken_by: { type: String, required: true },
  reason: { type: String, required: true },
  action_taken_at: { type: Date, default: Date.now, index: true },
  
  // Platform-specific fields
  chat_id: { type: Number, index: true }, // For Telegram
  server_id: { type: String, index: true }, // For Discord
  channel_id: { type: String }, // For Discord
  message_thread_id: { type: Number } // For Telegram threads
});

// Create compound indexes for efficient querying
UserActionLogSchema.index({ chat_id: 1, action_taken_at: -1 });
UserActionLogSchema.index({ server_id: 1, action_taken_at: -1 });
UserActionLogSchema.index({ user_id: 1, action_taken_at: -1 });

export const UserActionLog = mongoose.model<IUserActionLog>('UserActionLog', UserActionLogSchema);
export default UserActionLog;
