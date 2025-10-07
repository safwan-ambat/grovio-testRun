import mongoose from "mongoose";

const organizationSchema = new mongoose.Schema(
  {
    g_id: {
      type: String,
      required: true,
      unique: true,
    },
    externalOrgId: {
      type: String,
      unique: true,
      sparse: true, // Allows multiple null values but enforces uniqueness for non-null values
    },
    organizationName: {
      type: String,
      required: true,
    },
    slug: {
      type: String,
      default: "",
    },
    onboardingCompleted: {
      type: Boolean,
      default: false,
    },
    onboarding_step_completed: {
      type: Number,
      default: 0,
    },
    websiteUrl: {
      type: String,
      default: "",
    },
    mission: {
      type: String,
      default: "",
    },
    imageUrl: {
      type: String,
      default: "",
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "organizations_clerk",
  }
);

const Organization =
  mongoose.models.Organization ||
  mongoose.model("Organization", organizationSchema);

export default Organization;
