const mongoose = require("mongoose");

const UserSchema = new mongoose.Schema({
  name: String,
  phone: { type: String, unique: true },
  email: String,
  password: String,
  role: { type: String, enum: ["customer", "agent", "admin"], default: "customer" },
  status: { type: String, enum: ["active", "inactive"], default: "active" },
  tenantId: { type: mongoose.Schema.Types.ObjectId, ref: "Tenant" },
}, { timestamps: true });

module.exports = mongoose.model("User", UserSchema);