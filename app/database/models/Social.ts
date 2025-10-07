import mongoose from "mongoose";

const schema = new mongoose.Schema({
  orgId: {
    type: String,
    required: true,
  },
  social_id: {
    type: [Object],
    default: {
      platform_id: "",
      server_id: "",
      server_name: "",
      platform: "",
      active: true,
    },
  },
});

const Social = mongoose.models.Social || mongoose.model("Social", schema);

export default Social;
