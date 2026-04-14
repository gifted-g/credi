const AuthService = require('../services/AuthService');

class AuthController {
  constructor() {
    this.authService = new AuthService();
  }

  async register(req, res) {
    try {
      const { email, password, firstName, lastName, deviceInfo } = req.body;

      const result = await this.authService.register(
        { email, password, firstName, lastName },
        deviceInfo
      );

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please verify your email.',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
  async createAgent(req, res) {
    try {
      const { email, password, firstName, lastName, deviceInfo } = req.body;

      const result = await this.authService.register(
        { email, password, firstName, lastName },
        deviceInfo
      );

      res.status(201).json({
        success: true,
        message: 'User registered successfully. Please verify your email.',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async login(req, res) {
    try {
      const { email, password, deviceInfo, otpCode } = req.body;

      const result = await this.authService.login(email, password, deviceInfo, otpCode);

      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async logout(req, res) {
    try {
      const result = await this.authService.logout(req.user.id, req.sessionToken);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async logoutAllDevices(req, res) {
    try {
      const result = await this.authService.logoutAllDevices(req.user.id, req.sessionToken);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async sendPasswordResetOTP(req, res) {
    try {
      const { email } = req.body;

      const result = await this.authService.sendPasswordResetOTP(email);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async resetPassword(req, res) {
    try {
      const { email, otp, newPassword } = req.body;

      const result = await this.authService.resetPassword(email, otp, newPassword);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async setup2FA(req, res) {
    try {
      const result = await this.authService.setup2FA(req.user.id);

      res.json({
        success: true,
        message: '2FA setup initiated',
        data: result
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async enable2FA(req, res) {
    try {
      const { otpCode } = req.body;

      const result = await this.authService.enable2FA(req.user.id, otpCode);

      res.json({
        success: true,
        message: result.message,
        data: { backupCodes: result.backupCodes }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async disable2FA(req, res) {
    try {
      const { otpCode } = req.body;

      const result = await this.authService.disable2FA(req.user.id, otpCode);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async sendEmailVerification(req, res) {
    try {
      const result = await this.authService.sendEmailVerification(req.user.id);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async verifyEmail(req, res) {
    try {
      const { token } = req.params;

      const result = await this.authService.verifyEmail(token);

      res.json({
        success: true,
        message: result.message
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }

  async getProfile(req, res) {
    try {
      const user = req.user;

      res.json({
        success: true,
        data: {
          id: user._id,
          email: user.email,
          firstName: user.firstName,
          lastName: user.lastName,
          isEmailVerified: user.isEmailVerified,
          twoFactorEnabled: user.twoFactorEnabled,
          devices: user.devices,
          lastLogin: user.lastLogin
        }
      });
    } catch (error) {
      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  }
}

module.exports = AuthController;
