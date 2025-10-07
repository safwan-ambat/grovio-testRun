import mongoose, { Document, Schema } from "mongoose";

export interface IOTP extends Document {
  chat_id: number;
  group_name: string;
  otp: string;
  created_at: Date;
  used: boolean;
  added_by_user_id: number;
  added_by_username: string;
  expires_at: Date;
}

const OTPSchema = new Schema<IOTP>({
  chat_id: {
    type: Number,
    required: true,
  },
  group_name: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
    unique: true,
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  used: {
    type: Boolean,
    default: false,
  },
  added_by_user_id: {
    type: Number,
    required: true,
  },
  added_by_username: {
    type: String,
    required: true,
  },
  expires_at: {
    type: Date,
    required: true,
  },
});

// Create index for automatic expiration
OTPSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });

const OTP =
  mongoose.models.OTP || mongoose.model<IOTP>("OTP", OTPSchema, "otp_details");

export default OTP;
