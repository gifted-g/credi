const mongoose = require('mongoose');
const Company = require('../models/company');
const CustomerAccount = require('../models/CustomerAccount');
const Customer = require('../models/Customer');
const Transaction = require('../models/Transaction');
const BackofficeUser = require('../models/Backoffice');
const PhoneOtp = require('../models/PhoneOtp');
const SupportChatSession = require('../models/SupportChatSession');
const { normalizePhone } = require('../utils/phone');
const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const { generateTokens, TOKEN_CONFIG } = require('../middleware/authMiddleware');
const responseDto = require('../utils/helpers/response_dto');

function generateOtpCode(length = 6) {
  return crypto.randomInt(10 ** (length - 1), 10 ** length).toString();
}

async function resolveCompany(tenancy) {
  if (tenancy == null || tenancy === '') return null;
  const t = String(tenancy).trim();
  if (mongoose.Types.ObjectId.isValid(t) && String(new mongoose.Types.ObjectId(t)) === t) {
    return Company.findOne({ _id: t, isActive: { $ne: false } });
  }
  return Company.findOne({
    isActive: { $ne: false },
    $or: [{ slug: t.toLowerCase() }, { name: t }],
  });
}

function tenancyKey(company) {
  if (!company) return null;
  return company.slug || String(company._id);
}

function publicUser(account, company) {
  return {
    tenancy: tenancyKey(company),
    firstName: account.firstName,
    lastName: account.lastName,
    occupation: account.occupation,
    email: account.email || null,
    phone: account.phoneNumber,
    agent: account.agentRef || null,
    addressLine: account.addressLine,
    city: account.city,
    state: account.state,
    country: account.country,
    employmentType: account.employmentType,
    yearsOfOperation: account.yearsOfOperation,
    settings: account.settings,
    creditScore: account.creditScore,
    kyc: account.kyc,
  };
}

async function tryLinkCustomerRecord(companyId, phoneNumber) {
  return Customer.findOne({
    company: companyId,
    phoneNumber,
  }).select('_id');
}

class CustomerAppService {
  async listAgentsForTenancy(tenancyValue) {
    const company = await resolveCompany(tenancyValue);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }

    const agents = await BackofficeUser.find({
      company: company._id,
      isDeleted: { $ne: true },
      status: 'ACTIVE',
      role: 'AGENT',
    })
      .select('firstName lastName agentCode')
      .sort({ firstName: 1, lastName: 1 })
      .limit(200)
      .lean();

    const data = agents.map((a) => ({
      firstName: a.firstName,
      lastName: a.lastName,
      agentCode: a.agentCode,
      agent: a.agentCode,
    }));

