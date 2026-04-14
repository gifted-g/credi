
const BackofficeUser = require('../../models/Backoffice');

class BackofficeUserRepository {
  async findByEmail(email) {
    return BackofficeUser.findOne({ email: email.toLowerCase() });
  }

  async findByEmailAndCode(email, code) {
    return BackofficeUser.findOne({ email: email.toLowerCase(), agentCode: code });
  }

  async findByEmailAndVerificationCode(email, code) {
    return BackofficeUser.findOne({ email: email.toLowerCase(), verificationToken: code });
  }

  async findById(id) {
    return BackofficeUser.findById(id);
  }

  async create(userData) {
    const agent = new BackofficeUser(userData);
    console.log("agent.... ", agent);
    return agent.save();
  }
  async paginateBackofficeUsers(page = 1, limit = 10) {
    const skip = (page - 1) * limit;
    const [agents, total] = await Promise.all([
      BackofficeUser.find().skip(skip).limit(limit),
      BackofficeUser.countDocuments()
    ]);

    return responseDto({ agents, total, page, totalPages: Math.ceil(total / limit) }, 'BackofficeUsers retrieved');
  }

  async updateById(id, updateData) {
    return BackofficeUser.findByIdAndUpdate(id, updateData, { new: true });
  }

  async updateByEmail(email, updateData) {
    return BackofficeUser.findOneAndUpdate({ email }, updateData, { new: true });
  }

  async addDevice(userId, deviceData) {
    return BackofficeUser.findByIdAndUpdate(
      userId,
      { $push: { devices: deviceData } },
      { new: true }
    );
  }

  async updateDevice(userId, deviceId, updateData) {
    return BackofficeUser.findOneAndUpdate(
      { _id: userId, 'devices.deviceId': deviceId },
      { $set: { 'devices.$': { ...updateData, deviceId } } },
      { new: true }
    );
  }

  async removeDevice(userId, deviceId) {
    return BackofficeUser.findByIdAndUpdate(
      userId,
      { $pull: { devices: { deviceId } } },
      { new: true }
    );
  }

  async addSession(userId, sessionData) {
    return BackofficeUser.findByIdAndUpdate(
      userId,
      { $push: { sessions: sessionData } },
      { new: true }
    );
  }

  async removeSession(userId, token) {
    return BackofficeUser.findByIdAndUpdate(
      userId,
      { $pull: { sessions: { token } } },
      { new: true }
    );
  }

  async removeAllSessions(userId, exceptToken = null) {
    const query = exceptToken
      ? { $pull: { sessions: { token: { $ne: exceptToken } } } }
      : { $set: { sessions: [] } };

    return BackofficeUser.findByIdAndUpdate(userId, query, { new: true });
  }
}

module.exports = BackofficeUserRepository;