import mongoose, { Document, Schema } from "mongoose";
import { dbConnect_discord } from "@/app/database/connections";

export interface IDiscordServer extends Document {
  _id: string;
  id: string;
  owner: string;
  ownerId: string;
  name: string;
  description?: string;
  afkChannel?: string;
  afkTimeout: number;
  verificationLevel: number;
  defaultMessageNotification: number;
  explicitContentFilter: number;
  features: string[];
  mfaLevel: number;
  applicationId?: string;
  systemChannelId?: string;
  rulesChannelId?: string;
  maxPresences?: number;
  maxMembers?: number;
  vanityURLCode?: string;
  premiumTier: number;
  premiumSubscriptionCount: number;
  preferredLocale: string;
  publicUpdatesChannelId?: string;
  maxVideoChannelUsers: number;
  approximateMemberCount?: number;
  approximatePresenceCount?: number;
  memberCount: number;
  nsfwLevel: number;
  premiumProgressBarEnabled: boolean;
  safetyAlertsChannelId?: string;
  channels: any[];
  switch: {
    welcomeDM: boolean;
    sendReplies: boolean;
  };
  verificationEnabled: boolean;
  members: any[];
  previousMembers: any[];
  userMappings: string[];
  managers: any[];
  feedback: {
    string: string;
    lastUpdated: Date;
  };
  welcomeMessage: {
    string: string;
    lastUpdated: Date;
  };
  moderationLevel: string;
  moderationModel: string;
  role: {
    roleName: string;
    roleId: string;
  };
  lastMemberCountUpdate: Date;
  policies: any[];
  systemChannelFlags: number;
  created_at: Date;
  updated_at: Date;
}

const DiscordServerSchema = new Schema<IDiscordServer>({
  id: { type: String, required: true, unique: true },
  owner: { type: String, required: true },
  ownerId: { type: String, required: true },
  name: { type: String, required: true },
  description: { type: String },
  afkChannel: { type: String },
  afkTimeout: { type: Number, default: 300 },
  verificationLevel: { type: Number, default: 0 },
  defaultMessageNotification: { type: Number, default: 0 },
  explicitContentFilter: { type: Number, default: 0 },
  features: { type: [String], default: [] },
  mfaLevel: { type: Number, default: 0 },
  applicationId: { type: String },
  systemChannelId: { type: String },
  rulesChannelId: { type: String },
  maxPresences: { type: Number },
  maxMembers: { type: Number },
  vanityURLCode: { type: String },
  premiumTier: { type: Number, default: 0 },
  premiumSubscriptionCount: { type: Number, default: 0 },
  preferredLocale: { type: String, default: "en-US" },
  publicUpdatesChannelId: { type: String },
  maxVideoChannelUsers: { type: Number, default: 25 },
  approximateMemberCount: { type: Number },
  approximatePresenceCount: { type: Number },
  memberCount: { type: Number, default: 0 },
  nsfwLevel: { type: Number, default: 0 },
  premiumProgressBarEnabled: { type: Boolean, default: false },
  safetyAlertsChannelId: { type: String },
  channels: [Schema.Types.Mixed],
  switch: {
    welcomeDM: { type: Boolean, default: false },
    sendReplies: { type: Boolean, default: false }
  },
  verificationEnabled: { type: Boolean, default: false },
  members: [Schema.Types.Mixed],
  previousMembers: [Schema.Types.Mixed],
  userMappings: { type: [String], default: [] },
  managers: [Schema.Types.Mixed],
  feedback: {
    string: { type: String, default: "" },
    lastUpdated: { type: Date, default: Date.now }
  },
  welcomeMessage: {
    string: { type: String, default: "" },
    lastUpdated: { type: Date, default: Date.now }
  },
  moderationLevel: { type: String, default: "1" },
  moderationModel: { type: String, default: "llama-3.3-70b-versatile" },
  role: {
    roleName: { type: String, default: "" },
    roleId: { type: String, default: "" }
  },
  lastMemberCountUpdate: { type: Date, default: Date.now },
  policies: [Schema.Types.Mixed],
  systemChannelFlags: { type: Number, default: 0 }
}, {
  timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
  collection: "servers"
});

// Indexes for efficient querying
DiscordServerSchema.index({ id: 1 });
DiscordServerSchema.index({ ownerId: 1 });
DiscordServerSchema.index({ "switch.sendReplies": 1 });

// Use the Discord database connection
const DiscordServer = dbConnect_discord.models.DiscordServer || 
  dbConnect_discord.model<IDiscordServer>("DiscordServer", DiscordServerSchema);

export default DiscordServer;
