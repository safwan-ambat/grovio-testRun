import mongoose from "mongoose";

const documentMetadataSchema = new mongoose.Schema(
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
      enum: [
        "faq",
        "brand_details",
        "terms_conditions",
        "privacy_policy",
        "brand_asset",
        "general",
      ],
      default: "general",
    },
    organization_id: {
      type: String,
      default: "",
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

const documentSchema = new mongoose.Schema(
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
      enum: [
        "faq",
        "brand_details",
        "terms_conditions",
        "privacy_policy",
        "brand_asset",
        "general",
      ],
      default: "general",
    },
    content: {
      type: String,
      required: true,
    },
    organization_id: {
      type: String,
      default: "",
    },
    metadata: {
      type: documentMetadataSchema,
      default: {},
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "documents",
  }
);

const Document =
  mongoose.models.Document || mongoose.model("Document", documentSchema);

export default Document;
