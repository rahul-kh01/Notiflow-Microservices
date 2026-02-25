import mongoose from 'mongoose';
import { User } from '../models/User.model';

const MONGODB_URI = process.env.MONGODB_URI;

// Simple seed script for testing SYSTEM_ALERT fan-out
async function seedUsers(): Promise<void> {
  try {
    await mongoose.connect(MONGODB_URI);
    
    // Check if users already exist
    const existingCount = await User.countDocuments();
    if (existingCount > 0) {
      console.log(`[INFO] ${existingCount} users already exist, skipping seed`);
      return;
    }

    // Create test users for fan-out
    const testUsers = [
      { email: 'user1@example.com' },
      { email: 'user2@example.com' },
      { email: 'user3@example.com' },
      { email: 'admin@example.com' },
      { email: 'test@example.com' },
    ];

    await User.insertMany(testUsers);
    console.log(`[INFO] Seeded ${testUsers.length} test users for SYSTEM_ALERT fan-out`);
    
  } catch (error) {
    console.error('[ERROR] Failed to seed users:', error);
  } finally {
    await mongoose.disconnect();
  }
}

// Run if called directly
if (require.main === module) {
  seedUsers();
}

export { seedUsers };