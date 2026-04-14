const mongoose = require("mongoose");

const LedgerSchema = new mongoose.Schema({
  accountId: { type: mongoose.Schema.Types.ObjectId, ref: "Account" },

  type: { type: String, enum: ["CREDIT", "DEBIT"] },

  amount: { type: Number, required: true },

  reference: String, // transaction id

  description: String,

  immutable: { type: Boolean, default: true },

}, { timestamps: true });

// 🚨 HARD IMMUTABILITY RULE
LedgerSchema.pre("findOneAndUpdate", function () {
  throw new Error("Ledger entries are immutable");
});

LedgerSchema.pre("updateOne", function () {
  throw new Error("Ledger entries are immutable");
});

module.exports = mongoose.model("LedgerEntry", LedgerSchema);