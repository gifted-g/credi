const mongoose = require('mongoose');
const responseDto = require('../../utils/helpers/response_dto');
const GLAccount = require('../../models/GLAccount');
const JournalEntry = require('../../models/Journal');
const Pump = require('../../models/Pump');

function requireTenantCompany(req, res) {
  const company = req.user?.company;
  if (!company) {
    res.status(403).json(
      responseDto(null, 'Tenant context missing from session. Please sign in again.', 403)
    );
    return null;
  }
  return company;
}

function parsePaging(req) {
  const pageRaw = Number(req.query.page ?? 1);
  const limitRaw = Number(req.query.limit ?? 20);
  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? pageRaw : 1;
  const limit =
    Number.isFinite(limitRaw) && limitRaw > 0 ? Math.min(limitRaw, 100) : 20;
  const skip = (page - 1) * limit;
  return { page, limit, skip };
}

function parseDateRange(req) {
  const { startDate, endDate } = req.query;
  if (!startDate && !endDate) return null;
  const range = {};
  if (startDate) range.$gte = new Date(startDate);
  if (endDate) range.$lte = new Date(endDate);
  return range;
}

async function getOrCreatePumpClearingAccount(company) {
  const code = 'PUMP_CLEARING';
  const existing = await GLAccount.findOne({ company, code });
  if (existing) return existing;

  return GLAccount.create({
    company,
    code,
    name: 'Pump Clearing',
    type: 'LIABILITY',
    normalBalance: 'CREDIT',
    isActive: true,
    metadata: { system: true },
  });
}

