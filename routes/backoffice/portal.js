const express = require('express');
const { query, param } = require('express-validator');
const { checkRights } = require('../../middleware/auth.middleware');
const { RIGHTS } = require('../../models/Backoffice');
const { validateRequest } = require('../../middleware/authMiddleware');
const PortalController = require('../../controllers/backoffice/portalController');

const router = express.Router();

const pagingQuery = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

router.get(
  '/users',
  checkRights([RIGHTS.VIEW_USERS]),
  [...pagingQuery, query('search').optional().trim(), query('role').optional().trim(), query('status').optional().trim()],
  validateRequest,
  (req, res) => PortalController.listUsers(req, res)
);

router.get(
  '/users/:id',
  checkRights([RIGHTS.VIEW_USERS]),
  [param('id').isMongoId().withMessage('Invalid user id')],
  validateRequest,
  (req, res) => PortalController.getUser(req, res)
);

router.get(
  '/agents',
  checkRights([RIGHTS.VIEW_USERS]),
  [...pagingQuery, query('search').optional().trim(), query('status').optional().trim()],
  validateRequest,
  (req, res) => PortalController.listAgents(req, res)
);

router.get(
  '/agents/:id',
  checkRights([RIGHTS.VIEW_USERS]),
  [param('id').isMongoId().withMessage('Invalid agent id')],
  validateRequest,
  (req, res) => PortalController.getAgent(req, res)
);

router.get(
  '/customers',
  checkRights([RIGHTS.VIEW_ACCOUNTS]),
  [
    ...pagingQuery,
    query('search').optional().trim(),
    query('createdBy').optional().isMongoId(),
    query('businessSize').optional().isIn(['Small', 'Medium', 'Large', 'Enterprise']),
  ],
  validateRequest,
  (req, res) => PortalController.listCustomers(req, res)
);

router.get(
  '/customers/:id',
  checkRights([RIGHTS.VIEW_ACCOUNTS]),
  [param('id').isMongoId().withMessage('Invalid customer id')],
  validateRequest,
  (req, res) => PortalController.getCustomer(req, res)
);

router.get(
  '/transactions',
  checkRights([RIGHTS.VIEW_TRANSACTIONS]),
  [
    ...pagingQuery,
    query('type').optional().isIn(['Deposit', 'Withdrawal', 'Advance']),
    query('status').optional().isIn(['Pending', 'Completed', 'Failed', 'Reversed']),
    query('agentId').optional().isMongoId(),
    query('customerId').optional().isMongoId(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('search').optional().trim(),
  ],
  validateRequest,
  (req, res) => PortalController.listTransactions(req, res)
);

router.get(
  '/transactions/:id',
  checkRights([RIGHTS.VIEW_TRANSACTIONS]),
  [param('id').isMongoId().withMessage('Invalid transaction id')],
  validateRequest,
  (req, res) => PortalController.getTransaction(req, res)
);

module.exports = router;

