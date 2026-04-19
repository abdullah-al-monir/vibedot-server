import { Router } from 'express';
import User from '../models/User.model';
import { protect } from '../middleware/auth.middleware';

const router = Router();

router.use(protect);

// Get user profile by username
router.get('/profile/:username', async (req, res, next) => {
  try {
    const user = await User.findOne({ username: req.params.username });
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    res.json({ success: true, user: user.toPublicProfile() });
  } catch (error) {
    next(error);
  }
});

// Update own profile
router.patch('/me', async (req, res, next) => {
  try {
    const allowedFields = ['bio', 'avatar'];
    const updates = {};
    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) updates[field] = req.body[field];
    });

    const user = await User.findByIdAndUpdate(req.user._id, updates, {
      new: true,
      runValidators: true,
    });

    res.json({ success: true, user: user.toPublicProfile() });
  } catch (error) {
    next(error);
  }
});

// Get online users in a room
router.get('/online/:roomId', async (req, res, next) => {
  try {
    const users = await User.find({
      isOnline: true,
      currentRoom: req.params.roomId,
    }).select('username avatar level isOnline');

    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
});

// Search users
router.get('/search', async (req, res, next) => {
  try {
    const { q } = req.query;
    if (!q || q.length < 2) return res.json({ success: true, users: [] });

    const users = await User.find({
      username: { $regex: q, $options: 'i' },
    })
      .select('username avatar level isOnline')
      .limit(10);

    res.json({ success: true, users });
  } catch (error) {
    next(error);
  }
});

export default router;