const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
// constants/rolesRights.js

// Define rights as constants
const RIGHTS = {
  VIEW_USERS: "VIEW_USERS",
  CREATE_USER: "CREATE_USER",
  EDIT_USER: "EDIT_USER",
  SUSPEND_USER: "SUSPEND_USER",
  ASSIGN_ROLE: "ASSIGN_ROLE",

  VIEW_ACCOUNTS: "VIEW_ACCOUNTS",
  CREATE_ACCOUNT: "CREATE_ACCOUNT",
  CREDIT_ACCOUNT: "CREDIT_ACCOUNT",
  DEBIT_ACCOUNT: "DEBIT_ACCOUNT",
  CLOSE_ACCOUNT: "CLOSE_ACCOUNT",

  VIEW_TRANSACTIONS: "VIEW_TRANSACTIONS",
  INITIATE_DEPOSIT: "INITIATE_DEPOSIT",
  INITIATE_WITHDRAWAL: "INITIATE_WITHDRAWAL",
  AUTHORIZE_TRANSACTIONS: "AUTHORIZE_TRANSACTIONS",
  REVERSE_TRANSACTION: "REVERSE_TRANSACTION",

  VIEW_GROUPS: "VIEW_GROUPS",
  CREATE_GROUP: "CREATE_GROUP",
  MANAGE_GROUP_CONTRIBUTIONS: "MANAGE_GROUP_CONTRIBUTIONS",
  APPROVE_GROUP_WITHDRAWALS: "APPROVE_GROUP_WITHDRAWALS",

  VIEW_LEDGER: "VIEW_LEDGER",
  POST_JOURNAL_ENTRY: "POST_JOURNAL_ENTRY",
  GENERATE_FINANCIAL_REPORTS: "GENERATE_FINANCIAL_REPORTS",
  RECONCILE_ACCOUNTS: "RECONCILE_ACCOUNTS",

  VIEW_KYC: "VIEW_KYC",
  APPROVE_KYC: "APPROVE_KYC",

  VIEW_AUDIT_LOGS: "VIEW_AUDIT_LOGS",

  VIEW_SETTINGS: "VIEW_SETTINGS",
  UPDATE_SETTINGS: "UPDATE_SETTINGS",
  MANAGE_API_KEYS: "MANAGE_API_KEYS",

  VIEW_BILLING: "VIEW_BILLING",
  MANAGE_BILLING: "MANAGE_BILLING",

  VIEW_ADMIN_PORTAL: "VIEW_ADMIN_PORTAL",
  VIEW_CUSTOMER_PORTAL: "VIEW_CUSTOMER_PORTAL",

  VIEW_TICKETS: "VIEW_TICKETS",
  RESOLVE_TICKETS: "RESOLVE_TICKETS",
};

// Define roles
const ROLES = {
  SUPERADMIN: "SUPERADMIN",
  ACCOUNTING: "ACCOUNTING",
  ADMIN: "ADMIN",
  AGENT: "AGENT",
  IT: "IT",
};

