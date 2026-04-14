const mongoose = require('mongoose');

const journalLineSchema = new mongoose.Schema(
  {
    glAccount: { type: mongoose.Schema.Types.ObjectId, ref: 'GLAccount', required: true },
    debit: { type: Number, default: 0, min: 0 },
    credit: { type: Number, default: 0, min: 0 },
    memo: { type: String, trim: true },
  },
  { _id: false }
);

const journalEntrySchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, index: true },
    entryNo: { type: String, required: true },
    date: { type: Date, default: Date.now },
    description: { type: String, trim: true },
    source: {
      type: { type: String, trim: true }, // e.g. PUMP
      id: { type: mongoose.Schema.Types.ObjectId },
    },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'BackofficeUser', required: true },
    status: { type: String, enum: ['POSTED'], default: 'POSTED' },
    totals: {
      debit: { type: Number, default: 0 },
      credit: { type: Number, default: 0 },
    },
    lines: { type: [journalLineSchema], required: true, validate: (v) => Array.isArray(v) && v.length > 0 },
  },
  { timestamps: true }
);

journalEntrySchema.index({ company: 1, entryNo: 1 }, { unique: true });
journalEntrySchema.index({ company: 1, date: -1 });

function makeEntryNo() {
  return `JRN-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
}

journalEntrySchema.pre('validate', function (next) {
  if (!this.entryNo) this.entryNo = makeEntryNo();

  const totals = this.lines.reduce(
    (acc, line) => {
      acc.debit += Number(line.debit || 0);
      acc.credit += Number(line.credit || 0);
      return acc;
    },
    { debit: 0, credit: 0 }
  );
  this.totals = totals;

  if (totals.debit <= 0 || totals.credit <= 0) {
    return next(new Error('Journal entry must have positive debit and credit totals'));
  }
  if (Math.abs(totals.debit - totals.credit) > 0.0001) {
    return next(new Error('Journal entry is not balanced (debits must equal credits)'));
  }

  next();
});

module.exports = mongoose.model('JournalEntry', journalEntrySchema);
