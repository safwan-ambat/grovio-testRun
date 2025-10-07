import mongoose, { Document, Schema } from 'mongoose';
import { dbConnect_discord } from '@/app/database/connections';

export interface IRulesData {
  safe_content: boolean;
  threat_or_violence: boolean;
  hate_speech: boolean;
  explicit_sexual_content: boolean;
  harassment_or_bullying: boolean;
  self_harm_content: boolean;
  spam_or_scam_content: boolean;
}

export interface IRulesDiscord extends Document {
  serverid: string;
  rules_data: IRulesData;
  status: boolean;
  create_by: string;
  created_at: Date;
  updated_at: Date;
  custom_confidence: number;
  moderation: boolean;
}

const RulesDataSchema = new Schema<IRulesData>({
  safe_content: { type: Boolean, default: false },
  threat_or_violence: { type: Boolean, default: false },
  hate_speech: { type: Boolean, default: false },
  explicit_sexual_content: { type: Boolean, default: false },
  harassment_or_bullying: { type: Boolean, default: false },
  self_harm_content: { type: Boolean, default: false },
  spam_or_scam_content: { type: Boolean, default: false }
});

const RulesDiscordSchema = new Schema<IRulesDiscord>({
  serverid: { type: String, required: true },
  rules_data: { type: RulesDataSchema, required: true },
  status: { type: Boolean, default: true },
  create_by: { type: String, default: 'admin' },
  created_at: { type: Date, default: Date.now },
  updated_at: { type: Date, default: Date.now },
  custom_confidence: { type: Number, required: true },
  moderation: { type: Boolean, default: false }
});

// Update the updated_at field before saving
RulesDiscordSchema.pre('save', function(next) {
  this.updated_at = new Date();
  next();
});

export const RulesDiscord = dbConnect_discord.models.RulesDiscord || dbConnect_discord.model<IRulesDiscord>('RulesDiscord', RulesDiscordSchema, 'rules_discord'); 