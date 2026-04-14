const Agent = require('../models/Agent');
const bcrypt = require('bcrypt');
const AuthService = require("../services/AuthService");
const OtpService = require('./OtpService');
const responseDto = require('../utils/helpers/response_dto');
const CompanyRepository = require('../repositories/backoffice/companyRepository');
const { generateTokens } = require('../middleware/authMiddleware');
const BackofficeUserRepository = require('../repositories/backoffice/BackofficeRepository');



const speakeasy = require("speakeasy");
const { RIGHTS } = require('../models/Backoffice');


const JWT_SECRET = process.env.JWT_SECRET || 'secret';

class AgentService {
  constructor() {
    this.beUserRepo = new BackofficeUserRepository();
    this.companyRepo = new CompanyRepository();
    this.authService = new AuthService();
  }


  async verifyKyc(agentId, status = 'verified') {
    const agent = await this.beUserRepo.findById(agentId);
    if (!agent) return responseDto(null, 'Agent not found', 404);

    agent.kycStatus = status;
    await agent.save();
    return responseDto(agent, 'KYC updated');
  }

  async sendOtp(email) {
    return await OtpService.sendOtp(email, 'register');
  }

    async sendEmailVerification(email) {
    return await OtpService.sendOtp(email, 'register');
  }

  async verifyEmail(body) {
    const result = await OtpService.verifyOtp(body.email, body.otp, 'register');
    if (!result.data) return result;
    await this.beUserRepo.updateByEmail(body.email, { emailVerified: true });
    const agentData = await this.beUserRepo.findByEmail(body.email,);
    const otpToken = generateTokens.tempToken({ userId: agentData._id, email: body.email }, 'otp', '5m');

    return responseDto({
      tempToken: otpToken,
      message: "This is a temporary token and it extpires in 5mins"
    },
      'Email verified successfully',
      200,
    );
  }


  async verifyCompanyMainSuperAdmin(verificationUrl, otp, email) {

    const getBeUser = await this.beUserRepo.findByEmailAndVerificationCode(email, verificationUrl);
    if (!getBeUser) return responseDto(null,
      'User could not be identified, please try again.',
      400,
    );

    const result = await OtpService.verifyOtp(email, otp, 'register');
    if (!result.data) return result;
    await this.beUserRepo.updateByEmail(email, { emailVerified: true, status: "ACTIVE", verifiedAt: new Date() });
    const agentData = await this.beUserRepo.findByEmail(email,);
    const tenantCompany = agentData.company ? agentData.company.toString() : undefined;
    const otpToken = generateTokens.accessToken({
      userId: agentData._id,
      email,
      company: tenantCompany,
    });
    const otpRefresh = generateTokens.refreshToken({
      userId: agentData._id,
      email,
      company: tenantCompany,
    });

    delete agentData.password;
    delete agentData.linkedUser;
    delete agentData.loginAttempts;

    return responseDto({
      accessToken: otpToken,
      refreshToken: otpRefresh,
      user: agentData
    },
      'Email verified successfully',
      200,
    );
  }



