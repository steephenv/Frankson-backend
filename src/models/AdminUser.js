import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

export const PERMISSIONS = ['wishes', 'gallery', 'events', 'settings'];

const adminUserSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  name: { type: String, trim: true, default: '' },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['owner', 'editor'], default: 'editor' },
  // Owners may do everything; editors only what is listed here.
  permissions: { type: [{ type: String, enum: PERMISSIONS }], default: [] },
  sessions: { type: [{ _id: false, id: String, expiresAt: Date }], default: [], select: false },
}, { timestamps: true });

adminUserSchema.statics.hashPassword = (password) => bcrypt.hash(password, 12);
adminUserSchema.methods.verifyPassword = function verifyPassword(password) {
  return bcrypt.compare(password, this.passwordHash);
};
adminUserSchema.methods.can = function can(permission) {
  return this.role === 'owner' || this.permissions.includes(permission);
};

export const AdminUser = mongoose.model('AdminUser', adminUserSchema);
