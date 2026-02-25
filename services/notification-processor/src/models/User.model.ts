import mongoose, { Schema, Document } from 'mongoose';

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://harshsaini132159:2004%40Harshsaini@cluster0.wixojqi.mongodb.net/Notiflow?retryWrites=true&w=majority';

export interface IUser extends Document {
  email: string;
  password: string;
  role: 'USER';
  createdAt: Date;
  // _id is inherited from Document as ObjectId
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
  },
  password: {
    type: String,
    required: true,
  },
  role: {
    type: String,
    enum: ['USER'],
    default: 'USER',
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

// Create separate connection to user database (same as API Gateway)
const userConnection = mongoose.createConnection(MONGODB_URI);

export const User = userConnection.model<IUser>('User', UserSchema);