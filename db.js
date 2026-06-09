const mongoose = require('mongoose');

console.log("Loaded MONGO_URI:", process.env.MONGO_URI ? "✅ Found" : "❌ Not found");
const connectDB = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log('MongoDB connected!');
  } catch (err) {
    console.error('Connection error:', err);
    process.exit(1);
  }
};

module.exports = connectDB;