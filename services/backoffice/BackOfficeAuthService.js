const jwt = require("jsonwebtoken");
const speakeasy = require("speakeasy");
const backofficeUserRepository = require("../../repositories/backoffice/BackofficeRepository");

class BackOfficeUserService {
  async register(data) {
    return backofficeUserRepository.create(data);
  }

  async registerCompanyAndSuperAdmin(payload) {
    // 1️⃣ Create or find company
    // update this to use transaction instead so if any one of the two fails we can rollback
    let company = await companyRepo.findByName(payload.companyName);
    if (!company) {
      company = await companyRepo.create({
        name: payload.companyName,
        registrationNumber: payload.registrationNumber,
        address: payload.address,
        phone: payload.phone,
        email: payload.companyEmail,
      });
    }

    // 2️⃣ Create superadmin
    const userPayload = {
      company: company._id,
      email: payload.email,
      password: payload.password,
      role: "SUPERADMIN",
      status: "ACTIVE",
      emailVerified: true,
    };

    const superAdmin = await backofficeRepo.create(userPayload);
    await companyRepo.addSuperAdmin(company._id, superAdmin._id);

    return { company, superAdmin };
  }

  async login(email, password, otpCode, ip) {
    const user = await backofficeUserRepository.findByEmail(email, true);
    if (!user) throw new Error("Invalid credentials");

    if (!(await user.comparePassword(password))) {
      await user.incLoginAttempts();
      throw new Error("Invalid credentials");
    }

    if (user.isLocked) throw new Error("Account locked. Try again later.");

    if (user.twoFactorEnabled) {
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: "base32",
        token: otpCode,
        window: 1
      });
      if (!verified) throw new Error("Invalid 2FA code");
    }

    await user.resetLoginAttempts();
    user.lastLogin = Date.now();
    user.audit.lastLoginIp = ip;
    await user.save();

    const token = jwt.sign({ id: user._id, roles: user.roles }, process.env.JWT_SECRET, {
      expiresIn: "1h"
    });

    return { user, token };
  }

  async setup2FA(userId) {
    const secret = speakeasy.generateSecret({ length: 20 });
    const user = await backofficeUserRepository.updateById(userId, {
      twoFactorSecret: secret.base32,
      twoFactorEnabled: true
    });
    return { otpauth_url: secret.otpauth_url, base32: secret.base32, user };
  }

  async generateEmailVerification(user) {
    const token = user.generateEmailVerificationToken();
    await user.save({ validateBeforeSave: false });
    return token;
  }

  async generatePasswordReset(user) {
    const token = user.generatePasswordResetToken();
    await user.save({ validateBeforeSave: false });
    return token;
  }
}

module.exports = new BackOfficeUserService();
