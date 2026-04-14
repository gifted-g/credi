const mongoose = require('mongoose');

const receiptSchema = new mongoose.Schema(
  {
    file: { type: String }, // base64; optional
    mimeType: { type: String },
    filename: { type: String },
  },
  { _id: false }
);

const pumpSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    type: { type: String, enum: ['IN', 'OUT'], required: true },
    glAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'GLAccount', required: true, index: true },
    offsetGlAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'GLAccount', required: true },
    amount: { type: Number, required: true, min: 0.01 },
    currency: { type: String, default: 'NGN', uppercase: true },
    narration: { type: String, trim: true },
    receipt: receiptSchema,
    status: { type: String, enum: ['POSTED'], default: 'POSTED' },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'BackofficeUser', required: true, index: true },
    journalEntry: { type: mongoose.Schema.Types.ObjectId, ref: 'JournalEntry', required: true, index: true },
  },
  { timestamps: true }
);

pumpSchema.index({ company: 1, createdAt: -1 });

module.exports = mongoose.model('Pump', pumpSchema);

