const mongoose = require('mongoose');

const phoneOtpSchema = new mongoose.Schema(
  {
    phone: { type: String, required: true, index: true },
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    code: { type: String, required: true },
    type: {
      type: String,
      enum: ['2fa', 'forgot_password'],
      required: true,
    },
    attempts: { type: Number, default: 0 },
    isUsed: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

phoneOtpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
phoneOtpSchema.index({ phone: 1, company: 1, type: 1, createdAt: -1 });

module.exports = mongoose.model('PhoneOtp', phoneOtpSchema);
