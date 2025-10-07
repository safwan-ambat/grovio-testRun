import mongoose from "mongoose";

const schema = new mongoose.Schema(
  {
    externalUserId: String,
    email: {
      type: String,
      unique: true,
      required: true,
    },
    gId: {
      type: String,
      unique: true,
      required: true,
      index: true,
    },
    organizationGId: {
      type: String,
      default: null,
    },
    imageUrl: {
      type: String,
    },
    password: String,
    role: {
      type: String,
      required: true,
      default: "normal_admin",
    },
  },
  {
    timestamps: true, // This adds createdAt and updatedAt fields
    collection: "organizations_user",
  }
);

const User = mongoose.models.User || mongoose.model("User", schema);

export default User;