// Role to rights mapping
const ROLE_RIGHTS = {
  [ROLES.SUPERADMIN]: Object.values(RIGHTS), // full access
  [ROLES.ACCOUNTING]: [
    RIGHTS.VIEW_TRANSACTIONS,
    RIGHTS.AUTHORIZE_TRANSACTIONS,
    RIGHTS.REVERSE_TRANSACTION,
    RIGHTS.VIEW_ADMIN_PORTAL,
    RIGHTS.VIEW_LEDGER,
    RIGHTS.POST_JOURNAL_ENTRY,
    RIGHTS.GENERATE_FINANCIAL_REPORTS,
    RIGHTS.RECONCILE_ACCOUNTS,
  ],
  [ROLES.ADMIN]: [
    RIGHTS.VIEW_USERS,
    RIGHTS.EDIT_USER,
    RIGHTS.CREATE_USER,
    RIGHTS.SUSPEND_USER,
    RIGHTS.ASSIGN_ROLE,
    RIGHTS.VIEW_ACCOUNTS,
    RIGHTS.CREATE_ACCOUNT,
    RIGHTS.CREDIT_ACCOUNT,
    RIGHTS.DEBIT_ACCOUNT,
    RIGHTS.CLOSE_ACCOUNT,
    RIGHTS.VIEW_TRANSACTIONS,
    RIGHTS.VIEW_GROUPS,
    RIGHTS.CREATE_GROUP,
    RIGHTS.MANAGE_GROUP_CONTRIBUTIONS,
    RIGHTS.APPROVE_GROUP_WITHDRAWALS,
    RIGHTS.VIEW_KYC,
    RIGHTS.APPROVE_KYC,
    RIGHTS.VIEW_ADMIN_PORTAL,
    RIGHTS.VIEW_TICKETS,
    RIGHTS.RESOLVE_TICKETS,
  ],
  [ROLES.AGENT]: [
    RIGHTS.CREATE_ACCOUNT,
    RIGHTS.VIEW_ACCOUNTS,
    RIGHTS.VIEW_CUSTOMER_PORTAL,
    RIGHTS.INITIATE_DEPOSIT,
    RIGHTS.INITIATE_WITHDRAWAL,
    RIGHTS.VIEW_TRANSACTIONS,
    RIGHTS.VIEW_ACCOUNTS,
  ],
  [ROLES.IT]: [
    RIGHTS.VIEW_USERS,
    RIGHTS.CREATE_USER,
    RIGHTS.VIEW_AUDIT_LOGS,
    RIGHTS.VIEW_ADMIN_PORTAL,
    RIGHTS.VIEW_SETTINGS,
    RIGHTS.UPDATE_SETTINGS,
    RIGHTS.MANAGE_API_KEYS,
  ],
};



// const ROLE_RIGHTS = {
//   SUPERADMIN: [
//     "VIEW_USERS",
//     "CREATE_USER",
//     "EDIT_USER",
//     "SUSPEND_USER",
//     "ASSIGN_ROLE",
//     "VIEW_ACCOUNTS",
//     "CREATE_ACCOUNT",
//     "CREDIT_ACCOUNT",
//     "DEBIT_ACCOUNT",
//     "CLOSE_ACCOUNT",
//     "VIEW_TRANSACTIONS",
//     "INITIATE_DEPOSIT",
//     "INITIATE_WITHDRAWAL",
//     "AUTHORIZE_TRANSACTIONS",
//     "REVERSE_TRANSACTION",
//     "VIEW_GROUPS",
//     "CREATE_GROUP",
//     "MANAGE_GROUP_CONTRIBUTIONS",
//     "APPROVE_GROUP_WITHDRAWALS",
//     "VIEW_LEDGER",
//     "POST_JOURNAL_ENTRY",
//     "GENERATE_FINANCIAL_REPORTS",
//     "RECONCILE_ACCOUNTS",
//     "VIEW_KYC", "APPROVE_KYC",
//     "VIEW_AUDIT_LOGS",
//     "VIEW_SETTINGS",
//     "UPDATE_SETTINGS",
//     "MANAGE_API_KEYS",
//     "VIEW_BILLING",
//     "MANAGE_BILLING",
//     "VIEW_ADMIN_PORTAL",
//     "VIEW_TICKETS",
//     "RESOLVE_TICKETS",
//   ],
//   ACCOUNTING: [
//     "VIEW_TRANSACTIONS",
//     "AUTHORIZE_TRANSACTIONS",
//     "REVERSE_TRANSACTION",
//     "VIEW_ADMIN_PORTAL",
//     "VIEW_LEDGER", "POST_JOURNAL_ENTRY",
//     "GENERATE_FINANCIAL_REPORTS",
//     "RECONCILE_ACCOUNTS"
//   ],
//   ADMIN: [
//     "VIEW_USERS",
//     "EDIT_USER",
//     "SUSPEND_USER",
//     "ASSIGN_ROLE",
//     "VIEW_ACCOUNTS",
//     "CREATE_ACCOUNT",
//     "CREDIT_ACCOUNT",
//     "DEBIT_ACCOUNT",
//     "CLOSE_ACCOUNT",
//     "VIEW_TRANSACTIONS",
//     "VIEW_GROUPS",
//     "CREATE_GROUP",
//     "MANAGE_GROUP_CONTRIBUTIONS",
//     "APPROVE_GROUP_WITHDRAWALS",
//     "VIEW_KYC",
//     "APPROVE_KYC",
//     "VIEW_ADMIN_PORTAL",
//     "VIEW_TICKETS",
//     "RESOLVE_TICKETS"
//   ],
//   AGENT: [
//     "CREATE_USER",
//     "VIEW_USERS",
//     "VIEW_CUSTOMER_PORTAL",
//     "INITIATE_DEPOSIT",
//     "INITIATE_WITHDRAWAL",
//     "VIEW_TRANSACTIONS",
//     "VIEW_ACCOUNTS"
//   ],
//   IT: [
//     "VIEW_USERS",
//     "VIEW_AUDIT_LOGS",
//     "VIEW_ADMIN_PORTAL",
//     "VIEW_SETTINGS",
//     "UPDATE_SETTINGS",
//     "MANAGE_API_KEYS"
//   ],
// };