  async registerCompany(data) {
    // ✅ Check if user already exists
    const existingUser = await this.beUserRepo.findByEmail(data.superAdminDetails.email);
    if (existingUser) return responseDto(null, "User already exists", 409);

    // ✅ Find or create company
    const existingCompany = await this.companyRepo.findByRcNumberOrEmail(
      data.registrationNumber,
      data.companyContactEmail
    );

  // todo: ensure you convert this to use transaction instead so if any one of the two fails we can rollback
    if (existingCompany) return responseDto(null, "Company Already registered", 409);
    let company = await this.companyRepo.create({
      name: data.companyName,
      registrationNumber: data.registrationNumber,
      address: data.address,
      industry: data.industry,
      website: data.website,
      taxId: data.taxId,
      phone: data.phoneNumber,
      companyContactEmail: data.companyContactEmail,
    });



    // ✅ Create SuperAdmin backoffice user
    const superAdmin = await this.beUserRepo.create({
      company: company._id,
      email: data.superAdminDetails.email,
      password: data.superAdminDetails.password,
      firstName: data.superAdminDetails.firstName,
      lastName: data.superAdminDetails.lastName,
      phoneNumber: data.superAdminDetails.phoneNumber,
      rights: [],
      role: "SUPERADMIN",
      status: "PENDING",
      agentCode: `ADM-${Date.now().toString().slice(-5)}`,
      kyc: { verified: false },
    });
    // ✅ Attach superadmin to company
    await this.companyRepo.addSuperAdmin(company._id, superAdmin._id);

    // ✅ Generate verification token
    const token = superAdmin.generateVerificationToken();
    await superAdmin.save();

    // ✅ Send verification email or OTP
    await this.sendOtp(data.superAdminDetails.email);
    delete superAdmin.password;
    delete superAdmin.linkedUser;
    delete superAdmin.loginAttempts;

    return responseDto(
      { company, superAdmin },
      "Company and SuperAdmin registered successfully",
      201
    );
  }


  async registerBackOfficeUser(data, creator) {
    const existingUser = await this.beUserRepo.findByEmail(data.email);
    if (existingUser) return responseDto(null, "User already exists", 409);

    const newUser = await this.beUserRepo.create({
      ...data,
      createdBy: creator._id,
      company: creator.company,
      agentCode: data.role === "AGENT" ? `AGT-${Date.now().toString().slice(-5)}` : `USR-${Date.now().toString().slice(-5)}`,
      status: "PENDING",
    });
    // Send OTP or verification email
    await this.authService.sendEmailVerification(data._id);
    await newUser.save();

    return responseDto(newUser, "Backoffice user registered", 201);
  }

  async enable2FA(user) {
    const secret = speakeasy.generateSecret();
    user.twoFA.secret = secret.base32;
    await user.save();
    return secret.otpauth_url;
  }

  async verify2FA(user, token) {
    const verified = speakeasy.totp.verify({
      secret: user.twoFA.secret,
      encoding: "base32",
      token,
    });
    if (!verified) return false;
    user.twoFA.enabled = true;
    await user.save();
    return true;
  }


  async loginAgent(email, password, agentCode) {
    const agent = await this.beUserRepo.findByEmailAndCode(email, agentCode);
    if (!agent) return responseDto(null, 'Invalid credentials', 401);

    if (agent.isLocked) {
      return responseDto(null, 'Account is temporarily locked. Try again later.', 403,);
    }


    // If password is not yet set
    if (!agent.password) {
      return responseDto(null, 'Password not set. Please set your password before logging in.', 403);
    }
    const isMatch = await agent.comparePassword(password);

    if (!isMatch) {
      await agent.incLoginAttempts();
      return responseDto(null, 'Invalid credentials', 401);
    }
    delete agent.password;
    const tokenPayload = {
      userId: agent._id.toString(),
      email: agent.email,
      roles: agent.roles || ['agent'],
      agentCode: agent.agentCode,
      isEmailVerified: true,
      accountType: agent.accountType || 'agent',
      company: agent.company ? agent.company.toString() : undefined,
    };

    const token = generateTokens.accessToken(tokenPayload);

    const refreshToken = generateTokens.refreshToken(tokenPayload);

    return responseDto({
      token,
      refreshToken,
      expiresIn: 10,
      agent
    }, 'Login successful', 200);
  }


