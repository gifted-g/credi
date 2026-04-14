const OTPModel = require('../models/OTP');
const crypto = require('crypto');
const EmailService = require('./EmailService');
const responseDto = require('../utils/helpers/response_dto');


class OtpService {
  generateOtpCode(length = 6) {
    return crypto.randomInt(10 ** (length - 1), 10 ** length).toString();
  }

  async sendOtp(email, type) {
    try {

      const otpCode = this.generateOtpCode();
      const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 mins
      console.log("called... ", email, otpCode);
      await OTPModel.create({
        email,
        otp: otpCode,
        type,
        expiresAt
      });
//  todo: this function might be slowing down the server, we need to optimize it
      await EmailService.sendOtpEmail(email, otpCode);

      return responseDto(null, 'OTP sent successfully', 200);
    } catch (error) {
      return responseDto(null, 'Failed to send OTP', 500, error.message);
    }
  }

  async verifyOtp(email, otp, type) {
    try {
      const record = await OTPModel.findOne({ email, type }).sort({ createdAt: -1 });

      if (!record) {
        return responseDto(null, 'OTP not found', 404);
      }

      if (record.isUsed) {
        return responseDto(null, 'OTP already used', 400);
      }

      if (record.expiresAt < new Date()) {
        return responseDto(null, 'OTP expired', 400);
      }

      if (record.otp !== otp) {
        record.attempts += 1;
        await record.save();
        return responseDto(null, 'Invalid OTP', 401);
      }

      record.isUsed = true;
      await record.save();

      return responseDto(true, 'OTP verified successfully', 200);
    } catch (error) {
      return responseDto(null, 'Failed to verify OTP', 500, error.message);
    }
  }
}

module.exports = new OtpService();