const backofficeUserSchema = new mongoose.Schema(
  {
    company: { type: mongoose.Schema.Types.ObjectId, ref: "Company", required: true },

    email: {
      type: String,
      unique: true,
      required: true,
      lowercase: true,
      trim: true,
    },
    phoneNumber: {
      type: String,
      required: true,
      trim: true,
      set: (v) => v.replace(/\s+/g, ""),
    },
    password: { type: String },

    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },

    agentCode: {
      type: String,
      unique: true,
      required: true,
      uppercase: true,
      index: true,
    },

    role: {
      type: String,
      enum: ["SUPERADMIN", "ACCOUNTING", "ADMIN", "AGENT", "IT"],
      required: true,
      uppercase: true,
    },

    // Customizable rights (defaulted from ROLE_RIGHTS)
    rights: [{ type: String }],

    kyc: {
      bvn: String,
      addressProofUrl: String,
      verified: { type: Boolean, default: false },
    },

    loginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date },

    emailVerified: { type: Boolean, default: false },
    verificationToken: String,

    linkedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },

    otp: {
      code: String,
      expiresAt: Date,
    },

    twoFA: {
      secret: String,
      enabled: { type: Boolean, default: false },
    },

    authPinHash: { type: String },
    authPinSetAt: { type: Date },

    status: {
      type: String,
      enum: ["ACTIVE", "INACTIVE", "PENDING"],
      default: "PENDING",
    },
    verifiedAt: Date,

    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "BackofficeUser" },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "BackofficeUser" },

    deletedAt: Date,
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Auto-assign default rights only if none provided
backofficeUserSchema.pre("save", function (next) {
  if (this.isModified("role") && (!this.rights || this.rights.length === 0)) {
    this.rights = ROLE_RIGHTS[this.role] || [];
  }
  next();
});

// Virtual: account locked check
backofficeUserSchema.virtual("isLocked").get(function () {
  return !!(this.lockUntil && this.lockUntil > Date.now());
});

// Password hashing
backofficeUserSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

// Compare password
backofficeUserSchema.methods.comparePassword = function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

backofficeUserSchema.methods.setAuthPin = async function (pin) {
  const salt = await bcrypt.genSalt(12);
  this.authPinHash = await bcrypt.hash(String(pin), salt);
  this.authPinSetAt = new Date();
};

backofficeUserSchema.methods.verifyAuthPin = function (pin) {
  if (!pin || !this.authPinHash) return false;
  return bcrypt.compare(String(pin), this.authPinHash);
};

// Increment login attempts
backofficeUserSchema.methods.incLoginAttempts = function () {
  if (this.lockUntil && this.lockUntil < Date.now()) {
    return this.updateOne({ $unset: { lockUntil: 1 }, $set: { loginAttempts: 1 } });
  }
  const updates = { $inc: { loginAttempts: 1 } };
  if (this.loginAttempts + 1 >= 5 && !this.isLocked) {
    updates.$set = { lockUntil: Date.now() + 2 * 60 * 60 * 1000 };
  }
  return this.updateOne(updates);
};

// Reset login attempts
backofficeUserSchema.methods.resetLoginAttempts = function () {
  return this.updateOne({ $set: { loginAttempts: 0 }, $unset: { lockUntil: 1 } });
};

// Generate email verification token
backofficeUserSchema.methods.generateVerificationToken = function () {
  this.verificationToken = crypto.randomBytes(32).toString("hex");
  return this.verificationToken;
};

module.exports = mongoose.model("BackofficeUser", backofficeUserSchema);
module.exports.ROLE_RIGHTS = ROLE_RIGHTS;
module.exports.RIGHTS = RIGHTS;
module.exports.ROLES = ROLES;