  async loginAdminPortal(email, password, userCode) {
    const beUser = await this.beUserRepo.findByEmailAndCode(email, userCode);
    if (!beUser) return responseDto(null, 'Invalid credentials', 401);
    if (beUser.isLocked) {
      return responseDto(null, 'Account is temporarily locked. Try again later.', 403,);
    }


    // If password is not yet set
    if (!beUser.password) {
      return responseDto(null, 'Password not set. Please set your password before logging in.', 403);
    }
    const isMatch = await beUser.comparePassword(password);

    if (!isMatch) {
      await beUser.incLoginAttempts();
      return responseDto(null, 'Invalid Passowrd credentials', 401);
    }
    if (!beUser.rights.includes(RIGHTS.VIEW_ADMIN_PORTAL)) {
      return responseDto(null, 'You are not allowed to view this resource.', 403);
    }
    delete beUser.password;
    delete beUser.linkedUser;
    delete beUser.lockUntil;
    const tokenPayload = {
      userId: beUser._id.toString(),
      email: beUser.email,
      roles: beUser.role,
      rights: beUser.rights || [''],
      userCode: beUser.agentCode,
      isEmailVerified: beUser.emailVerified,
      status: beUser.status,
      company: beUser.company ? beUser.company.toString() : undefined,
    };

    const token = generateTokens.accessToken(tokenPayload);

    const refreshToken = generateTokens.refreshToken(tokenPayload);

    return responseDto({
      token,
      refreshToken,
      expiresIn: 10,
      beUser
    }, 'Login successful', 200);
  }

  async loginMobilePortal(email, password, agentCode) {
    const agent = await this.beUserRepo.findByEmailAndCode(email, agentCode);
    if (!agent) return responseDto(null, 'Invalid credentials', 401);

    if (agent.isLocked) {
      return responseDto(null, 'Account is temporarily locked. Try again later.', 403,);
    }


    // If password is not yet set
    if (!agent.password) {
      return responseDto(null, 'Password not set. Please set your password before logging in.', 403);
    }
    const isMatch = await agent.comparePassword(password);

    if (!isMatch) {
      await agent.incLoginAttempts();
      return responseDto(null, 'Invalid credentials', 401);
    }
    if (!agent.rights.includes("VIEW_CUSTOMER_PORTAL")) {
      return responseDto(null, 'You are not allowed to view this resource.', 403);
    }
    delete agent.password;
    const tokenPayload = {
      userId: agent._id.toString(),
      email: agent.email,
      roles: agent.roles || ['agent'],
      agentCode: agent.agentCode,
      isEmailVerified: true,
      accountType: agent.accountType || 'agent',
      company: agent.company ? agent.company.toString() : undefined,
    };

    const token = generateTokens.accessToken(tokenPayload);

    const refreshToken = generateTokens.refreshToken(tokenPayload);

    return responseDto({
      token,
      refreshToken,
      expiresIn: 10,
      agent
    }, 'Login successful', 200);
  }
  async linkToUser(agentId, userId) {
    const agent = await Agent.findById(agentId);
    const user = await User.findById(userId);
    if (!agent || !user) return responseDto(null, 'Agent or User not found', 404);

    agent.linkedUser = user._id;
    await agent.save();

    return responseDto(agent, 'User linked to agent');
  }

  async getAgentById(id) {
    const agent = await Agent.findById(id).populate('linkedUser');
    if (!agent) return responseDto(null, 'Agent not found', 404);
    return responseDto(agent, 'Agent retrieved', 200);
  }


