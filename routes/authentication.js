const express = require('express');
const AuthController = require('../controllers/AuthController');
const { authenticate, validateRequest } = require('../middleware/authMiddleware');
const { body, param } = require('express-validator');

const router = express.Router();
const authController = new AuthController();

// Validation schemas
const registerValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/),
  body('firstName').trim().isLength({ min: 1 }),
  body('lastName').trim().isLength({ min: 1 }),
  body('deviceInfo.deviceId').notEmpty(),
  body('deviceInfo.deviceType').isIn(['mobile', 'web']),
  body('deviceInfo.deviceName').optional().trim()
];

const loginValidation = [
  body('email').isEmail().normalizeEmail(),
  body('password').notEmpty(),
  body('deviceInfo.deviceId').notEmpty(),
  body('deviceInfo.deviceType').isIn(['mobile', 'web']),
  body('deviceInfo.deviceName').optional().trim(),
  body('otpCode').optional().isLength({ min: 6, max: 6 })
];

const passwordResetValidation = [
  body('email').isEmail().normalizeEmail()
];

const resetPasswordValidation = [
  body('email').isEmail().normalizeEmail(),
  body('otp').isLength({ min: 6, max: 6 }),
  body('newPassword').isLength({ min: 8 }).matches(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]/)
];

const otpValidation = [
  body('otpCode').isLength({ min: 6, max: 6 })
];

// Public routes
router.post('/register', registerValidation, validateRequest, (req, res) => 
  authController.register(req, res)
);

// Public routes
router.post('/create-agent', registerValidation, validateRequest, (req, res) => 
  authController.createAgent(req, res)
);

router.post('/login', loginValidation, validateRequest, (req, res) => 
  authController.login(req, res)
);

router.post('/password-reset/request', passwordResetValidation, validateRequest, (req, res) => 
  authController.sendPasswordResetOTP(req, res)
);

router.post('/password-reset/confirm', resetPasswordValidation, validateRequest, (req, res) => 
  authController.resetPassword(req, res)
);

router.get('/verify-email/:token', param('token').notEmpty(), validateRequest, (req, res) => 
  authController.verifyEmail(req, res)
);

// Protected routes
router.use(authenticate);

router.post('/logout', (req, res) => 
  authController.logout(req, res)
);

router.post('/logout-all', (req, res) => 
  authController.logoutAllDevices(req, res)
);

router.get('/profile', (req, res) => 
  authController.getProfile(req, res)
);

router.post('/email-verification/send', (req, res) => 
  authController.sendEmailVerification(req, res)
);

// 2FA routes
router.post('/2fa/setup', (req, res) => 
  authController.setup2FA(req, res)
);

router.post('/2fa/enable', otpValidation, validateRequest, (req, res) => 
  authController.enable2FA(req, res));



module.exports = router;