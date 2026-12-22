import { User } from '../models/index.js';
import ApiError from './ApiError.js';

// Creates the login User for a student/teacher profile
export const createLoginAccount = async ({ name, email, password, role, phone }) => {
  if (await User.exists({ email })) {
    throw new ApiError(409, 'A user with this email already exists');
  }
  return User.create({ name, email, password, role, phone });
};

export const syncUserDetails = (userId, details) => {
  if (!userId) return null;
  return User.updateOne({ _id: userId }, details);
};
