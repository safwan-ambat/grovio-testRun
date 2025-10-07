import mongoose, { Schema, Document } from "mongoose";

export interface IChatSession extends Document {
  session_id: string;
  user_id: string;
  created_at: Date;
  last_activity: Date;
  total_messages: number;
  user_messages: number;
  ai_responses: number;
  system_messages: number;
  conversation_turns: number;
  first_query?: string;
  title?: string;
  mode: "chat" | "agent";
  ai_model: string;
  is_active: boolean;
}

const ChatSessionSchema: Schema = new Schema(
  {
    session_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    user_id: {
      type: String,
      required: true,
      index: true,
    },
    created_at: {
      type: Date,
      default: Date.now,
    },
    last_activity: {
      type: Date,
      default: Date.now,
    },
    total_messages: {
      type: Number,
      default: 0,
    },
    user_messages: {
      type: Number,
      default: 0,
    },
    ai_responses: {
      type: Number,
      default: 0,
    },
    system_messages: {
      type: Number,
      default: 0,
    },
    conversation_turns: {
      type: Number,
      default: 0,
    },
    first_query: {
      type: String,
      default: null,
    },
    title: {
      type: String,
      default: null,
    },
    mode: {
      type: String,
      enum: ["chat", "agent"],
      default: "chat",
    },
    ai_model: {
      type: String,
      default: "gpt-4o-mini",
    },
    is_active: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    collection: "chat_sessions",
  }
);

// Compound index for efficient queries
ChatSessionSchema.index({ user_id: 1, last_activity: -1 });
ChatSessionSchema.index({ user_id: 1, session_id: 1 });

// Clear any existing model to ensure schema changes take effect
if (mongoose.models.ChatSession) {
  delete mongoose.models.ChatSession;
}

export default mongoose.model<IChatSession>("ChatSession", ChatSessionSchema);
