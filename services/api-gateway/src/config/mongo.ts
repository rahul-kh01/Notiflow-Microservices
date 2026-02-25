import mongoose from 'mongoose';
import { env } from './env';

class MongoConnection {
  async connect(): Promise<void> {
    try {
      await mongoose.connect(env.MONGODB_URI);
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