  async setPassword(password, tempUser) {
    try {
      // Validate inputs
      if (!password) {
        throw new Error('Password is required');
      }

      if (password.length < 6) {
        throw new Error('Password must be at least 6 characters long');
      }

      if (!tempUser || !tempUser.userId) {
        throw new Error('Invalid or expired verification token');
      }

      // Check if temp token is for the right purpose
      if (tempUser.purpose !== 'otp') {
        throw new Error('Invalid token purpose for password setting');
      }

      // Find the agent
      const agent = await Agent.findById(tempUser.userId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Check if agent email matches token
      if (agent.email !== tempUser.email) {
        throw new Error('Token email mismatch');
      }

      // Update agent with new password and mark as verified
      const updatedAgent = await Agent.findByIdAndUpdate(
        tempUser.userId,
        {
          password: password,
          isEmailVerified: true,
          emailVerifiedAt: new Date(),
          isActive: true,
          // Clear any existing OTP data
          otp: null,
          otpExpiry: null,
          otpAttempts: 0,
          // Update timestamps
          updatedAt: new Date(),
          // If this is first password set, mark account as completed
          isProfileComplete: true,
          passwordSetAt: new Date()
        },
        {
          new: true,
          select: '-password -otp -otpExpiry' // Exclude sensitive fields
        }
      );

      if (!updatedAgent) {
        throw new Error('Failed to update password');
      }

      // Generate new access and refresh tokens
      const tokenPayload = {
        userId: agent._id.toString(),
        email: agent.email,
        roles: agent.roles || ['agent'],
        agenntCode: agent.agentCode,
        isEmailVerified: true,
        accountType: agent.accountType || 'agent'
      };

      const tokens = generateTokens.tokenPair(tokenPayload);

      // Log successful password set (for audit)
      console.log(`Password set successfully for agent: ${agent.email} at ${new Date().toISOString()}`);

      // Return success response with new tokens
      return responseDto(
        {
          message: 'Password set successfully',
          agent: {
            id: updatedAgent._id,
            email: updatedAgent.email,
            firstName: updatedAgent.firstName,
            lastName: updatedAgent.lastName,
            isEmailVerified: updatedAgent.isEmailVerified,
            isActive: updatedAgent.isActive,
            agenntCode: agent.agentCode,
            accountType: updatedAgent.accountType,
            createdAt: updatedAgent.createdAt
          },
          tokens: {
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
            tokenType: tokens.tokenType,
            expiresIn: tokens.expiresIn
          }
        },
        'Password set successfully. You can now access your account.',
        200
      );

    } catch (error) {
      console.error('Error in setPassword:', error);

      // Handle specific errors
      if (error.message.includes('Token') || error.message.includes('verification')) {
        throw new Error('Invalid or expired verification token. Please request a new OTP.');
      }

      if (error.message.includes('Agent not found')) {
        throw new Error('Account not found. Please contact support.');
      }

      if (error.message.includes('Password')) {
        throw error; // Re-throw password validation errors as-is
      }

      // Generic error for unexpected issues
      throw new Error('Failed to set password. Please try again or contact support.');
    }
  };

  /**
   * Alternative method for password reset (if user already has a password)
   * @param {string} newPassword - New password to set
   * @param {string} currentPassword - Current password for verification
   * @param {Object} user - Authenticated user from req.user
   * @returns {Object} Response with success message
   */
  async changePassword(newPassword, currentPassword, user) {
    try {
      // Validate inputs
      if (!newPassword || !currentPassword) {
        throw new Error('Both current and new passwords are required');
      }

      if (newPassword.length < 6) {
        throw new Error('New password must be at least 6 characters long');
      }

      if (newPassword === currentPassword) {
        throw new Error('New password must be different from current password');
      }

      // Find the agent
      const agent = await Agent.findById(user.userId);
      if (!agent) {
        throw new Error('Agent not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcrypt.compare(currentPassword, agent.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Hash the new password
      const saltRounds = 12;
      const hashedNewPassword = await bcrypt.hash(newPassword, saltRounds);

      // Update password
      await Agent.findByIdAndUpdate(
        user.userId,
        {
          password: hashedNewPassword,
          passwordChangedAt: new Date(),
          updatedAt: new Date()
        }
      );

      // Log password change (for audit)
      console.log(`Password changed successfully for agent: ${agent.email} at ${new Date().toISOString()}`);

      return responseDto(
        {
          message: 'Password changed successfully'
        },
        'Your password has been updated successfully.',
        200
      );

    } catch (error) {
      console.error('Error in changePassword:', error);
      throw error;
    }
  };

}

module.exports = new AgentService();
