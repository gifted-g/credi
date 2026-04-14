const express = require('express');
const { query } = require('express-validator');
const { checkRights } = require('../../middleware/auth.middleware');
const { RIGHTS } = require('../../models/Backoffice');
const { validateRequest } = require('../../middleware/authMiddleware');
const KpiController = require('../../controllers/backoffice/kpiController');

const router = express.Router();

const dateRange = [
  query('startDate').optional().isISO8601(),
  query('endDate').optional().isISO8601(),
  query('status').optional().isIn(['Pending', 'Completed', 'Failed', 'Reversed']),
];

router.get(
  '/overview',
  checkRights([RIGHTS.VIEW_TRANSACTIONS]),
  dateRange,
  validateRequest,
  (req, res) => KpiController.overview(req, res)
);

router.get(
  '/daily-transactions',
  checkRights([RIGHTS.VIEW_TRANSACTIONS]),
  dateRange,
  validateRequest,
  (req, res) => KpiController.dailyTransactions(req, res)
);

router.get(
  '/agents',
  checkRights([RIGHTS.VIEW_TRANSACTIONS]),
  [...dateRange, query('limit').optional().isInt({ min: 1, max: 100 }).toInt()],
  validateRequest,
  (req, res) => KpiController.agentPerformance(req, res)
);

module.exports = router;

