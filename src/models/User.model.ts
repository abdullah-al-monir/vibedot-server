import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { calculateLevel } from '../config/constants';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: [true, 'Username is required'],
      unique: true,
      trim: true,
      minlength: [3, 'Username must be at least 3 characters'],
      maxlength: [20, 'Username cannot exceed 20 characters'],
      match: [/^[a-zA-Z0-9_]+$/, 'Username can only contain letters, numbers, and underscores'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: {
      type: String,
      required: [true, 'Password is required'],
      minlength: [6, 'Password must be at least 6 characters'],
      select: false,
    },
    avatar: {
      type: String,
      default: null,
    },
    bio: {
      type: String,
      maxlength: [150, 'Bio cannot exceed 150 characters'],
      default: '',
    },
    totalXp: {
      type: Number,
      default: 0,
      min: 0,
    },
    level: {
      type: Number,
      default: 0,
    },
    vibeCoins: {
      type: Number,
      default: 100, // Starting coins for new users
      min: 0,
    },
    lastLogin: {
      type: Date,
      default: null,
    },
    lastDailyBonus: {
      type: Date,
      default: null,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    socketId: {
      type: String,
      default: null,
    },
    currentRoom: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);

// Hash password before saving
userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

// Recalculate level when XP changes
userSchema.pre('save', function (next) {
  if (this.isModified('totalXp')) {
    this.level = calculateLevel(this.totalXp);
  }
  next();
});

// Compare password method
userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Check if daily login bonus is available
userSchema.methods.canClaimDailyBonus = function () {
  if (!this.lastDailyBonus) return true;
  const lastBonus = new Date(this.lastDailyBonus);
  const now = new Date();
  return now - lastBonus >= 24 * 60 * 60 * 1000;
};

// Safe public profile (no password)
userSchema.methods.toPublicProfile = function () {
  return {
    _id: this._id,
    username: this.username,
    avatar: this.avatar,
    bio: this.bio,
    level: this.level,
    totalXp: this.totalXp,
    vibeCoins: this.vibeCoins,
    isOnline: this.isOnline,
    currentRoom: this.currentRoom,
    createdAt: this.createdAt,
  };
};

const User = mongoose.model('User', userSchema);
export default User;