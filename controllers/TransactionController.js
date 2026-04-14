const mongoose = require('mongoose');
const Transaction = require('../models/Transaction');
const Customer = require('../models/Customer');
const responseDto = require('../utils/helpers/response_dto');
let uuidv4;

(async () => {
  if (!uuidv4) {
    const uuidModule = await import('uuid');
    uuidv4 = uuidModule.v4;
  }
})();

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

class TransactionController {
  // Online single-transaction capture (primary path for agents when connectivity is good)
  static async createTransaction(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const transactionData = { ...req.body };
      transactionData.agentId = req.user.userId;

      const customer = await Customer.findOne({
        _id: transactionData.customerId,
        company,
      });
      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found for this tenant', 404)
        );
      }

      transactionData.company = customer.company;

      const transaction = new Transaction(transactionData);
      await transaction.save();
      
      // Populate customer details in response
      await transaction.populate('customerId', 'customerName businessName email phoneNumber');
      
      return res.status(201).json(
        responseDto(transaction, 'Transaction created successfully', 201)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Bulk ingest for offline / poor-network catch-up (same payload shape as multiple singles, tagged for sync)
  static async createBulkTransactions(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const transactionsData = req.body;
      const agentId = req.user.userId;
      const syncId = uuidv4();

      const customerIds = [...new Set(transactionsData.map(t => t.customerId))];
      const customers = await Customer.find({
        _id: { $in: customerIds },
        company,
      });

      if (customers.length !== customerIds.length) {
        return res.status(404).json(
          responseDto(null, 'One or more customers not found for this tenant', 404)
        );
      }

      const companyByCustomer = new Map(
        customers.map((c) => [String(c._id), c.company])
      );

      const transactionsWithAgent = transactionsData.map((transaction) => ({
        ...transaction,
        agentId,
        company: companyByCustomer.get(String(transaction.customerId)),
        offlineSync: {
          isOffline: true,
          syncId,
          syncDate: new Date(),
        },
      }));
      
      const transactions = await Transaction.insertMany(transactionsWithAgent, { ordered: false });
      
      return res.status(201).json(
        responseDto({
          transactions,
          syncId,
          count: transactions.length
        }, `${transactions.length} transactions created successfully`, 201)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Get transactions by customer ID
  static async getCustomerTransactions(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { customerId } = req.params;
      const { page = 1, limit = 10, type, status, startDate, endDate } = req.query;
      const skip = (page - 1) * limit;

      const customer = await Customer.findOne({ _id: customerId, company });
      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found for this tenant', 404)
        );
      }

      let query = { customerId, company };
      
      if (type) query.type = type;
      if (status) query.status = status;
      if (startDate || endDate) {
        query.createdAt = {};
        if (startDate) query.createdAt.$gte = new Date(startDate);
        if (endDate) query.createdAt.$lte = new Date(endDate);
      }
      
      const transactions = await Transaction.find(query)
        .populate('customerId', 'customerName businessName')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(parseInt(limit));
      
      const total = await Transaction.countDocuments(query);
      
      return res.status(200).json(
        responseDto({
          transactions,
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit)
        }, 'Transactions retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Get transaction by ID
  static async getTransaction(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;

      const transaction = await Transaction.findOne({ _id: id, company })
        .populate('customerId', 'customerName businessName email phoneNumber location company')
        .populate({ path: 'agentId', model: 'BackofficeUser', select: 'firstName lastName email agentCode role' });

      if (!transaction) {
        return res.status(404).json(
          responseDto(null, 'Transaction not found', 404)
        );
      }

      return res.status(200).json(
        responseDto(transaction, 'Transaction retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Update transaction status
  static async updateTransactionStatus(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const { status, reason } = req.body;

      const transaction = await Transaction.findOneAndUpdate(
        { _id: id, company },
        {
          status,
          ...(reason && { 'metadata.statusReason': reason }),
        },
        { new: true, runValidators: true }
      ).populate('customerId', 'customerName businessName');
      
      if (!transaction) {
        return res.status(404).json(
          responseDto(null, 'Transaction not found', 404)
        );
      }
      
      return res.status(200).json(
        responseDto(transaction, 'Transaction status updated successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Get transactions summary for customer
  static async getCustomerTransactionSummary(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { customerId } = req.params;

      const customer = await Customer.findOne({ _id: customerId, company });
      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found for this tenant', 404)
        );
      }

      const summary = await Transaction.aggregate([
        {
          $match: {
            customerId: new mongoose.Types.ObjectId(customerId),
            company: new mongoose.Types.ObjectId(company),
            status: 'Completed',
          },
        },
        {
          $group: {
            _id: '$type',
            totalAmount: { $sum: '$amount' },
            count: { $sum: 1 }
          }
        }
      ]);
      
      // Format the response
      const result = {
        deposit: { totalAmount: 0, count: 0 },
        withdrawal: { totalAmount: 0, count: 0 },
        advance: { totalAmount: 0, count: 0 }
      };
      
      summary.forEach(item => {
        result[item._id.toLowerCase()] = {
          totalAmount: item.totalAmount,
          count: item.count
        };
      });
      
      return res.status(200).json(
        responseDto(result, 'Transaction summary retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Sync offline transactions
  static async syncOfflineTransactions(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { syncId, transactions } = req.body;

      if (syncId) {
        const result = await Transaction.updateMany(
          { 'offlineSync.syncId': syncId, company },
          {
            'offlineSync.isOffline': false,
            'offlineSync.syncDate': new Date(),
          }
        );
        
        return res.status(200).json(
          responseDto(null, `${result.modifiedCount} transactions synced successfully`, 200)
        );
      }
      
      if (transactions && Array.isArray(transactions)) {
        const syncResults = {
          successful: [],
          failed: []
        };

        for (const transactionData of transactions) {
          try {
            const row = { ...transactionData };
            if (row.customerId) {
              const cust = await Customer.findOne({
                _id: row.customerId,
                company,
              });
              if (!cust) {
                syncResults.failed.push({
                  data: transactionData,
                  error: 'Customer not found for this tenant',
                });
                continue;
              }
              row.company = cust.company;
            } else {
              syncResults.failed.push({
                data: transactionData,
                error: 'customerId is required',
              });
              continue;
            }

            const transaction = new Transaction({
              ...row,
              offlineSync: {
                isOffline: false,
                syncDate: new Date(),
              },
            });

            await transaction.save();
            syncResults.successful.push(transaction._id);
          } catch (error) {
            syncResults.failed.push({
              data: transactionData,
              error: error.message
            });
          }
        }
        
        return res.status(200).json(
          responseDto(syncResults, 'Offline transactions sync completed', 200)
        );
      }
      
      return res.status(400).json(
        responseDto(null, 'Invalid sync request', 400)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }
}

module.exports = TransactionController;
