import User from '../models/User.model';
import { generateToken } from '../middleware/auth.middleware';
import { claimDailyBonus } from '../services/xp.service';

export const register = async (req, res, next) => {
  try {
    const { username, email, password } = req.body;

    if (!username || !email || !password) {
      return res.status(400).json({ success: false, message: 'All fields are required' });
    }

    const user = await User.create({ username, email, password });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: 'Account created! Welcome to VibeDot 🎉',
      token,
      user: user.toPublicProfile(),
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required' });
    }

    const user = await User.findOne({ email }).select('+password');
    if (!user || !(await user.comparePassword(password))) {
      return res.status(401).json({ success: false, message: 'Invalid credentials' });
    }

    // Update login time
    user.lastLogin = new Date();
    user.isOnline = true;
    await user.save();

    // Try daily bonus
    let dailyBonus = null;
    try {
      dailyBonus = await claimDailyBonus(user._id);
    } catch (_) {}

    const token = generateToken(user._id);

    res.json({
      success: true,
      token,
      user: user.toPublicProfile(),
      dailyBonus,
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res) => {
  res.json({ success: true, user: req.user.toPublicProfile() });
};

export const logout = async (req, res, next) => {
  try {
    await User.findByIdAndUpdate(req.user._id, { isOnline: false, socketId: null });
    res.json({ success: true, message: 'Logged out successfully' });
  } catch (error) {
    next(error);
  }
};