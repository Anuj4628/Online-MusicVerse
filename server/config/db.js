const mongoose = require('mongoose');

const connectDB = async () => {
  const MAX_RETRIES = 5;
  const RETRY_DELAY = 5000; // 5 seconds

  console.log('Attempting to connect to MongoDB...');

  for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
    try {
      const conn = await mongoose.connect(process.env.MONGO_URI);
      console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
      
      // Handle mid-runtime errors
      mongoose.connection.on('error', (err) => {
        console.error(`❌ MongoDB middleware error: ${err.message}`);
      });

      return; // success
    } catch (error) {
      console.error(`❌ MongoDB connection attempt ${attempt}/${MAX_RETRIES} failed: ${error.message}`);
      
      if (error.message.includes('querySrv ECONNREFUSED')) {
        console.warn('⚠️  DNS resolution error detected. If using MongoDB Atlas, check your network/firewall settings.');
      }

      if (attempt < MAX_RETRIES) {
        console.log(`Retrying in ${RETRY_DELAY / 1000} seconds...`);
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY));
      }
    }
  }

  console.error('🛑 CRITICAL: All MongoDB connection attempts failed.');
  console.error('Please check:');
  console.error('  1. Your MONGO_URI in .env is correct');
  console.error('  2. Your IP is whitelisted in MongoDB Atlas (Network Access > Add Current IP)');
  console.error('  3. Your network can reach MongoDB Atlas (no firewall blocking)');
  
  process.exit(1); // Exit process on failure as requested
};

module.exports = connectDB;
