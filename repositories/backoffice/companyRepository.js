
const Company = require('../../models/company');

class CompanyRepository {
  async findByEmail(email) {
    return Company.findOne({ companyContactEmail: email.toLowerCase() });
  }

  async findByEmailAndCode(email, code) {
    return Company.findOne({ companyContactEmail: email.toLowerCase(), agentCode: code });
  }

  async findByRcNumberOrEmail(rcNumber, email) {
    return Company.findOne({
      $or: [
        { rcNumber },
        { companyContactEmail: email.toLowerCase() }
      ],
    });
  }

  async createOne(data, options = {}) {
    const result = await Company.create([data], options);
    return result[0];
  }




  async findById(id) {
    return Company.findById(id).populate("superAdmins");
  }

  async addSuperAdmin(companyId, userId) {
    return Company.findByIdAndUpdate(
      companyId,
      { $addToSet: { superAdmins: userId } },
      { new: true }
    );
  }


  async findById(id) {
    return Company.findById(id);
  }

  async create(userData) {
    const agent = new Company(userData);
    return agent.save();
  }
  async paginateCompanys(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [agents, total] = await Promise.all([
      Company.find().skip(skip).limit(limit),
      Company.countDocuments()
    ]);

    return responseDto({ agents, total, page, totalPages: Math.ceil(total / limit) }, 'Companys retrieved');
  }

  async updateById(id, updateData) {
    return Company.findByIdAndUpdate(id, updateData, { new: true });
  }

  async updateByEmail(email, updateData) {
    return Company.findOneAndUpdate({ email }, updateData, { new: true });
  }

  async addDevice(userId, deviceData) {
    return Company.findByIdAndUpdate(
      userId,
      { $push: { devices: deviceData } },
      { new: true }
    );
  }

  async updateDevice(userId, deviceId, updateData) {
    return Company.findOneAndUpdate(
      { _id: userId, 'devices.deviceId': deviceId },
      { $set: { 'devices.$': { ...updateData, deviceId } } },
      { new: true }
    );
  }

  async removeDevice(userId, deviceId) {
    return Company.findByIdAndUpdate(
      userId,
      { $pull: { devices: { deviceId } } },
      { new: true }
    );
  }

  async addSession(userId, sessionData) {
    return Company.findByIdAndUpdate(
      userId,
      { $push: { sessions: sessionData } },
      { new: true }
    );
  }

  async removeSession(userId, token) {
    return Company.findByIdAndUpdate(
      userId,
      { $pull: { sessions: { token } } },
      { new: true }
    );
  }

  async removeAllSessions(userId, exceptToken = null) {
    const query = exceptToken
      ? { $pull: { sessions: { token: { $ne: exceptToken } } } }
      : { $set: { sessions: [] } };

    return Company.findByIdAndUpdate(userId, query, { new: true });
  }
}

module.exports = CompanyRepository;