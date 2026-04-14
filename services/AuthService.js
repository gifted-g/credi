// services/AuthService.js
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const speakeasy = require('speakeasy');
const QRCode = require('qrcode');
const {  OTPRepository } = require('../repositories');
const BackofficeUserRepository = require('../repositories/backoffice/BackofficeRepository');


class AuthService {
  constructor() {

    this.backofficeRepo = new BackofficeUserRepository();
    this.otpRepo = new OTPRepository();
  }



  // async logout(userId, sessionToken) {
  //   await this.userRepo.removeSession(userId, sessionToken);
  //   return { message: 'Logged out successfully' };
  // }

  // async logoutAllDevices(userId, currentToken = null) {
  //   await this.userRepo.removeAllSessions(userId, currentToken);
  //   return { message: 'Logged out from all devices' };
  // }

  // async sendPasswordResetOTP(email) {
  //   const user = await this.userRepo.findByEmail(email);
  //   if (!user) {
  //     // Don't reveal if email exists
  //     return { message: 'If the email exists, a reset code has been sent' };
  //   }

  //   // Delete existing password reset OTPs
  //   await this.otpRepo.deleteByEmail(email, 'password_reset');

  //   // Generate OTP
  //   const otp = this.generateOTP();
  //   const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

  //   await this.otpRepo.create({
  //     email,
  //     otp,
  //     type: 'password_reset',
  //     expiresAt
  //   });

  //   // Send email (implement email service)
  //   await this.sendOTPEmail(email, otp, 'password_reset');

  //   return { message: 'If the email exists, a reset code has been sent' };
  // }

  // async resetPassword(email, otp, newPassword) {
  //   const otpRecord = await this.otpRepo.findValid(email, otp, 'password_reset');

  //   if (!otpRecord) {
  //     throw new Error('Invalid or expired reset code');
  //   }

  //   if (otpRecord.attempts >= 3) {
  //     throw new Error('Too many attempts. Please request a new reset code');
  //   }

  //   const user = await this.userRepo.findByEmail(email);
  //   if (!user) {
  //     throw new Error('User not found');
  //   }

  //   // Update password
  //   user.password = newPassword;
  //   await user.save();

  //   // Mark OTP as used
  //   await this.otpRepo.markAsUsed(otpRecord._id);

  //   // Logout from all devices for security
  //   await this.userRepo.removeAllSessions(user._id);

  //   return { message: 'Password reset successfully' };
  // }

  // async setup2FA(userId) {
  //   const user = await this.userRepo.findById(userId);
  //   if (!user) {
  //     throw new Error('User not found');
  //   }

  //   if (user.twoFactorEnabled) {
  //     throw new Error('2FA is already enabled');
  //   }

  //   const secret = speakeasy.generateSecret({
  //     name: `YourApp (${user.email})`,
  //     issuer: 'YourApp'
  //   });

  //   // Generate QR code
  //   const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);

  //   // Store secret temporarily (not enabled yet)
  //   await this.userRepo.updateById(userId, {
  //     twoFactorSecret: secret.base32
  //   });

  //   return {
  //     secret: secret.base32,
  //     qrCode: qrCodeUrl,
  //     backupCodes: this.generateBackupCodes()
  //   };
  // }

  // async enable2FA(userId, otpCode) {
  //   const user = await this.userRepo.findById(userId);
  //   if (!user || !user.twoFactorSecret) {
  //     throw new Error('2FA setup not initiated');
  //   }

  //   const isValidOTP = speakeasy.totp.verify({
  //     secret: user.twoFactorSecret,
  //     encoding: 'base32',
  //     token: otpCode,
  //     window: 2
  //   });

  //   if (!isValidOTP) {
  //     throw new Error('Invalid 2FA code');
  //   }

  //   const backupCodes = this.generateBackupCodes();

  //   await this.userRepo.updateById(userId, {
  //     twoFactorEnabled: true,
  //     backupCodes: backupCodes.map(code => crypto.createHash('sha256').update(code).digest('hex'))
  //   });

  //   return {
  //     message: '2FA enabled successfully',
  //     backupCodes
  //   };
  // }

  // async disable2FA(userId, otpCode) {
  //   const user = await this.userRepo.findById(userId);
  //   if (!user || !user.twoFactorEnabled) {
  //     throw new Error('2FA is not enabled');
  //   }

  //   const isValidOTP = speakeasy.totp.verify({
  //     secret: user.twoFactorSecret,
  //     encoding: 'base32',
  //     token: otpCode,
  //     window: 2
  //   }) || this.verifyBackupCode(user, otpCode);

  //   if (!isValidOTP) {
  //     throw new Error('Invalid 2FA code');
  //   }

  //   await this.userRepo.updateById(userId, {
  //     twoFactorEnabled: false,
  //     twoFactorSecret: undefined,
  //     backupCodes: []
  //   });

  //   return { message: '2FA disabled successfully' };
  // }

  async sendEmailVerification(userId) {
    const user = await this.backofficeRepo.findById(userId);
    if (!user) {
      throw new Error('User not found');
    }

    if (user.emailVerified) {
      throw new Error('Email is already verified');
    }

    const token = user.generateEmailVerificationToken();
    await user.save();

    // Send verification email
    await this.sendVerificationEmail(user.email, token);

    return { message: 'Verification email sent' };
  }

  // async verifyEmail(token) {
  //   const user = await this.userRepo.findByEmailVerificationToken(token);
  //   if (!user) {
  //     throw new Error('Invalid or expired verification token');
  //   }

  //   await this.userRepo.updateById(user._id, {
  //     emailVerified: true,
  //     verificationToken: undefined,
  //     // emailVerificationExpires: undefined
  //   });

  //   return { message: 'Email verified successfully' };
  // }

  async validateSession(token) {
    // This would typically involve JWT verification
    // For simplicity, we'll check the database
    const user = await User.findOne({
      'sessions.token': token,
      'sessions.expiresAt': { $gt: new Date() },
      'sessions.isActive': true
    });

    if (!user) {
      throw new Error('Invalid session');
    }

    return user;
  }

  // Helper methods
  generateSessionToken() {
    return crypto.randomBytes(64).toString('hex');
  }

  generateOTP() {
    return Math.floor(100000 + Math.random() * 900000).toString();
  }

  generateBackupCodes() {
    return Array.from({ length: 10 }, () =>
      crypto.randomBytes(4).toString('hex').toUpperCase()
    );
  }

  verifyBackupCode(user, code) {
    const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
    const index = user.backupCodes.indexOf(hashedCode);

    if (index !== -1) {
      // Remove used backup code
      user.backupCodes.splice(index, 1);
      user.save();
      return true;
    }

    return false;
  }

  async sendOTPEmail(email, otp, type) {
    // Implement email service integration
    console.log(`Sending ${type} OTP ${otp} to ${email}`);
  }

  async sendVerificationEmail(email, token) {
    // Implement email service integration
    console.log(`Sending verification email to ${email} with token ${token}`);
  }
}

module.exports = AuthService;