    return responseDto(
      { tenancy: tenancyKey(company), agents: data },
      'Agents retrieved',
      200
    );
  }

  async listTenancies() {
    const rows = await Company.find({ isActive: { $ne: false } })
      .select('name slug _id')
      .sort({ name: 1 })
      .lean();
    const data = rows.map((c) => ({
      id: String(c._id),
      name: c.name,
      slug: c.slug || null,
      tenancy: c.slug || String(c._id),
    }));
    return responseDto(data, 'Tenancies retrieved', 200);
  }

  async signUp(body) {
    const company = await resolveCompany(body.tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }

    const phoneNumber = normalizePhone(body.phone);
    if (!phoneNumber) {
      return responseDto(null, 'Valid phone is required', 400);
    }

    const exists = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    });
    if (exists) {
      return responseDto(null, 'An account with this phone already exists for this tenancy', 409);
    }

    const linked = await tryLinkCustomerRecord(company._id, phoneNumber);

    const doc = new CustomerAccount({
      company: company._id,
      phoneNumber,
      password: body.password,
      firstName: body.firstName,
      lastName: body.lastName,
      occupation: body.occupation || '',
      email: body.email || undefined,
      addressLine: body.addressLine || '',
      city: body.city || '',
      state: body.state || '',
      country: body.country || '',
      employmentType: body.employmentType || '',
      yearsOfOperation:
        body.yearsOfOperation !== undefined && body.yearsOfOperation !== null
          ? String(body.yearsOfOperation)
          : '',
      agentRef: body.agent ? String(body.agent).trim().toUpperCase() : '',
      linkedCustomer: linked ? linked._id : null,
    });

    await doc.save();

    const tokens = generateTokens.customerTokenPair({
      accountId: String(doc._id),
      company: String(company._id),
      phone: doc.phoneNumber,
    });

    const acc = await CustomerAccount.findById(doc._id);
    return responseDto(
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenType: tokens.tokenType,
        expiresIn: tokens.expiresIn,
        user: publicUser(acc, company),
      },
      'Sign up successful',
      201
    );
  }

  async signIn(body) {
    const company = await resolveCompany(body.tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }

    const phoneNumber = normalizePhone(body.phone);
    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    }).select('+password');

    if (!account) {
      return responseDto(null, 'Invalid phone or password', 401);
    }

    const ok = await account.comparePassword(body.password);
    if (!ok) {
      return responseDto(null, 'Invalid phone or password', 401);
    }

    const tokens = generateTokens.customerTokenPair({
      accountId: String(account._id),
      company: String(company._id),
      phone: account.phoneNumber,
    });

    const acc = await CustomerAccount.findById(account._id);
    return responseDto(
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenType: tokens.tokenType,
        expiresIn: tokens.expiresIn,
        user: publicUser(acc, company),
      },
      'Sign in successful',
      200
    );
  }

  async refreshTokens(refreshToken) {
    if (!refreshToken || typeof refreshToken !== 'string') {
      return responseDto(null, 'refreshToken is required', 400);
    }

    let decoded;
    try {
      decoded = jwt.verify(refreshToken, TOKEN_CONFIG.CUSTOMER_REFRESH.secret, {
        issuer: TOKEN_CONFIG.CUSTOMER_REFRESH.issuer,
        audience: TOKEN_CONFIG.CUSTOMER_REFRESH.audience,
      });
    } catch (e) {
      return responseDto(null, 'Invalid or expired refresh token', 401);
    }

    if (decoded.type !== 'refresh' || !decoded.accountId) {
      return responseDto(null, 'Invalid refresh token', 401);
    }

    const account = await CustomerAccount.findById(decoded.accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    const payload = {
      accountId: String(account._id),
      company: String(account.company),
      phone: account.phoneNumber,
    };

    const tokens = generateTokens.customerTokenPair(payload);
    return responseDto(
      {
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
        tokenType: tokens.tokenType,
        expiresIn: tokens.expiresIn,
      },
      'Tokens refreshed',
      200
    );
  }

  signOut() {
    return responseDto({ signedOut: true }, 'Signed out', 200);
  }

  async getSettings(accountId) {
    const account = await CustomerAccount.findById(accountId).select('settings');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    return responseDto({ settings: account.settings || {} }, 'OK', 200);
  }

  async me(accountId) {
    const account = await CustomerAccount.findById(accountId).populate('company', 'name slug _id');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    const company = account.company;
    return responseDto(
      {
        user: publicUser(account, company),
        accountId: String(account._id),
      },
      'OK',
      200
    );
  }

  async updateProfile(accountId, body) {
    const allowed = ['firstName', 'lastName', 'email'];
    const update = {};
    for (const k of allowed) {
      if (body[k] !== undefined) update[k] = body[k];
    }
    if (update.email === '') update.email = undefined;

    const updated = await CustomerAccount.findByIdAndUpdate(accountId, update, {
      new: true,
      runValidators: true,
    });

    if (!updated) {
      return responseDto(null, 'Account not found', 404);
    }

    const account = await CustomerAccount.findById(updated._id).populate('company', 'name slug _id');
    return responseDto(
      { user: publicUser(account, account.company) },
      'Profile updated',
      200
    );
  }

  async changePassword(accountId, currentPassword, newPassword) {
    const account = await CustomerAccount.findById(accountId).select('+password');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    const ok = await account.comparePassword(currentPassword);
    if (!ok) {
      return responseDto(null, 'Current password is incorrect', 400);
    }
    account.password = newPassword;
    await account.save();
    return responseDto(null, 'Password changed', 200);
  }

  async sendPhoneOtp(phone, tenancy, type) {
    const company = await resolveCompany(tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }
    const phoneNumber = normalizePhone(phone);
    if (!phoneNumber) {
      return responseDto(null, 'Valid phone is required', 400);
    }

    const code = generateOtpCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await PhoneOtp.create({
      phone: phoneNumber,
      company: company._id,
      code,
      type,
      expiresAt,
    });

    console.log(`[PhoneOtp:${type}] ${phoneNumber} @ ${company._id} code=${code}`);

    return responseDto({ sent: true }, 'OTP sent', 200);
  }

  async verifyPhoneOtp(phone, tenancy, code, type) {
    const company = await resolveCompany(tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }
    const phoneNumber = normalizePhone(phone);
    const record = await PhoneOtp.findOne({
      phone: phoneNumber,
      company: company._id,
      type,
      isUsed: false,
    }).sort({ createdAt: -1 });

    if (!record) {
      return responseDto(null, 'OTP not found', 404);
    }
    if (record.expiresAt < new Date()) {
      return responseDto(null, 'OTP expired', 400);
    }
    if (record.code !== String(code).trim()) {
      record.attempts += 1;
      await record.save();
      return responseDto(null, 'Invalid code', 401);
    }

    record.isUsed = true;
    await record.save();
    return responseDto({ verified: true }, 'OTP verified', 200);
  }

  async forgotPasswordRequest(phone, tenancy) {
    const company = await resolveCompany(tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }
    const phoneNumber = normalizePhone(phone);
    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    });
    if (!account) {
      return responseDto({ sent: true }, 'If the phone is registered, an OTP was sent', 200);
    }
    return this.sendPhoneOtp(phone, tenancy, 'forgot_password');
  }

  async forgotPasswordVerifyOtp(phone, tenancy, code) {
    const company = await resolveCompany(tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }
    const phoneNumber = normalizePhone(phone);
    const record = await PhoneOtp.findOne({
      phone: phoneNumber,
      company: company._id,
      type: 'forgot_password',
      isUsed: false,
    }).sort({ createdAt: -1 });

    if (!record) {
      return responseDto(null, 'OTP not found', 404);
    }
    if (record.expiresAt < new Date()) {
      return responseDto(null, 'OTP expired', 400);
    }
    if (record.code !== String(code).trim()) {
      record.attempts += 1;
      await record.save();
      return responseDto(null, 'Invalid code', 401);
    }

    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    });
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    record.isUsed = true;
    await record.save();

    const resetToken = generateTokens.tempToken(
      {
        accountId: String(account._id),
        company: String(company._id),
        phone: phoneNumber,
      },
      'customer_password_reset',
      '15m'
    );

    return responseDto({ verified: true, resetToken }, 'OTP verified', 200);
  }

  async resetPasswordWithTempToken(tempToken, newPassword) {
    let decoded;
    try {
      decoded = jwt.verify(tempToken, TOKEN_CONFIG.TEMP_TOKEN.secret, {
        issuer: TOKEN_CONFIG.TEMP_TOKEN.issuer,
        audience: TOKEN_CONFIG.TEMP_TOKEN.audience,
      });
    } catch (e) {
      return responseDto(null, 'Invalid or expired reset token', 401);
    }
    if (decoded.type !== 'temp' || decoded.purpose !== 'customer_password_reset' || !decoded.accountId) {
      return responseDto(null, 'Invalid reset token', 401);
    }

    const account = await CustomerAccount.findById(decoded.accountId).select('+password');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    account.password = newPassword;
    await account.save();
    return responseDto(null, 'Password reset successful', 200);
  }

  async resetPasswordOneShot(body) {
    const company = await resolveCompany(body.tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }
    const phoneNumber = normalizePhone(body.phone);

    const record = await PhoneOtp.findOne({
      phone: phoneNumber,
      company: company._id,
      type: 'forgot_password',
      isUsed: false,
    }).sort({ createdAt: -1 });

    if (!record) {
      return responseDto(null, 'OTP not found or already used', 404);
    }
    if (record.expiresAt < new Date()) {
      return responseDto(null, 'OTP expired', 400);
    }
    if (record.code !== String(body.code).trim()) {
      record.attempts += 1;
      await record.save();
      return responseDto(null, 'Invalid code', 401);
    }

    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    }).select('+password');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    record.isUsed = true;
    await record.save();

    account.password = body.newPassword;
    await account.save();
    return responseDto(null, 'Password reset successful', 200);
  }

  _applyKycImage(account, image) {
    if (image.startsWith('http://') || image.startsWith('https://')) {
      account.kyc.selfieUrl = image;
      account.kyc.selfieData = '';
    } else {
      account.kyc.selfieUrl = '';
      account.kyc.selfieData = image;
    }
    account.kyc.status = 'pending';
  }

  async saveKycSelfie(accountId, image) {
    if (!image || typeof image !== 'string') {
      return responseDto(null, 'image is required', 400);
    }
    if (image.length > 800_000) {
      return responseDto(null, 'image payload too large', 400);
    }

    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    this._applyKycImage(account, image);
    await account.save();

    return responseDto({ kyc: account.kyc }, 'Selfie received', 200);
  }

  /** Unauthenticated KYC upload: identify account by tenancy + phone. */
  async saveKycSelfiePublic(tenancy, phone, image) {
    if (!image || typeof image !== 'string') {
      return responseDto(null, 'image is required', 400);
    }
    if (image.length > 800_000) {
      return responseDto(null, 'image payload too large', 400);
    }

    const company = await resolveCompany(tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }

    const phoneNumber = normalizePhone(phone);
    if (!phoneNumber) {
      return responseDto(null, 'Valid phone is required', 400);
    }

    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    });
    if (!account) {
      return responseDto(null, 'Account not found for this phone and tenancy', 404);
    }

    this._applyKycImage(account, image);
    await account.save();

    return responseDto({ kyc: account.kyc }, 'Selfie received', 200);
  }

  async updateNotificationSettings(accountId, body) {
    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    const n = account.settings.notifications;
    if (body.pushNotifications !== undefined) n.pushNotifications = !!body.pushNotifications;
    if (body.smsNotifications !== undefined) n.smsNotifications = !!body.smsNotifications;
    if (body.savingsReminder !== undefined) n.savingsReminder = !!body.savingsReminder;
    await account.save();
    return responseDto({ settings: account.settings }, 'Notification settings saved', 200);
  }

  async updateSecuritySettings(accountId, body) {
    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    if (body.biometricLogin !== undefined) {
      account.settings.security.biometricLogin = !!body.biometricLogin;
    }
    await account.save();
    return responseDto({ settings: account.settings }, 'Security settings saved', 200);
  }

  async getAgentMe(accountId) {
    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    if (!account.agentRef) {
      return responseDto(null, 'No agent linked', 404);
    }
    const code = String(account.agentRef).trim().toUpperCase();
    const agent = await BackofficeUser.findOne({
      company: account.company,
      agentCode: code,
    }).select('firstName lastName email phoneNumber agentCode role');

    if (!agent) {
      return responseDto(null, 'Agent not found', 404);
    }
    return responseDto(agent, 'OK', 200);
  }

  async getCreditScore(accountId) {
    const account = await CustomerAccount.findById(accountId).select('creditScore');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    return responseDto({ creditScore: account.creditScore }, 'OK', 200);
  }

  async listNotifications(accountId) {
    const account = await CustomerAccount.findById(accountId).select('notifications');
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    const list = (account.notifications || []).sort(
      (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
    );
    return responseDto(list, 'OK', 200);
  }

  async markNotificationRead(accountId, id) {
    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }
    const sub = account.notifications.id(id);
    if (!sub) {
      return responseDto(null, 'Notification not found', 404);
    }
    sub.read = true;
    await account.save();
    return responseDto(null, 'Updated', 200);
  }

  async markAllNotificationsRead(accountId) {
    const acc = await CustomerAccount.findById(accountId);
    if (!acc) {
      return responseDto(null, 'Account not found', 404);
    }
    (acc.notifications || []).forEach((n) => {
      n.read = true;
    });
    await acc.save();
    return responseDto(null, 'All marked read', 200);
  }

  async getAccounts(accountId) {
    const account = await CustomerAccount.findById(accountId);
    if (!account) {
      return responseDto(null, 'Account not found', 404);
    }

    if (!account.linkedCustomer) {
      return responseDto(
        [
          {
            id: 'primary',
            name: 'Wallet',
            balance: 0,
            currency: 'NGN',
            linked: false,
          },
        ],
        'OK',
        200
      );
    }

    const cid = account.linkedCustomer;
    const company = account.company;
    const agg = await Transaction.aggregate([
      {
        $match: {
          customerId: new mongoose.Types.ObjectId(cid),
          company: new mongoose.Types.ObjectId(company),
          status: 'Completed',
        },
      },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]);

    let balance = 0;
    for (const row of agg) {
      if (row._id === 'Deposit') balance += row.total;
      if (row._id === 'Withdrawal') balance -= row.total;
      if (row._id === 'Advance') balance += row.total;
    }

    return responseDto(
      [
        {
          id: String(cid),
          name: 'Wallet',
          balance,
          currency: 'NGN',
          linked: true,
        },
      ],
      'OK',
      200
    );
  }

  async getRecentTransactions(accountId, limit = 20) {
    const account = await CustomerAccount.findById(accountId);
    if (!account || !account.linkedCustomer) {
      return responseDto([], 'OK', 200);
    }

    const rows = await Transaction.find({
      customerId: account.linkedCustomer,
      company: account.company,
    })
      .sort({ createdAt: -1 })
      .limit(Math.min(Number(limit) || 20, 100))
      .lean();

    return responseDto(rows, 'OK', 200);
  }

  async getAccountTransactions(accountId, query) {
    const account = await CustomerAccount.findById(accountId);
    if (!account || !account.linkedCustomer) {
      return responseDto({ transactions: [], total: 0, page: 1, pages: 0 }, 'OK', 200);
    }

    const page = Math.max(1, parseInt(query.page, 10) || 1);
    const pageSize = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 20));
    const skip = (page - 1) * pageSize;

    const filter = {
      customerId: account.linkedCustomer,
      company: account.company,
    };

    const [transactions, total] = await Promise.all([
      Transaction.find(filter).sort({ createdAt: -1 }).skip(skip).limit(pageSize).lean(),
      Transaction.countDocuments(filter),
    ]);

    return responseDto(
      {
        transactions,
        total,
        page,
        pages: Math.ceil(total / pageSize) || 0,
      },
      'OK',
      200
    );
  }

  async createSupportChatSession(body) {
    const company = await resolveCompany(body.tenancy);
    if (!company) {
      return responseDto(null, 'Unknown or inactive tenancy', 404);
    }

    const phoneNumber = normalizePhone(body.phone);
    if (!phoneNumber) {
      return responseDto(null, 'Valid phone is required', 400);
    }

    const account = await CustomerAccount.findOne({
      company: company._id,
      phoneNumber,
    }).select('_id');

    const initial =
      body.initialMessage != null && body.initialMessage !== ''
        ? String(body.initialMessage).trim()
        : body.message != null
          ? String(body.message).trim()
          : '';

    const session = await SupportChatSession.create({
      company: company._id,
      phone: phoneNumber,
      account: account ? account._id : null,
      topic: body.topic != null ? String(body.topic).trim() : '',
      initialMessage: initial,
      channel: body.channel != null ? String(body.channel).trim() : 'in_app',
      status: 'open',
    });

    return responseDto(
      {
        sessionId: String(session._id),
        tenancy: tenancyKey(company),
        phone: phoneNumber,
        status: session.status,
        channel: session.channel,
        createdAt: session.createdAt,
      },
      'Support chat session created',
      201
    );
  }
}

module.exports = new CustomerAppService();
