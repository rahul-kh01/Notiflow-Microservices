import mongoose from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://harshsaini132159:2004%40Harshsaini@cluster0.wixojqi.mongodb.net/Notiflow?retryWrites=true&w=majority';

class MongoConnection {
  async connect(): Promise<void> {
    try {
      await mongoose.connect(MONGODB_URI);
      console.log('[INFO] MongoDB connected');
    } catch (error) {
      console.error('[ERROR] MongoDB connection failed:', error);
      throw error;
    }
  }

  async disconnect(): Promise<void> {
    try {
      await mongoose.disconnect();
      console.log('[INFO] MongoDB disconnected');
    } catch (error) {
      console.error('[ERROR] MongoDB disconnect error:', error);
    }
  }
}

export const mongoConnection = new MongoConnection();