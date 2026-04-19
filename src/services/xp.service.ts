import User from '../models/User.model';
import { XP_REWARDS, calculateLevel } from '../config/constants';

/**
 * Award XP to a user and recalculate level.
 * Returns the updated user and whether they leveled up.
 */
export const awardXp = async (userId, xpType) => {
  const amount = XP_REWARDS[xpType];
  if (!amount) throw new Error(`Invalid XP type: ${xpType}`);

  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  const previousLevel = user.level;
  user.totalXp += amount;
  user.level = calculateLevel(user.totalXp);
  await user.save();

  const leveledUp = user.level > previousLevel;

  return {
    user,
    xpAwarded: amount,
    newLevel: user.level,
    leveledUp,
    previousLevel,
  };
};

/**
 * Claim daily login bonus (50 XP).
 * Returns null if bonus already claimed today.
 */
export const claimDailyBonus = async (userId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  if (!user.canClaimDailyBonus()) {
    return null; // Already claimed today
  }

  const previousLevel = user.level;
  user.totalXp += XP_REWARDS.DAILY_LOGIN;
  user.level = calculateLevel(user.totalXp);
  user.lastDailyBonus = new Date();
  user.lastLogin = new Date();
  await user.save();

  return {
    xpAwarded: XP_REWARDS.DAILY_LOGIN,
    newLevel: user.level,
    leveledUp: user.level > previousLevel,
    totalXp: user.totalXp,
  };
};