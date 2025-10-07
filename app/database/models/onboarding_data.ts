import mongoose from "mongoose";

const OnboardingDataSchema = new mongoose.Schema(
  {
    organizationGId: {
      type: String,
      required: true,
      ref: "Organization",
      index: true,
      unique: true, // One onboarding data per organization
    },
    websiteUrl: {
      type: String,
      required: false,
    },
    socialLinks: {
      type: mongoose.Schema.Types.Mixed, // Changed to Mixed to handle complex objects
      required: false,
      default: [],
    },
    mission: {
      type: String,
      required: false,
    },
    brandAssets: {
      type: mongoose.Schema.Types.Mixed, // Changed to Mixed to handle complex objects with file metadata
      required: false,
      default: [],
    },
    connectedChannels: {
      type: [String],
      required: false,
      default: [],
    },
    discordServerInfo: {
      connected: {
        type: Boolean,
        default: false,
      },
      serverId: {
        type: String,
        required: false,
      },
      serverName: {
        type: String,
        required: false,
      },
    },
    onboardingStep: {
      type: Number,
      default: 1,
      min: 1,
      max: 5,
    },
    completedAt: {
      type: Date,
      required: false,
    },
  },
  {
    timestamps: true,
    collection: "onboarding_data",
  }
);

// Add indexes for efficient querying
OnboardingDataSchema.index({ organizationGId: 1 });
OnboardingDataSchema.index({ organizationGId: 1, onboardingStep: 1 });

// Virtual to populate the associated organization
OnboardingDataSchema.virtual("organization", {
  ref: "Organization",
  localField: "organizationGId",
  foreignField: "g_id",
  justOne: true,
});

// Ensure virtuals are included when converting to JSON
OnboardingDataSchema.set("toJSON", { virtuals: true });
OnboardingDataSchema.set("toObject", { virtuals: true });

// Static method to find by organization external ID
OnboardingDataSchema.statics.findByExternalOrgId = async function (
  externalOrgId
) {
  const Organization = mongoose.model("Organization");
  const org = await Organization.findOne({ externalOrgId });
  if (!org) return null;

  return await this.findOne({ organizationGId: org.g_id }).populate(
    "organization"
  );
};

// Method to mark onboarding as complete
OnboardingDataSchema.methods.markAsComplete = function () {
  this.completedAt = new Date();
  return this.save();
};

// Method to check if onboarding is complete
OnboardingDataSchema.methods.isComplete = function () {
  return !!this.completedAt;
};

const OnboardingData =
  mongoose.models.OnboardingData ||
  mongoose.model("OnboardingData", OnboardingDataSchema);

export default OnboardingData;
