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

function dateMatch(req) {
  const { startDate, endDate } = req.query;
  if (!startDate && !endDate) return null;
  const createdAt = {};
  if (startDate) createdAt.$gte = new Date(startDate);
  if (endDate) createdAt.$lte = new Date(endDate);
  return createdAt;
}

class KpiController {
  static async overview(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const status = req.query.status ? String(req.query.status) : 'Completed';
      const createdAt = dateMatch(req);

      const trxMatch = {
        company: new mongoose.Types.ObjectId(company),
      };
      if (status) trxMatch.status = status;
      if (createdAt) trxMatch.createdAt = createdAt;

      const [customersTotal, staffTotal, agentsTotal, trxAgg] = await Promise.all([
        Customer.countDocuments({ company }),
        BackofficeUser.countDocuments({ company, isDeleted: { $ne: true } }),
        BackofficeUser.countDocuments({ company, role: 'AGENT', isDeleted: { $ne: true } }),
        Transaction.aggregate([
          { $match: trxMatch },
          {
            $group: {
              _id: '$type',
              count: { $sum: 1 },
              totalAmount: { $sum: '$amount' },
            },
          },
        ]),
      ]);

      const totalsByType = { Deposit: { count: 0, totalAmount: 0 }, Withdrawal: { count: 0, totalAmount: 0 }, Advance: { count: 0, totalAmount: 0 } };
      trxAgg.forEach((row) => {
        totalsByType[row._id] = { count: row.count, totalAmount: row.totalAmount };
      });

      const totalTransactions = Object.values(totalsByType).reduce((a, b) => a + b.count, 0);
      const totalAmount = Object.values(totalsByType).reduce((a, b) => a + b.totalAmount, 0);

      return res.status(200).json(
        responseDto(
          {
            customersTotal,
            staffTotal,
            agentsTotal,
            transactions: {
              status,
              totalTransactions,
              totalAmount,
              byType: totalsByType,
            },
          },
          'KPI overview retrieved successfully',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async dailyTransactions(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const status = req.query.status ? String(req.query.status) : 'Completed';
      const createdAt = dateMatch(req);

      const match = { company: new mongoose.Types.ObjectId(company) };
      if (status) match.status = status;
      if (createdAt) match.createdAt = createdAt;

      const rows = await Transaction.aggregate([
        { $match: match },
        {
          $group: {
            _id: {
              y: { $year: '$createdAt' },
              m: { $month: '$createdAt' },
              d: { $dayOfMonth: '$createdAt' },
              type: '$type',
            },
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
        {
          $group: {
            _id: { y: '$_id.y', m: '$_id.m', d: '$_id.d' },
            byType: {
              $push: {
                type: '$_id.type',
                count: '$count',
                totalAmount: '$totalAmount',
              },
            },
            totalCount: { $sum: '$count' },
            totalAmount: { $sum: '$totalAmount' },
          },
        },
        { $sort: { '_id.y': 1, '_id.m': 1, '_id.d': 1 } },
      ]);

      const series = rows.map((r) => ({
        date: `${r._id.y}-${String(r._id.m).padStart(2, '0')}-${String(r._id.d).padStart(2, '0')}`,
        totalCount: r.totalCount,
        totalAmount: r.totalAmount,
        byType: r.byType,
      }));

      return res.status(200).json(
        responseDto({ status, series }, 'Daily transaction KPI retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }

  static async agentPerformance(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const status = req.query.status ? String(req.query.status) : 'Completed';
      const createdAt = dateMatch(req);
      const limit = Math.min(Number(req.query.limit ?? 20) || 20, 100);

      const match = { company: new mongoose.Types.ObjectId(company) };
      if (status) match.status = status;
      if (createdAt) match.createdAt = createdAt;

      const rows = await Transaction.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$agentId',
            count: { $sum: 1 },
            totalAmount: { $sum: '$amount' },
          },
        },
        { $sort: { totalAmount: -1 } },
        { $limit: limit },
        {
          $lookup: {
            from: 'backofficeusers',
            localField: '_id',
            foreignField: '_id',
            as: 'agent',
          },
        },
        { $unwind: { path: '$agent', preserveNullAndEmptyArrays: true } },
        {
          $project: {
            agentId: '$_id',
            count: 1,
            totalAmount: 1,
            agent: {
              _id: '$agent._id',
              firstName: '$agent.firstName',
              lastName: '$agent.lastName',
              email: '$agent.email',
              agentCode: '$agent.agentCode',
              role: '$agent.role',
            },
          },
        },
      ]);

      return res.status(200).json(
        responseDto({ status, rows }, 'Agent KPI retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(responseDto(null, err.message, 400, err));
    }
  }
}

module.exports = KpiController;

