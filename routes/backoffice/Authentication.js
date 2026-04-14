const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();
const agentService = require('../../services/AgentService');
const { validateRequest, authenticateTemp, authenticate } = require('../../middleware/authMiddleware');
const responseDto = require('../../utils/helpers/response_dto');
const { ROLE_RIGHTS } = require('../../models/Backoffice');

const passwordValidation = [
  body('password')
    .isLength({ min: 6 })
    .withMessage('Password must be at least 6 characters long')
    .matches(/^(?=.*[a-z])/)
    .withMessage('Password must contain at least one lowercase letter')
    .matches(/^(?=.*[A-Z])/)
    .withMessage('Password must contain at least one uppercase letter')
    .matches(/^(?=.*\d)/)
    .withMessage('Password must contain at least one number')
    .matches(/^(?=.*[!@#$%^&*(),.?":{}|<>])/)
    .withMessage('Password must contain at least one special character'),

  body('confirmPassword')
    .custom((value, { req }) => {
      if (value !== req.body.password) {
        throw new Error('Password confirmation does not match password');
      }
      return true;
    })
];

const companyValidationRules = [
  body("companyName")
    .notEmpty()
    .withMessage("Company name is required"),

  body("companyContactEmail")
    .isEmail()
    .withMessage("Valid email is required"),

  body("firstName")
    .notEmpty()
    .withMessage("First name is required"),

  body("lastName")
    .notEmpty()
    .withMessage("Last name is required"),

  body("phoneNumber")
    .notEmpty()
    .withMessage("Phone number is required"),

  body("address.street")
    .notEmpty()
    .withMessage("Street address is required"),
  body("address.country")
    .notEmpty()
    .withMessage("Country is required"),
  body("address.state")
    .notEmpty()
    .withMessage("State is required"),
  body("address.city")
    .notEmpty()
    .withMessage("City is required"),
  body("address.zipCode")
    .notEmpty()
    .withMessage("Zip code is required"),

  body("superAdminDetails.firstName")
    .notEmpty()
    .withMessage("Super admin first name is required"),
  body("superAdminDetails.lastName")
    .notEmpty()
    .withMessage("Super admin last name is required"),
  body("superAdminDetails.email")
    .isEmail()
    .withMessage("Super admin email must be valid"),
  body("superAdminDetails.password")
    .isStrongPassword()
    .withMessage("Password must be strong"),
  body("superAdminDetails.phoneNumber")
    .notEmpty()
    .withMessage("Super admin phone number is required"),

  body("registrationNumber")
    .notEmpty()
    .withMessage("Registration number is required"),

  body("taxId")
    .notEmpty()
    .withMessage("Tax ID is required"),

  body("industry")
    .notEmpty()
    .withMessage("Industry is required"),

  // website is optional but must be a URL if present
  body("website")
    .optional()
    .isURL()
    .withMessage("Website must be a valid URL"),

];


// Register agent
router.post(
  '/register',
  companyValidationRules,
  validateRequest,
  async (req, res) => {
    try {
      const result = await agentService.registerCompany(req.body);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);


// login agent
router.post(
  '/login',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('userCode').notEmpty().withMessage('Agent Code is required')

  ],
  validateRequest,
  async (req, res) => {
    try {
      const { email, password, userCode } = req.body;
      const result = await agentService.loginAdminPortal(email, password, userCode);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);


router.post(
  '/verify-company-superadmin',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('otp')
      .isLength({ min: 6, max: 6 })
      .withMessage('Password must be 6 characters long'),
    body('verificationUrl').notEmpty().withMessage('Verification UUID is required')

  ],
  validateRequest,
  async (req, res) => {
    try {
      const { verificationUrl, otp, email } = req.body;
      const result = await agentService.verifyCompanyMainSuperAdmin(verificationUrl, otp, email);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);

router.post(
  '/login-mobile-portal',
  [
    body('email').isEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters long'),
    body('agentCode').notEmpty().withMessage('Agent Code is required')

  ],
  validateRequest,
  async (req, res) => {
    try {
      const { email, password, agentCode } = req.body;
      const result = await agentService.loginMobilePortal(email, password, agentCode);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);

// Verify email with token
router.patch(
  '/verify-email',
  [
    body('otp').notEmpty().withMessage('OTP is required'),
    body('email').notEmpty().withMessage('Email Address is required'),

  ],
  validateRequest,
  async (req, res) => {
    try {
      const result = await agentService.verifyEmail(req.body);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);

// Set password
router.post(
  '/set-password',
  passwordValidation,
  validateRequest,
  authenticateTemp(['otp']),
  async (req, res) => {
    try {
      const { password } = req.body;

      const result = await agentService.setPassword(password, req.tempUser);

      res.status(result.status).json(result);
    } catch (err) {
      console.error('Set password error:', err);
      res.status(400).json(
        responseDto(
          null,
          err.message || 'Failed to set password',
          400,
          process.env.NODE_ENV === 'development' ? err : undefined
        )
      );
    }
  }
);

router.post(
  '/change-password',
  [
    body('currentPassword')
      .notEmpty()
      .withMessage('Current password is required'),
    ...passwordValidation
  ],
  authenticate, // Regular authentication for existing users
  validateRequest,
  async (req, res) => {
    try {
      const { newPassword, currentPassword } = req.body;

      const result = await agentService.changePassword(
        newPassword,
        currentPassword,
        req.user
      );

      res.status(result.status).json(result);
    } catch (err) {
      console.error('Change password error:', err);
      res.status(400).json(
        responseDto(
          null,
          err.message || 'Failed to change password',
          400
        )
      );
    }
  }
);

// Verify KYC
router.post(
  '/verify-kyc',
  [
    body('bvn').notEmpty().withMessage('BVN is required'),
    body('addressDoc').notEmpty().withMessage('Address document is required'),
  ],
  validateRequest,
  authenticate,
  async (req, res) => {
    try {
      const result = await agentService.verifyKYC(req.params.agentId, req.body);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);


// Get agent by ID
router.get(
  '/get-profile',
  authenticate,
  async (req, res) => {
    try {
      const result = await agentService.getAgentById(req.user.userId);
      res.status(result.status).json(result);
    } catch (err) {
      res.status(404).json(responseDto(null, err.message, 404, err));
    }
  }
);

module.exports = router;
