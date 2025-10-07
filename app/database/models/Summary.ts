import mongoose from "mongoose";

const summaryMetadataSchema = new mongoose.Schema(
  {
    organization_id: {
      type: String,
      default: "",
    },
    organization_name: {
      type: String,
      default: "",
    },
    website_url: {
      type: String,
      default: "",
    },
    social_links: {
      type: Object,
      default: {},
    },
    mission: {
      type: String,
      default: "",
    },
    document_categories: {
      type: [String],
      default: [],
    },
    total_documents: {
      type: Number,
      default: 0,
    },
    brand_asset_count: {
      type: Number,
      default: 0,
    },
    generated_at: {
      type: Date,
      default: Date.now,
    },
  },
  { _id: false, strict: false }
);

const summarySchema = new mongoose.Schema(
  {
    organization_id: {
      type: String,
      required: true,
    },
    organization_name: {
      type: String,
      default: "",
    },
    summary: {
      type: String,
      required: true,
    },
    metadata: {
      type: summaryMetadataSchema,
      default: {},
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "brand_summaries",
  }
);

const Summary =
  mongoose.models.Summary || mongoose.model("Summary", summarySchema);

export default Summary;
