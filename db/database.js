require('dotenv').config();
const mongoose = require('mongoose');

async function createDBHandShake() {
  try {
    const uri = process.env.DB_URI;
    if (!uri) throw new Error('DB_URI not set');

    console.log("Connecting to MongoDB...");
    await mongoose.connect(uri, {
      serverApi: { version: '1', strict: true, deprecationErrors: true },
    });

    console.log("✅ Database connected successfully");
  } catch (error) {
    console.error("❌ Error connecting to database:", error.message);
    throw error;
  }
}


module.exports.createDBHandShake = createDBHandShake;