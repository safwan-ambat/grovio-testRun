import mongoose from "mongoose";

const extractedBrandAssetMetadataSchema = new mongoose.Schema(
  {
    url: {
      type: String,
      default: "",
    },
    title: {
      type: String,
      default: "",
    },
    section_index: {
      type: Number,
      default: 0,
    },
    category: {
      type: String,
      default: "brand_asset",
      enum: ["brand_asset"],
    },
    organization_id: {
      type: String,
      required: true,
    },
    content_length: {
      type: Number,
      default: 0,
    },
    file_type: {
      type: String,
      default: "",
    },
    file_size: {
      type: Number,
      default: 0,
    },
    s3_key: {
      type: String,
      default: "",
    },
    s3_url: {
      type: String,
      default: "",
    },
  },
  { _id: false, strict: false }
);

const extractedBrandAssetSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      required: true,
    },
    source_type: {
      type: String,
      enum: [
        "website_section",
        "website_main",
        "pdf",
        "docx",
        "txt",
        "image",
        "brand_asset",
      ],
      required: true,
    },
    category: {
      type: String,
      default: "brand_asset",
      enum: ["brand_asset"],
    },
    content: {
      type: String,
      required: true,
    },
    organization_id: {
      type: String,
      required: true,
    },
    metadata: {
      type: extractedBrandAssetMetadataSchema,
      required: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "brand_assets_extracted",
  }
);

const ExtractedBrandAsset =
  mongoose.models.ExtractedBrandAsset ||
  mongoose.model("ExtractedBrandAsset", extractedBrandAssetSchema);

export default ExtractedBrandAsset;
