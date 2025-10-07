import mongoose from "mongoose";

const TransactionlogSchema = new mongoose.Schema({
  org_id: {
    type: String,
    required: true,
  },
  transaction_id: {
    type: String,
    required: true,
  },
  transaction_type: {
    type: String,
    enum: ["credit", "debit"],
    required: true,
  },
  amount: {
    type: Number,
    required: true,
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
  action_taken: {
    type: String,
  },
  action_taken_at: {
    type: Date,
    default: Date.now,
  },
  reason: {
    type: String,
  },
});

const Transactionlog =
  mongoose.models.Transactionlog ||
  mongoose.model("Transactionlog", TransactionlogSchema);

export default Transactionlog;
