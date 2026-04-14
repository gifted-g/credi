const BeUser = require('../../models/Backoffice');
const crypto = require('crypto');
const { sendVerificationEmail } = require('../../services/EmailService');




exports.registerCompany = async (req, res) => {
  try {
    const result = await service.registerCompany(req.body);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(500).json(responseDto(null, err.message, 500, err));
  }
};

exports.registerBackOfficeUser = async (req, res) => {
  try {
    const result = await service.registerBackOfficeUser(req.body, req.user.id);
    res.status(result.status).json(result);
  } catch (err) {
    res.status(500).json(responseDto(null, err.message, 500, err));
  }
};

exports.enable2FA = async (req, res) => {
  try {
    const url = await service.enable2FA(req.user);
    res.json(responseDto({ otpauth_url: url }, "2FA setup initiated", 200));
  } catch (err) {
    res.status(500).json(responseDto(null, err.message, 500, err));
  }
};

exports.verify2FA = async (req, res) => {
  try {
    const { token } = req.body;
    const success = await service.verify2FA(req.user, token);
    if (!success)
      return res.status(400).json(responseDto(null, "Invalid 2FA token", 400));
    res.json(responseDto(null, "2FA enabled successfully", 200));
  } catch (err) {
    res.status(500).json(responseDto(null, err.message, 500, err));
  }
};


exports.registerCompnay = async (data) => {
  const agent = new BeUser(data);
  const emailToken = agent.generateEmailVerificationToken();
  await agent.save();

  const verifyUrl = `https://yourapp.com/verify-email?token=${emailToken}`;

  await sendVerificationEmail(
    agent.email,
    verifyUrl
    // subject: 'Verify Your Email',
    // text: `Click the link to verify your email: ${verifyUrl}`
  );

  return { message: 'Verification email sent', agentId: agent._id };
};




exports.registerUser = async (data) => {
  const agent = new BeUser(data);
  const emailToken = agent.generateEmailVerificationToken();
  await agent.save();

  const verifyUrl = `https://yourapp.com/verify-email?token=${emailToken}`;

  await sendVerificationEmail(
    // to:
    agent.email,
    verifyUrl
    // subject: 'Verify Your Email',
    // text: `Click the link to verify your email: ${verifyUrl}`
    // }
  );

  return { message: 'Verification email sent', agentId: agent._id };
};

exports.verifyEmail = async (token) => {
  const hashed = crypto.createHash('sha256').update(token).digest('hex');
  const agent = await BeUser.findOne({
    emailVerificationToken: hashed,
    emailVerificationExpires: { $gt: Date.now() }
  });

  if (!agent) throw new Error('Invalid or expired token');
  agent.isEmailVerified = true;
  agent.emailVerificationToken = undefined;
  agent.emailVerificationExpires = undefined;
  await agent.save();
};

exports.setPassword = async (agentId, newPassword) => {
  const agent = await BeUser.findById(agentId);
  if (!agent) throw new Error('BeUser not found');
  agent.password = newPassword;
  await agent.save();
};

exports.verifyKYC = async (agentId, { bvn, addressDoc }) => {
  const agent = await BeUser.findById(agentId);
  if (!agent) throw new Error('BeUser not found');

  if (bvn) {
    agent.bvn = bvn;
    agent.bvnVerified = true; // Simulate for now
  }

  if (addressDoc) {
    agent.addressVerification = {
      doc: addressDoc,
      status: 'pending'
    };
  }

  await agent.save();
};
