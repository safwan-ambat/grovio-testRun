import mongoose, { Schema, Document } from "mongoose";

export interface IChatMessage extends Document {
  message_id: string;
  session_id: string;
  user_id: string;
  message_type: "user_query" | "ai_response" | "system";
  content: string;
  timestamp: Date;
  metadata: any;
  response_metadata?: {
    model?: string;
    provider?: string;
    processing_time?: number;
    format_type?: string;
    query_length?: number;
    response_length?: number;
  };
}

const ChatMessageSchema: Schema = new Schema(
  {
    message_id: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    session_id: {
      type: String,
      required: true,
      index: true,
    },
    user_id: {
      type: String,
      required: true,
      index: true,
    },
    message_type: {
      type: String,
      enum: ["user_query", "ai_response", "system"],
      required: true,
    },
    content: {
      type: String,
      required: true,
    },
    timestamp: {
      type: Date,
      default: Date.now,
    },
    metadata: {
      type: Schema.Types.Mixed,
      default: {},
    },
    response_metadata: {
      model: String,
      provider: String,
      processing_time: Number,
      format_type: String,
      query_length: Number,
      response_length: Number,
    },
  },
  {
    timestamps: true,
    collection: "chat_messages",
  }
);

// Compound indexes for efficient queries
ChatMessageSchema.index({ user_id: 1, session_id: 1, timestamp: -1 });
ChatMessageSchema.index({ user_id: 1, timestamp: -1 });
ChatMessageSchema.index({ session_id: 1, timestamp: 1 });

// Text index for search functionality
ChatMessageSchema.index({ content: "text" });

// Clear any existing model to ensure schema changes take effect
if (mongoose.models.ChatMessage) {
  delete mongoose.models.ChatMessage;
}

export default mongoose.model<IChatMessage>("ChatMessage", ChatMessageSchema);
