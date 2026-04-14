const express = require('express');
const { body, param, query, validationResult } = require('express-validator');
const router = express.Router();
const agentService = require('../../services/AgentService');
const { validateRequest, authenticateTemp, authenticate } = require('../../middleware/authMiddleware');
const responseDto = require('../../utils/helpers/response_dto');
const { ROLE_RIGHTS, RIGHTS } = require('../../models/Backoffice');
const { checkRights } = require('../../middleware/auth.middleware');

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




const allRights = [...new Set(Object.values(ROLE_RIGHTS).flat())];

const createBackofficeUserValidation = [
  body("firstName").notEmpty().withMessage("First name is required"),
  body("lastName").notEmpty().withMessage("Last name is required"),
  body("email").isEmail().withMessage("Valid email is required"),
  body("phoneNumber").notEmpty().withMessage("Phone number is required"),

  // Auto-generate if you don't want admin to set it manually
  body("agentCode")
    .optional()
    .isString()
    .withMessage("Agent code must be a string"),

  body("role")
    .notEmpty()
    .withMessage("Role is required")
    .isIn(Object.keys(ROLE_RIGHTS))
    .withMessage(`Role must be one of: ${Object.keys(ROLE_RIGHTS).join(", ")}`),

  // Rights are optional, but if provided, they must be valid
  body("rights")
    .optional()
    .isArray()
    .withMessage("Rights must be an array")
    .custom((rights) => {
      const invalid = rights.filter((r) => !allRights.includes(r));
      if (invalid.length > 0) {
        throw new Error(`Invalid rights: ${invalid.join(", ")}`);
      }
      return true;
    }),
];

// router.post("/register", auth, rbac("SUPERADMIN"), controller.register);
// router.post("/login", controller.login);
// router.get("/", auth, rbac(["SUPERADMIN", "ADMIN"]), controller.list);

// // 2FA
// router.post("/2fa/setup", auth, controller.enable2FA);
// router.post("/2fa/verify", auth, controller.verify2FA);




router.post(
  '/create-backoffice',
  checkRights([RIGHTS.CREATE_USER]),
  createBackofficeUserValidation,
  validateRequest,
  async (req, res) => {
    try {
      console.log("req.user?? ", req.user);
      const result = await agentService.registerBackOfficeUser(req.body, req.user);
      console.log('result.... ', result);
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


// login agent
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

// Set / change auth PIN (required for pump in/out authorization)
router.post(
  '/auth-pin/set',
  checkRights([]),
  [
    body('authPin').notEmpty().isString().isLength({ min: 4, max: 12 }),
    body('confirmAuthPin')
      .optional()
      .custom((v, { req }) => {
        if (typeof v !== 'undefined' && v !== req.body.authPin) {
          throw new Error('confirmAuthPin does not match authPin');
        }
        return true;
      }),
  ],
  validateRequest,
  async (req, res) => {
    try {
      await req.user.setAuthPin(req.body.authPin);
      await req.user.save();
      return res.status(200).json(
        responseDto(
          { authPinSetAt: req.user.authPinSetAt },
          'Auth PIN set successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);

router.post(
  '/auth-pin/change',
  checkRights([]),
  [
    body('oldAuthPin').notEmpty().isString().isLength({ min: 4, max: 12 }),
    body('newAuthPin').notEmpty().isString().isLength({ min: 4, max: 12 }),
    body('confirmNewAuthPin')
      .optional()
      .custom((v, { req }) => {
        if (typeof v !== 'undefined' && v !== req.body.newAuthPin) {
          throw new Error('confirmNewAuthPin does not match newAuthPin');
        }
        return true;
      }),
  ],
  validateRequest,
  async (req, res) => {
    try {
      const ok = await req.user.verifyAuthPin(req.body.oldAuthPin);
      if (!ok) {
        return res.status(403).json(responseDto(null, 'Invalid oldAuthPin', 403));
      }
      await req.user.setAuthPin(req.body.newAuthPin);
      await req.user.save();
      return res.status(200).json(
        responseDto(
          { authPinSetAt: req.user.authPinSetAt },
          'Auth PIN changed successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
);

module.exports = router;
