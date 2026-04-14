const mongoose = require('mongoose');
const BackofficeUser = require('../../models/Backoffice');
const Customer = require('../../models/Customer');
const Transaction = require('../../models/Transaction');
const responseDto = require('../../utils/helpers/response_dto');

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

function safeUserSelect() {
  return '-password -verificationToken -otp -twoFA.secret -linkedUser -loginAttempts -lockUntil';
}

class BackofficePortalController {
  static async listUsers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { role, search, status } = req.query;

      const query = { company, isDeleted: { $ne: true } };
      if (role) query.role = String(role).toUpperCase();
      if (status) query.status = String(status).toUpperCase();

      if (search) {
        const term = String(search).trim();
        query.$or = [
          { firstName: { $regex: term, $options: 'i' } },
          { lastName: { $regex: term, $options: 'i' } },
          { email: { $regex: term, $options: 'i' } },
          { phoneNumber: { $regex: term, $options: 'i' } },
          { agentCode: { $regex: term, $options: 'i' } },
        ];
      }

      const [users, total] = await Promise.all([
        BackofficeUser.find(query)
          .select(safeUserSelect())
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit),
        BackofficeUser.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto(
          { users, total, page, pages: Math.ceil(total / limit) },
          'Users retrieved successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getUser(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json(responseDto(null, 'Invalid user id', 400));
      }

      const user = await BackofficeUser.findOne({
        _id: id,
        company,
        isDeleted: { $ne: true },
      }).select(safeUserSelect());

      if (!user) {
        return res.status(404).json(responseDto(null, 'User not found', 404));
      }

      return res.status(200).json(responseDto(user, 'User retrieved successfully', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listAgents(req, res) {
    req.query.role = 'AGENT';
    return BackofficePortalController.listUsers(req, res);
  }

  static async getAgent(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json(responseDto(null, 'Invalid agent id', 400));
      }

      const agent = await BackofficeUser.findOne({
        _id: id,
        company,
        role: 'AGENT',
        isDeleted: { $ne: true },
      }).select(safeUserSelect());

      if (!agent) {
        return res.status(404).json(responseDto(null, 'Agent not found', 404));
      }

      return res
        .status(200)
        .json(responseDto(agent, 'Agent retrieved successfully', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listCustomers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { search, createdBy, businessSize } = req.query;

      const query = { company };
      if (createdBy && mongoose.isValidObjectId(createdBy)) {
        query.createdBy = createdBy;
      }
      if (businessSize) {
        query.businessSize = businessSize;
      }
      if (search) {
        query.$text = { $search: String(search).trim() };
      }

      const [customers, total] = await Promise.all([
        Customer.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'createdBy', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' }),
        Customer.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto(
          { customers, total, page, pages: Math.ceil(total / limit) },
          'Customers retrieved successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getCustomer(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json(responseDto(null, 'Invalid customer id', 400));
      }

      const customer = await Customer.findOne({ _id: id, company }).populate({
        path: 'createdBy',
        model: 'BackofficeUser',
        select: 'firstName lastName email agentCode role',
      });

      if (!customer) {
        return res.status(404).json(responseDto(null, 'Customer not found', 404));
      }

      return res.status(200).json(responseDto(customer, 'Customer retrieved successfully', 200));
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async listTransactions(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page, limit, skip } = parsePaging(req);
      const { type, status, agentId, customerId, search } = req.query;

      const query = { company };
      if (type) query.type = type;
      if (status) query.status = status;
      if (agentId && mongoose.isValidObjectId(agentId)) query.agentId = agentId;
      if (customerId && mongoose.isValidObjectId(customerId)) query.customerId = customerId;

      const dateRange = parseDateRange(req);
      if (dateRange) query.createdAt = dateRange;

      if (search) {
        const term = String(search).trim();
        query.$or = [
          { reference: { $regex: term, $options: 'i' } },
          { transactionId: { $regex: term, $options: 'i' } },
        ];
      }

      const [transactions, total] = await Promise.all([
        Transaction.find(query)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .populate({ path: 'customerId', select: 'customerName businessName phoneNumber email' })
          .populate({ path: 'agentId', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' }),
        Transaction.countDocuments(query),
      ]);

      return res.status(200).json(
        responseDto(
          { transactions, total, page, pages: Math.ceil(total / limit) },
          'Transactions retrieved successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async getTransaction(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json(responseDto(null, 'Invalid transaction id', 400));
      }

      const transaction = await Transaction.findOne({ _id: id, company })
        .populate({ path: 'customerId', select: 'customerName businessName email phoneNumber location company' })
        .populate({ path: 'agentId', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' });

      if (!transaction) {
        return res.status(404).json(responseDto(null, 'Transaction not found', 404));
      }

      return res.status(200).json(
        responseDto(transaction, 'Transaction retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
}

module.exports = BackofficePortalController;
