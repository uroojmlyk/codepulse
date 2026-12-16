import mongoose from 'mongoose';

let mongoConnected = false;

export const connectDB = async () => {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/codepulse';
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
    });
    mongoConnected = true;
    console.log(`✅ MongoDB Connected: ${mongoose.connection.host}`);
  } catch (err) {
    mongoConnected = false;
    console.warn(
      `⚠️  MongoDB not reachable (${err.message}). Running with local JSON persistence (server/data/db.json). Start mongod or set MONGO_URI to use MongoDB.`
    );
  }
  return mongoConnected;
};

export const isMongoConnected = () => mongoConnected && mongoose.connection.readyState === 1;