class LedgerController {
  static async createGlAccount(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const data = { ...req.body, company };
      const created = await GLAccount.create(data);
      return res.status(201).json(responseDto(created, 'GL account created', 201));
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json(responseDto(null, 'GL account code already exists for this tenant', 409));
      }
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listGlAccounts(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { search, isActive, type } = req.query;

      const query = { company };
      if (typeof isActive !== 'undefined') query.isActive = String(isActive) === 'true';
      if (type) query.type = String(type).toUpperCase();

      if (search) {
        const term = String(search).trim();
        query.$or = [
          { code: { $regex: term, $options: 'i' } },
          { name: { $regex: term, $options: 'i' } },
        ];
      }

      const [accounts, total] = await Promise.all([
        GLAccount.find(query).sort({ code: 1 }).skip(skip).limit(limit),
        GLAccount.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto({ accounts, total, page, pages: Math.ceil(total / limit) }, 'GL accounts retrieved', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getGlAccount(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const account = await GLAccount.findOne({ _id: id, company });
      if (!account) return res.status(404).json(responseDto(null, 'GL account not found', 404));
      return res.status(200).json(responseDto(account, 'GL account retrieved', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async updateGlAccount(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const update = { ...req.body };
      delete update.company;

      const account = await GLAccount.findOneAndUpdate({ _id: id, company }, update, {
        new: true,
        runValidators: true,
      });
      if (!account) return res.status(404).json(responseDto(null, 'GL account not found', 404));
      return res.status(200).json(responseDto(account, 'GL account updated', 200));
    } catch (err) {
      if (err?.code === 11000) {
        return res.status(409).json(responseDto(null, 'GL account code already exists for this tenant', 409));
      }
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listJournalEntries(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { sourceType, entryNo } = req.query;

      const query = { company };
      const dateRange = parseDateRange(req);
      if (dateRange) query.date = dateRange;
      if (sourceType) query['source.type'] = String(sourceType).trim();
      if (entryNo) query.entryNo = String(entryNo).trim();

      const [entries, total] = await Promise.all([
        JournalEntry.find(query)
          .sort({ date: -1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' })
          .populate({ path: 'lines.glAccount', model: 'GLAccount', select: 'code name type' }),
        JournalEntry.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto({ entries, total, page, pages: Math.ceil(total / limit) }, 'Journal entries retrieved', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getJournalEntry(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const entry = await JournalEntry.findOne({ _id: id, company })
        .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' })
        .populate({ path: 'lines.glAccount', model: 'GLAccount', select: 'code name type' });

      if (!entry) return res.status(404).json(responseDto(null, 'Journal entry not found', 404));
      return res.status(200).json(responseDto(entry, 'Journal entry retrieved', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async pumpIn(req, res) {
    return LedgerController._pump(req, res, 'IN');
  }

  static async pumpOut(req, res) {
    return LedgerController._pump(req, res, 'OUT');
  }

  static async _pump(req, res, type) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const user = req.user;
      const { glAccountId, offsetGlAccountId, amount, currency, narration, receiptFile, receiptMimeType, receiptFilename, authPin } =
        req.body;

      if (!user?.authPinHash) {
        return res.status(400).json(responseDto(null, 'Auth PIN is not set for this user', 400));
      }

      const pinOk = await user.verifyAuthPin(authPin);
      if (!pinOk) {
        return res.status(403).json(responseDto(null, 'Invalid auth PIN', 403));
      }

      const glAccount = await GLAccount.findOne({ _id: glAccountId, company, isActive: true });
      if (!glAccount) {
        return res.status(404).json(responseDto(null, 'GL account not found for this tenant', 404));
      }

      let offset;
      if (offsetGlAccountId) {
        offset = await GLAccount.findOne({ _id: offsetGlAccountId, company, isActive: true });
        if (!offset) {
          return res.status(404).json(responseDto(null, 'Offset GL account not found for this tenant', 404));
        }
      } else {
        offset = await getOrCreatePumpClearingAccount(company);
      }

      if (String(offset._id) === String(glAccount._id)) {
        return res.status(400).json(responseDto(null, 'Offset GL account must be different from GL account', 400));
      }

      const amt = Number(amount);
      if (!Number.isFinite(amt) || amt <= 0) {
        return res.status(400).json(responseDto(null, 'amount must be a positive number', 400));
      }

      const lines =
        type === 'IN'
          ? [
              { glAccount: glAccount._id, debit: amt, credit: 0, memo: narration },
              { glAccount: offset._id, debit: 0, credit: amt, memo: narration },
            ]
          : [
              { glAccount: offset._id, debit: amt, credit: 0, memo: narration },
              { glAccount: glAccount._id, debit: 0, credit: amt, memo: narration },
            ];

      const entry = await JournalEntry.create({
        company,
        date: new Date(),
        description: narration || `Pump ${type}`,
        source: { type: 'PUMP' },
        createdBy: user._id,
        lines,
      });

      const pump = await Pump.create({
        company,
        type,
        glAccount: glAccount._id,
        offsetGlAccount: offset._id,
        amount: amt,
        currency: currency || 'NGN',
        narration,
        receipt: receiptFile
          ? { file: receiptFile, mimeType: receiptMimeType, filename: receiptFilename }
          : undefined,
        createdBy: user._id,
        journalEntry: entry._id,
      });

      await JournalEntry.updateOne({ _id: entry._id }, { $set: { 'source.id': pump._id } });

      const populated = await Pump.findById(pump._id)
        .populate({ path: 'glAccount', select: 'code name type' })
        .populate({ path: 'offsetGlAccount', select: 'code name type' })
        .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' })
        .populate({ path: 'journalEntry' });

      return res.status(201).json(responseDto(populated, `Pump ${type} posted`, 201));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listPumps(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { type, glAccountId } = req.query;

      const query = { company };
      if (type) query.type = type;
      if (glAccountId && mongoose.isValidObjectId(glAccountId)) query.glAccount = glAccountId;

      const dateRange = parseDateRange(req);
      if (dateRange) query.createdAt = dateRange;

      const [pumps, total] = await Promise.all([
        Pump.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'glAccount', select: 'code name type' })
          .populate({ path: 'offsetGlAccount', select: 'code name type' })
          .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' }),
        Pump.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto({ pumps, total, page, pages: Math.ceil(total / limit) }, 'Pumps retrieved', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getPump(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const pump = await Pump.findOne({ _id: id, company })
        .populate({ path: 'glAccount', select: 'code name type' })
        .populate({ path: 'offsetGlAccount', select: 'code name type' })
        .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' })
        .populate({ path: 'journalEntry' });

      if (!pump) return res.status(404).json(responseDto(null, 'Pump not found', 404));
      return res.status(200).json(responseDto(pump, 'Pump retrieved', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
}

module.exports = LedgerController;

