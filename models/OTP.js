const mongoose = require('mongoose');

const otpSchema = new mongoose.Schema({
    email: { type: String, required: true },
    otp: { type: String, required: true },
    type: { 
      type: String, 
      enum: ['login', 'register', 'password_reset', '2fa_setup', '2fa_disable'], 
      required: true 
    },
    attempts: { type: Number, default: 0 },
    isUsed: { type: Boolean, default: false },
    expiresAt: { type: Date, required: true },
    createdAt: { type: Date, default: Date.now }
  });
  
  otpSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  
  module.exports = mongoose.model('OTP', otpSchema);