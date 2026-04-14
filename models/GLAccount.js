const mongoose = require('mongoose');

const glAccountSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    code: { type: String, required: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: {
      type: String,
      enum: ['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE'],
      required: true,
    },
    normalBalance: { type: String, enum: ['DEBIT', 'CREDIT'] },
    isActive: { type: Boolean, default: true },
    metadata: { type: Map, of: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

glAccountSchema.index({ company: 1, code: 1 }, { unique: true });
glAccountSchema.index({ company: 1, name: 1 });

glAccountSchema.pre('validate', function (next) {
  if (!this.normalBalance) {
    this.normalBalance = ['ASSET', 'EXPENSE'].includes(this.type) ? 'DEBIT' : 'CREDIT';
  }
  next();
});

module.exports = mongoose.model('GLAccount', glAccountSchema);

