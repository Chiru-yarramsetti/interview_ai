/**
 * MongoDB Connection Configuration
 */
const mongoose = require('mongoose');

const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGO_URI);
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error(`❌ MongoDB Connection Error: ${error.message}`);
    console.log('⚠️  Running without database - some features may be limited');
    // Don't exit process - allow the app to run without DB for demo
  }
};

module.exports = connectDB;
