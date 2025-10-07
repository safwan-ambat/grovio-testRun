import mongoose from "mongoose";

const brandDocumentMetadataSchema = new mongoose.Schema(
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
      required: true,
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

const brandDocumentSchema = new mongoose.Schema(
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
      required: true,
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
      type: brandDocumentMetadataSchema,
      required: true,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    collection: "brand_documents",
  }
);

const BrandDocument =
  mongoose.models.BrandDocument ||
  mongoose.model("BrandDocument", brandDocumentSchema);

export default BrandDocument;
