const mongoose = require("mongoose");

const TenantSchema = new mongoose.Schema({
  name: String,
  code: String,
}, { timestamps: true });

module.exports = mongoose.model("Tenant", TenantSchema);