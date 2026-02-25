import mongoose, { Schema, Document } from 'mongoose';
import { env } from '../config/env';

export interface INotification extends Document {
  userId: string;
  type: string;
  payload: Record<string, any>;
  status: string;
  createdAt: Date;
}

const NotificationSchema = new Schema<INotification>({  
  userId: {
    type: String,
    required: true,
    index: true,
  },
  type: {
    type: String,
    required: true,
  },
  payload: {
    type: Schema.Types.Mixed,
    required: true,
  },
  status: {
    type: String,
    required: true,
  },
  createdAt: {
    type: Date,
    default: Date.now,
    index: true,
  },
});

// Compound index for efficient queries
NotificationSchema.index({ userId: 1, createdAt: -1 });

// Create separate connection for notifications database
const notificationsConnection = mongoose.createConnection(env.MONGODB_URI);

export const Notification = notificationsConnection.model<INotification>('Notification', NotificationSchema);