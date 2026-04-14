const mongoose = require('mongoose');
const { normalizePhone } = require('../utils/phone');

const supportChatSessionSchema = new mongoose.Schema(
  {
    company: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Company',
      required: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      set: normalizePhone,
      index: true,
    },
    account: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'CustomerAccount',
      default: null,
    },
    topic: { type: String, trim: true, default: '' },
    initialMessage: { type: String, trim: true, default: '' },
    channel: { type: String, trim: true, default: 'in_app' },
    status: {
      type: String,
      enum: ['open', 'pending', 'closed'],
      default: 'open',
    },
    metadata: {
      type: Map,
      of: mongoose.Schema.Types.Mixed,
    },
  },
  { timestamps: true }
);

supportChatSessionSchema.index({ company: 1, createdAt: -1 });

module.exports = mongoose.model('SupportChatSession', supportChatSessionSchema);
