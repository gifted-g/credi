const express = require('express');
const router = express.Router();
const { body, param, query, validationResult } = require('express-validator');
const CustomerController = require('../controllers/customerController');
const { authenticate, validateRequest } = require('../middleware/authMiddleware');

// Validation middleware for customer creation/update
const customerValidation = [
  body('customerName').notEmpty().withMessage('Customer name is required'),
  body('businessName').notEmpty().withMessage('Business name is required'),
  body('location').notEmpty().withMessage('Location is required'),
  body('email').optional({ checkFalsy: true }).isEmail().normalizeEmail().withMessage('Valid email is required'),
  body('phoneNumber').notEmpty().withMessage('Phone number is required'),
  body('businessSize').notEmpty().withMessage('Business size is required'),
  body('primaryOwner').optional().isMongoId().withMessage('Invalid primary owner id'),
];

// Create single customer
router.post(
  '/',
  customerValidation,
  validateRequest,
  authenticate,
  CustomerController.createCustomer
);

// Create multiple customers
router.post(
  '/bulk',
  [
    body().isArray().withMessage('Request body should be an array'),
    body('*.customerName').notEmpty().withMessage('Customer name is required'),
    body('*.businessName').notEmpty().withMessage('Business name is required'),
    body('*.location').notEmpty().withMessage('Location is required'),
    body('*.email').optional({ checkFalsy: true }).isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('*.phoneNumber').notEmpty().withMessage('Phone number is required'),
    body('*.businessSize').notEmpty().withMessage('Business size is required'),
    body('*.primaryOwner').optional().isMongoId().withMessage('Invalid primary owner id'),
  ],
  validateRequest,
  authenticate,
  CustomerController.createBulkCustomers
);

// Update single customer
router.put(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid customer ID'),
    ...customerValidation
  ],
  validateRequest,
  authenticate,
  CustomerController.updateCustomer
);

// Update multiple customers
router.put(
  '/bulk/update',
  [
    body('ids').isArray().withMessage('IDs should be an array'),
    body('ids.*').isMongoId().withMessage('Invalid customer ID'),
    body('updateData').isObject().withMessage('Update data should be an object')
  ],
  validateRequest,
  authenticate,
  CustomerController.updateBulkCustomers
);

// Delete single customer
router.delete(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid customer ID')
  ],
  validateRequest,
  authenticate,
  CustomerController.deleteCustomer
);

// Delete multiple customers
router.delete(
  '/bulk/delete',
  [
    body('ids').isArray().withMessage('IDs should be an array'),
    body('ids.*').isMongoId().withMessage('Invalid customer ID')
  ],
  validateRequest,
  authenticate,
  CustomerController.deleteBulkCustomers
);

// Get all customers
router.get(
  '/',
  [
    query('page').optional().isInt({ min: 1 }).toInt(),
    query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
    query('search').optional().trim()
  ],
  validateRequest,
  authenticate,
  CustomerController.getAllCustomers
);

router.get(
  '/lookup/by-phone',
  [
    query('phoneNumber')
      .trim()
      .notEmpty()
      .withMessage('phoneNumber is required')
      .isLength({ min: 5, max: 32 })
      .withMessage('phoneNumber length is invalid'),
  ],
  validateRequest,
  authenticate,
  CustomerController.lookupByPhone
);

router.get(
  '/check-phone',
  [
    query('phoneNumber')
      .trim()
      .notEmpty()
      .withMessage('phoneNumber is required')
      .isLength({ min: 5, max: 32 })
      .withMessage('phoneNumber length is invalid'),
  ],
  validateRequest,
  authenticate,
  CustomerController.checkPhoneAvailability
);

// Get single customer
router.get(
  '/:id',
  [
    param('id').isMongoId().withMessage('Invalid customer ID')
  ],
  validateRequest,
  authenticate,
  CustomerController.getCustomer
);

module.exports = router;