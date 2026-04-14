const Customer = require('../models/Customer');
const responseDto = require('../utils/helpers/response_dto');
const { normalizePhone } = require('../utils/phone');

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

class CustomerController {
  // Create single customer (scoped to JWT tenant / company)
  static async createCustomer(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const customerData = { ...req.body };
      delete customerData.company;
      customerData.createdBy = req.user.userId;
      customerData.company = company;

      const customer = new Customer(customerData);
      await customer.save();

      return res.status(201).json(
        responseDto(customer, 'Customer created successfully', 201)
      );
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json(
          responseDto(null, 'A customer with this phone number already exists for this tenant', 409)
        );
      }
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Create multiple customers
  static async createBulkCustomers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const customersData = req.body;

      const customersWithAgent = customersData.map((c) => {
        const row = { ...c };
        delete row.company;
        return {
          ...row,
          createdBy: req.user.userId,
          company,
        };
      });

      const customers = await Customer.insertMany(customersWithAgent);

      return res.status(201).json(
        responseDto(customers, `${customers.length} customers created successfully`, 201)
      );
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json(
          responseDto(null, 'One or more phone numbers already exist for this tenant', 409)
        );
      }
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Update single customer
  static async updateCustomer(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;
      const updateData = { ...req.body };
      delete updateData.company;

      const customer = await Customer.findOneAndUpdate(
        { _id: id, company, createdBy: req.user.userId },
        updateData,
        { new: true, runValidators: true }
      );

      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found or unauthorized', 404)
        );
      }

      return res.status(200).json(
        responseDto(customer, 'Customer updated successfully', 200)
      );
    } catch (err) {
      if (err.code === 11000) {
        return res.status(409).json(
          responseDto(null, 'A customer with this phone number already exists for this tenant', 409)
        );
      }
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Update multiple customers
  static async updateBulkCustomers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { ids, updateData: raw } = req.body;
      const updateData = { ...raw };
      delete updateData.company;

      const result = await Customer.updateMany(
        { _id: { $in: ids }, company, createdBy: req.user.userId },
        updateData,
        { runValidators: true }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json(
          responseDto(null, 'No customers found or unauthorized', 404)
        );
      }

      return res.status(200).json(
        responseDto(null, `${result.modifiedCount} customers updated successfully`, 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Delete single customer
  static async deleteCustomer(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;

      const customer = await Customer.findOneAndDelete({
        _id: id,
        company,
        createdBy: req.user.userId
      });

      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found or unauthorized', 404)
        );
      }

      return res.status(200).json(
        responseDto(null, 'Customer deleted successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Delete multiple customers
  static async deleteBulkCustomers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { ids } = req.body;

      const result = await Customer.deleteMany({
        _id: { $in: ids },
        company,
        createdBy: req.user.userId
      });

      if (result.deletedCount === 0) {
        return res.status(404).json(
          responseDto(null, 'No customers found or unauthorized', 404)
        );
      }

      return res.status(200).json(
        responseDto(null, `${result.deletedCount} customers deleted successfully`, 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Get all customers (with pagination)
  static async getAllCustomers(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { page = 1, limit = 10, search } = req.query;
      const skip = (page - 1) * limit;

      let query = { company, createdBy: req.user.userId };

      if (search) {
        query.$text = { $search: search };
      }

      const customers = await Customer.find(query)
        .skip(skip)
        .limit(parseInt(limit))
        .sort({ createdAt: -1 });

      const total = await Customer.countDocuments(query);

      return res.status(200).json(
        responseDto({
          customers,
          total,
          page: parseInt(page),
          pages: Math.ceil(total / limit)
        }, 'Customers retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  /** Resolve a customer in the current tenant by normalized phone (any agent in tenant). */
  static async lookupByPhone(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const raw = req.query.phoneNumber;
      const phoneNumber = normalizePhone(raw);
      if (!phoneNumber) {
        return res.status(400).json(
          responseDto(null, 'phoneNumber query is required', 400)
        );
      }

      const customer = await Customer.findOne({ company, phoneNumber });
      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'No customer with this phone for this tenant', 404)
        );
      }

      return res.status(200).json(
        responseDto(customer, 'Customer found', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  /** Pre-check before create: is this phone free for the tenant? */
  static async checkPhoneAvailability(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const phoneNumber = normalizePhone(req.query.phoneNumber);
      if (!phoneNumber) {
        return res.status(400).json(
          responseDto(null, 'phoneNumber query is required', 400)
        );
      }

      const exists = await Customer.exists({ company, phoneNumber });
      return res.status(200).json(
        responseDto(
          { available: !exists, phoneNumber },
          exists ? 'Phone already registered for this tenant' : 'Phone is available',
          200
        )
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }

  // Get single customer
  static async getCustomer(req, res) {
    try {
      const company = requireTenantCompany(req, res);
      if (!company) return;

      const { id } = req.params;

      const customer = await Customer.findOne({
        _id: id,
        company,
        createdBy: req.user.userId
      });

      if (!customer) {
        return res.status(404).json(
          responseDto(null, 'Customer not found or unauthorized', 404)
        );
      }

      return res.status(200).json(
        responseDto(customer, 'Customer retrieved successfully', 200)
      );
    } catch (err) {
      return res.status(400).json(
        responseDto(null, err.message, 400, err)
      );
    }
  }
}

module.exports = CustomerController;