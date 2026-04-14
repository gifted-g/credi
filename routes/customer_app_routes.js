/**
 * Customer-facing API — mounted at `/api/v1/customer-facer` (see app.js).
 * Endpoint matrix: `documentations/README.md` → “Customer-facing endpoint matrix”.
 */
const express = require('express');
const { body, query, param } = require('express-validator');
const customerAppController = require('../controllers/customerAppController');
const { validateRequest, authenticateCustomerApp } = require('../middleware/authMiddleware');

const router = express.Router();

const pwd = body('password')
  .isLength({ min: 8 })
  .withMessage('Password must be at least 8 characters');

const signUpValidation = [
  body('tenancy').trim().notEmpty().withMessage('tenancy is required'),
  body('firstName').trim().notEmpty(),
  body('lastName').trim().notEmpty(),
  pwd,
  body('phone').trim().notEmpty().withMessage('phone is required'),
  body('occupation').optional().trim(),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  body('agent').optional().trim(),
  body('addressLine').optional().trim(),
  body('city').optional().trim(),
  body('state').optional().trim(),
  body('country').optional().trim(),
  body('employmentType').optional().trim(),
  body('yearsOfOperation').optional(),
];

const signInValidation = [
  body('tenancy').trim().notEmpty(),
  body('phone').trim().notEmpty(),
  body('password').notEmpty(),
];

const tenancyPhone = [
  body('tenancy').trim().notEmpty(),
  body('phone').trim().notEmpty(),
];

router.get(
  '/tenancies/:tenancyValue/agents',
  [param('tenancyValue').trim().notEmpty().withMessage('tenancyValue is required')],
  validateRequest,
  (req, res) => customerAppController.agentsByTenancy(req, res)
);

router.get('/tenancies', (req, res) => customerAppController.listTenancies(req, res));

router.post(
  '/auth/sign-up',
  signUpValidation,
  validateRequest,
  (req, res) => customerAppController.signUp(req, res)
);

router.post(
  '/auth/sign-in',
  signInValidation,
  validateRequest,
  (req, res) => customerAppController.signIn(req, res)
);

router.post(
  '/auth/refresh',
  [body('refreshToken').trim().notEmpty().withMessage('refreshToken is required')],
  validateRequest,
  (req, res) => customerAppController.refresh(req, res)
);

router.post('/auth/sign-out', authenticateCustomerApp, (req, res) =>
  customerAppController.signOut(req, res)
);

router.post(
  '/auth/forgot-password',
  tenancyPhone,
  validateRequest,
  (req, res) => customerAppController.forgotPassword(req, res)
);

router.post(
  '/auth/forgot-password/verify-otp',
  [
    ...tenancyPhone,
    body('code').trim().notEmpty().isLength({ min: 4, max: 8 }),
  ],
  validateRequest,
  (req, res) => customerAppController.forgotPasswordVerifyOtp(req, res)
);

router.post('/auth/reset-password', (req, res) => customerAppController.resetPassword(req, res));

router.post(
  '/2fa/send-otp',
  tenancyPhone,
  validateRequest,
  (req, res) => customerAppController.send2faOtp(req, res)
);

router.post(
  '/2fa/verify-otp',
  [
    ...tenancyPhone,
    body('code').trim().notEmpty().isLength({ min: 4, max: 8 }),
  ],
  validateRequest,
  (req, res) => customerAppController.verify2faOtp(req, res)
);

router.get('/users/me', authenticateCustomerApp, (req, res) => customerAppController.me(req, res));

router.get('/settings', authenticateCustomerApp, (req, res) =>
  customerAppController.settings(req, res)
);

router.post(
  '/users/profile',
  authenticateCustomerApp,
  [
    body('firstName').optional().trim().notEmpty(),
    body('lastName').optional().trim().notEmpty(),
    body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail(),
  ],
  validateRequest,
  (req, res) => customerAppController.updateProfile(req, res)
);

router.post(
  '/auth/change-password',
  authenticateCustomerApp,
  [
    body('currentPassword').notEmpty(),
    body('newPassword').isLength({ min: 8 }),
  ],
  validateRequest,
  (req, res) => customerAppController.changePassword(req, res)
);

router.get('/accounts', authenticateCustomerApp, (req, res) => customerAppController.accounts(req, res));

router.get(
  '/transactions/recent',
  authenticateCustomerApp,
  [query('limit').optional().isInt({ min: 1, max: 100 })],
  validateRequest,
  (req, res) => customerAppController.transactionsRecent(req, res)
);

router.get(
  '/accounts/transactions',
  authenticateCustomerApp,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validateRequest,
  (req, res) => customerAppController.accountTransactions(req, res)
);

const kycSelfieValidation = [
  ...tenancyPhone,
  body('image').isString().notEmpty().isLength({ max: 800000 }),
];

router.post(
  '/kyc/selfie',
  kycSelfieValidation,
  validateRequest,
  (req, res) => customerAppController.kycSelfie(req, res)
);

router.post(
  '/support/chat/session',
  [
    ...tenancyPhone,
    body('topic').optional().trim().isLength({ max: 200 }),
    body('initialMessage').optional().trim().isLength({ max: 5000 }),
    body('message').optional().trim().isLength({ max: 5000 }),
    body('channel').optional().trim().isLength({ max: 64 }),
  ],
  validateRequest,
  (req, res) => customerAppController.supportChatSession(req, res)
);

router.post(
  '/settings/notifications',
  authenticateCustomerApp,
  [
    body('pushNotifications').optional().isBoolean(),
    body('smsNotifications').optional().isBoolean(),
    body('savingsReminder').optional().isBoolean(),
  ],
  validateRequest,
  (req, res) => customerAppController.notificationSettings(req, res)
);

router.post(
  '/settings/security',
  authenticateCustomerApp,
  [body('biometricLogin').optional().isBoolean()],
  validateRequest,
  (req, res) => customerAppController.securitySettings(req, res)
);

router.get('/agents/me', authenticateCustomerApp, (req, res) => customerAppController.agentsMe(req, res));

router.get('/credit-score', authenticateCustomerApp, (req, res) => customerAppController.creditScore(req, res));

router.get('/notifications', authenticateCustomerApp, (req, res) => customerAppController.notifications(req, res));

router.post(
  '/notifications/read',
  authenticateCustomerApp,
  [body('id').notEmpty().withMessage('id is required')],
  validateRequest,
  (req, res) => customerAppController.notificationRead(req, res)
);

router.post('/notifications/read-all', authenticateCustomerApp, (req, res) =>
  customerAppController.notificationsReadAll(req, res)
);

module.exports = router;
