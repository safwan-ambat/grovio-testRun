import mongoose from "mongoose";

const OrgCreditSchema = new mongoose.Schema({
  org_id: {
    type: String,
    required: true,
  },
  credit_left: {
    type: Number,
    required: true,
  },
  Last_update: {
    type: Date,
    default: Date.now,
  },
  Org_limit_daily: {
    type: Number,
  },
  Org_limit_monthly: {
    type: Number,
  },
});

const OrgCredit =
  mongoose.models.OrgCredit || mongoose.model("OrgCredit", OrgCreditSchema);

export default OrgCredit;
