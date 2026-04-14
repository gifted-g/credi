const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const { normalizePhone } = require('../utils/phone');

const notificationSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    body: { type: String, default: '' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const customerAccountSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      set: normalizePhone,
    },
    password: { type: String, required: true, select: false },

    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    occupation: { type: String, trim: true, default: '' },
    email: {
      type: String,
      lowercase: true,
      trim: true,
    },

    addressLine: { type: String, trim: true, default: '' },
    city: { type: String, trim: true, default: '' },
    state: { type: String, trim: true, default: '' },
    country: { type: String, trim: true, default: '' },

    employmentType: { type: String, trim: true, default: '' },
    yearsOfOperation: { type: String, trim: true, default: '' },

    /** Agent code from sign-up (links to field agent in mobile payload). */
    agentRef: { type: String, trim: true, default: '' },

    /** When an agent pre-registered this phone as a Customer, link for balances/transactions. */
    linkedCustomer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Customer',
      default: null,
    },

    settings: {
      notifications: {
        pushNotifications: { type: Boolean, default: true },
        smsNotifications: { type: Boolean, default: true },
        savingsReminder: { type: Boolean, default: true },
      },
      security: {
        biometricLogin: { type: Boolean, default: false },
      },
    },

    creditScore: { type: Number, default: null },

    kyc: {
      selfieUrl: { type: String, default: '' },
      selfieData: { type: String, default: '' },
      status: {
        type: String,
        enum: ['none', 'pending', 'verified', 'rejected'],
        default: 'none',
      },
    },

    notifications: [notificationSchema],
  },
  { timestamps: true }
);

customerAccountSchema.index({ phoneNumber: 1, company: 1 }, { unique: true });

customerAccountSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

customerAccountSchema.methods.comparePassword = function (candidate) {
  if (!candidate || !this.password) return false;
  return bcrypt.compare(candidate, this.password);
};

module.exports = mongoose.model('CustomerAccount', customerAccountSchema);
