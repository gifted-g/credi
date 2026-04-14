const OTP = require('../models/OTP');

 class OTPRepository {
  async create(otpData) {
    const otp = new OTP(otpData);
    return otp.save();
  }
  
  async findValid(email, otp, type) {
    return OTP.findOne({
      email: email.toLowerCase(),
      otp,
      type,
      isUsed: false,
      expiresAt: { $gt: Date.now() }
    });
  }
  
  async markAsUsed(id) {
    return OTP.findByIdAndUpdate(id, { isUsed: true }, { new: true });
  }
  
  async incrementAttempts(id) {
    return OTP.findByIdAndUpdate(id, { $inc: { attempts: 1 } }, { new: true });
  }
  
  async deleteExpired() {
    return OTP.deleteMany({
      $or: [
        { expiresAt: { $lt: Date.now() } },
        { isUsed: true }
      ]
    });
  }
  
  async deleteByEmail(email, type) {
    return OTP.deleteMany({ email: email.toLowerCase(), type });
  }
}

module.exports = OTPRepository;