const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const TransactionController = require('../controllers/TransactionController');
const { authenticate, validateRequest } = require('../middleware/authMiddleware');

// Validation rules
const transactionValidation = [
  body('customerId').isMongoId().withMessage('Valid customer ID is required'),
  body('type').isIn(['Deposit', 'Withdrawal', 'Advance']).withMessage('Transaction type must be Deposit, Withdrawal, or Advance'),
  body('amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),


];

const bulkTransactionValidation = [
  body().isArray().withMessage('Request body should be an array of transactions'),
  body('*.customerId').isMongoId().withMessage('Valid customer ID is required'),
  body('*.type').isIn(['Deposit', 'Withdrawal', 'Advance']).withMessage('Transaction type must be Deposit, Withdrawal, or Advance'),
  body('*.amount').isFloat({ min: 0 }).withMessage('Amount must be a positive number'),
  body('*.currency').optional().isLength({ min: 3, max: 3 }).withMessage('Currency must be 3 characters'),
];

// Routes — POST /bulk is for offline / catch-up batches; POST / is the normal online single create
router.post(
  '/bulk',
  bulkTransactionValidation,
  validateRequest,
  authenticate,
  TransactionController.createBulkTransactions
);

router.post(
  '/',
  transactionValidation,
  validateRequest,
  authenticate,
  TransactionController.createTransaction
);

router.get(
  '/customer/:customerId',
  [
    param('customerId').isMongoId().withMessage('Valid customer ID is required'),
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('type').optional().isIn(['Deposit', 'Withdrawal', 'Advance']),
    query('status').optional().isIn(['Pending', 'Completed', 'Failed', 'Reversed']),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601()
  ],
  validateRequest,
  authenticate,
  TransactionController.getCustomerTransactions
);

router.get(
  '/:id',
  [
    param('id').isMongoId().withMessage('Valid transaction ID is required')
  ],
  validateRequest,
  authenticate,
  TransactionController.getTransaction
);

router.patch(
  '/:id/status',
  [
    param('id').isMongoId().withMessage('Valid transaction ID is required'),
    body('status').isIn(['Pending', 'Completed', 'Failed', 'Reversed']).withMessage('Invalid status'),
    body('reason').optional().trim().isLength({ max: 200 }).withMessage('Reason cannot exceed 200 characters')
  ],
  validateRequest,
  authenticate,
  TransactionController.updateTransactionStatus
);

router.get(
  '/customer/:customerId/summary',
  [
    param('customerId').isMongoId().withMessage('Valid customer ID is required')
  ],
  validateRequest,
  authenticate,
  TransactionController.getCustomerTransactionSummary
);

router.post(
  '/sync/offline',
  [
    body('syncId').optional().isString(),
    body('transactions').optional().isArray()
  ],
  validateRequest,
  authenticate,
  TransactionController.syncOfflineTransactions
);

module.exports = router;