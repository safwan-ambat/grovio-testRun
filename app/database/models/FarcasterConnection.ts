import mongoose from "mongoose";

const farcasterConnectionSchema = new mongoose.Schema(
  {
    orgId: {
      type: String,
      required: true,
      unique: true, // One Farcaster connection per organization (stores g_id)
    },
    fid: {
      type: Number,
      required: true,
    },
    username: {
      type: String,
      required: true,
    },
    displayName: {
      type: String,
      default: "",
    },
    bio: {
      type: String,
      default: "",
    },
    pfpUrl: {
      type: String,
      default: "",
    },
    custodyAddress: {
      type: String,
      default: "",
    },
    verifiedAddresses: {
      ethAddresses: [{
        type: String,
      }],
      solAddresses: [{
        type: String,
      }],
    },
    followerCount: {
      type: Number,
      default: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "farcaster_connections",
  }
);

const FarcasterConnection =
  mongoose.models.FarcasterConnection ||
  mongoose.model("FarcasterConnection", farcasterConnectionSchema);

export default FarcasterConnection;
