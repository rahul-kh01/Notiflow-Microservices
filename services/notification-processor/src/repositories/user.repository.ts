import { User } from '../models/User.model';

class UserRepository {
  async getAllUserIds(): Promise<string[]> {
    try {
      console.log('[DEBUG] Fetching all user IDs from database');
      
      // First check if we can connect and count users
      const userCount = await User.countDocuments();
      console.log('[DEBUG] Total users in database:', userCount);
      
      if (userCount === 0) {
        console.log('[WARNING] No users found in database');
        return [];
      }
      
      // Fetch only _id field for efficiency - no full user documents
      const users = await User.find({}, { _id: 1 }).lean();
      const userIds = users.map(user => user._id.toString());
      
      console.log('[DEBUG] Retrieved user IDs:', userIds);
      return userIds;
    } catch (error) {
      console.error('[ERROR] Failed to fetch user IDs:', error);
      throw error;
    }
  }
}

export const userRepository = new UserRepository();