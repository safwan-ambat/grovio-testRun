import mongoose from "mongoose";
import { dbConnect } from "@/app/database/connections";

export interface ModerationRule {
  key: string;
  description: string;
  active: boolean;
}

export interface IModerationRules extends mongoose.Document {
  _id: string;
  org_id: string;
  discord?: {
    server_id: string;
    rules: ModerationRule[];
    moderation: boolean;
    auto_reply: boolean;
    custom_confidence: number;
  };
  telegram?: {
    chat_id: string;
    rules: ModerationRule[];
    moderation: boolean;
    auto_reply: boolean;
    custom_confidence: number;
  };
  created_at: Date;
  updated_at: Date;
}

const moderationRuleSchema = new mongoose.Schema({
  key: {
    type: String,
    required: true
  },
  description: {
    type: String,
    required: true
  },
  active: {
    type: Boolean,
    default: false
  }
}, { _id: false });

const moderationRulesSchema = new mongoose.Schema({
  org_id: {
    type: String,
    required: true,
    index: true
  },
  discord: {
    server_id: String,
    rules: [moderationRuleSchema],
    moderation: {
      type: Boolean,
      default: false
    },
    auto_reply: {
      type: Boolean,
      default: false
    },
    custom_confidence: {
      type: Number,
      default: 75,
      min: 50,
      max: 100
    }
  },
  telegram: {
    chat_id: String,
    rules: [moderationRuleSchema],
    moderation: {
      type: Boolean,
      default: false
    },
    auto_reply: {
      type: Boolean,
      default: false
    },
    custom_confidence: {
      type: Number,
      default: 75,
      min: 50,
      max: 100
    }
  }
}, {
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  collection: "moderation_rules"
});

// Compound indexes for efficient queries based on org_id and server_id
moderationRulesSchema.index({ org_id: 1, "discord.server_id": 1 });
moderationRulesSchema.index({ org_id: 1, "telegram.chat_id": 1 });

// Use the dedicated Grovio_MAIN_DB connection
const ModerationRules = dbConnect.models.ModerationRules || 
  dbConnect.model<IModerationRules>("ModerationRules", moderationRulesSchema);

export default ModerationRules; 