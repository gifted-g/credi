const express = require('express');
const { body, param, query } = require('express-validator');
const { checkRights } = require('../../middleware/auth.middleware');
const { RIGHTS } = require('../../models/Backoffice');
const { validateRequest } = require('../../middleware/authMiddleware');
const LedgerController = require('../../controllers/backoffice/ledgerController');

const router = express.Router();

const paging = [
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

router.post(
  '/gl-accounts',
  checkRights([RIGHTS.POST_JOURNAL_ENTRY]),
  [
    body('code').trim().notEmpty().isLength({ max: 64 }),
    body('name').trim().notEmpty().isLength({ max: 200 }),
    body('type').isIn(['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE']),
    body('normalBalance').optional().isIn(['DEBIT', 'CREDIT']),
    body('isActive').optional().isBoolean(),
  ],
  validateRequest,
  (req, res) => LedgerController.createGlAccount(req, res)
);

router.get(
  '/gl-accounts',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [
    ...paging,
    query('search').optional().trim(),
    query('type').optional().isIn(['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE']),
    query('isActive').optional().isBoolean().toBoolean(),
  ],
  validateRequest,
  (req, res) => LedgerController.listGlAccounts(req, res)
);

router.get(
  '/gl-accounts/:id',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [param('id').isMongoId().withMessage('Invalid gl account id')],
  validateRequest,
  (req, res) => LedgerController.getGlAccount(req, res)
);

router.patch(
  '/gl-accounts/:id',
  checkRights([RIGHTS.POST_JOURNAL_ENTRY]),
  [
    param('id').isMongoId().withMessage('Invalid gl account id'),
    body('code').optional().trim().notEmpty().isLength({ max: 64 }),
    body('name').optional().trim().notEmpty().isLength({ max: 200 }),
    body('type').optional().isIn(['ASSET', 'LIABILITY', 'EQUITY', 'INCOME', 'EXPENSE']),
    body('normalBalance').optional().isIn(['DEBIT', 'CREDIT']),
    body('isActive').optional().isBoolean(),
  ],
  validateRequest,
  (req, res) => LedgerController.updateGlAccount(req, res)
);

const pumpBody = [
  body('glAccountId').isMongoId().withMessage('glAccountId is required'),
  body('offsetGlAccountId').optional().isMongoId(),
  body('amount').isFloat({ min: 0.01 }).withMessage('amount must be a positive number'),
  body('currency').optional().isLength({ min: 3, max: 3 }),
  body('narration').optional().trim().isLength({ max: 300 }),
  body('receiptFile').optional().isString().isLength({ max: 800000 }),
  body('receiptMimeType').optional().isString().isLength({ max: 100 }),
  body('receiptFilename').optional().isString().isLength({ max: 200 }),
  body('authPin').notEmpty().isString().isLength({ min: 4, max: 12 }),
];

router.post(
  '/pumps/in',
  checkRights([RIGHTS.POST_JOURNAL_ENTRY]),
  pumpBody,
  validateRequest,
  (req, res) => LedgerController.pumpIn(req, res)
);

router.post(
  '/pumps/out',
  checkRights([RIGHTS.POST_JOURNAL_ENTRY]),
  pumpBody,
  validateRequest,
  (req, res) => LedgerController.pumpOut(req, res)
);

router.get(
  '/pumps',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [
    ...paging,
    query('type').optional().isIn(['IN', 'OUT']),
    query('glAccountId').optional().isMongoId(),
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
  ],
  validateRequest,
  (req, res) => LedgerController.listPumps(req, res)
);

router.get(
  '/pumps/:id',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [param('id').isMongoId().withMessage('Invalid pump id')],
  validateRequest,
  (req, res) => LedgerController.getPump(req, res)
);

router.get(
  '/journal-entries',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [
    ...paging,
    query('startDate').optional().isISO8601(),
    query('endDate').optional().isISO8601(),
    query('sourceType').optional().trim(),
    query('entryNo').optional().trim(),
  ],
  validateRequest,
  (req, res) => LedgerController.listJournalEntries(req, res)
);

router.get(
  '/journal-entries/:id',
  checkRights([RIGHTS.VIEW_LEDGER]),
  [param('id').isMongoId().withMessage('Invalid journal entry id')],
  validateRequest,
  (req, res) => LedgerController.getJournalEntry(req, res)
);

module.exports = router;

