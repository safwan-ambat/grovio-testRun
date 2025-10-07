import mongoose from "mongoose";

const twitterAuthDataSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    orgId: {
      type: String,
      required: true,
      index: true,
    },
    organizationGId: {
      type: String,
      required: true,
      index: true,
    },
    // OAuth token data
    accessToken: {
      type: String,
      required: true,
    },
    tokenType: {
      type: String,
      default: "bearer",
    },
    refreshToken: {
      type: String,
    },
    expiresIn: {
      type: Number,
    },
    scope: {
      type: String,
    },
    // Twitter user data
    twitterUserId: {
      type: String,
      required: true,
      index: true,
    },
    username: {
      type: String,
      required: true,
    },
    name: {
      type: String,
      required: true,
    },
    // Twitter user metrics
    followersCount: {
      type: Number,
      default: 0,
    },
    followingCount: {
      type: Number,
      default: 0,
    },
    tweetCount: {
      type: Number,
      default: 0,
    },
    // Bot API data
    botApiResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    authorId: {
      type: String,
    },
    // OAuth flow metadata
    authorizationCode: {
      type: String,
    },
    state: {
      type: String,
    },
    stateData: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    // Connection status
    isActive: {
      type: Boolean,
      default: true,
    },
    lastTokenRefresh: {
      type: Date,
      default: Date.now,
    },
    // Raw data for debugging
    rawTokenResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    rawUserResponse: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "twitter_auth_data",
  }
);

// Ensure we're using the correct database
twitterAuthDataSchema.set("autoIndex", true);

// Compound indexes for efficient queries
twitterAuthDataSchema.index({ userId: 1, orgId: 1 });
twitterAuthDataSchema.index({ organizationGId: 1, twitterUserId: 1 });
twitterAuthDataSchema.index({ username: 1, isActive: 1 });

const TwitterAuthData =
  mongoose.models.TwitterAuthData ||
  mongoose.model("TwitterAuthData", twitterAuthDataSchema);

// Force the model to use the correct collection name
if (TwitterAuthData.collection.name !== "twitter_auth_data") {
  TwitterAuthData.collection.name = "twitter_auth_data";
}

export default TwitterAuthData;
