const mongoose = require('mongoose');

const transactionSchema = new mongoose.Schema({
  transactionId: {
    type: String,
    unique: true,
    required: true
  },
  customerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Customer',
    required: true
  },
  company: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Company',
    required: false,
    index: true,
  },
  type: {
    type: String,
    enum: ['Deposit', 'Withdrawal', 'Advance'],
    required: true
  },
  amount: {
    type: Number,
    required: true,
    min: 0
  },
  currency: {
    type: String,
    default: 'NGN',
    uppercase: true
  },

  status: {
    type: String,
    enum: ['Pending', 'Completed', 'Failed', 'Reversed'],
    default: 'Pending'
  },
  reference: {
    type: String,
    unique: true
  },
  agentId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Agent',
    required: true
  },
 
  deviceInfo: {
    type: Map,
    of: String
  },
  offlineSync: {
    isOffline: {
      type: Boolean,
      default: false
    },
    syncId: String,
    syncDate: Date
  },
  metadata: {
    type: Map,
    of: mongoose.Schema.Types.Mixed
  }
}, {
  timestamps: true
});

// Indexes for better query performance
transactionSchema.index({ company: 1, customerId: 1, createdAt: -1 });
transactionSchema.index({ customerId: 1, createdAt: -1 });
transactionSchema.index({ reference: 1 });
transactionSchema.index({ agentId: 1, status: 1 });
transactionSchema.index({ createdAt: 1 });
transactionSchema.index({ 'offlineSync.syncId': 1 });

// Pre-save middleware to generate reference and transaction ID
transactionSchema.pre('save', async function(next) {
  if (this.isNew) {
    if (!this.reference) {
      this.reference = `TRX${Date.now()}${Math.random().toString(36).substr(2, 5).toUpperCase()}`;
    }
    if (!this.transactionId) {
      this.transactionId = `TID${Date.now()}${Math.random().toString(36).substr(2, 3).toUpperCase()}`;
    }
  }
  next();
});

const Transaction = mongoose.model('Transaction', transactionSchema);

module.exports = Transaction;