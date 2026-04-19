import mongoose from 'mongoose';
import User from '../models/User.model';
import Transaction from '../models/Transaction.model';
import { COIN_COSTS, TRANSACTION_TYPES } from '../config/constants';

/**
 * Transfer coins between two users atomically using MongoDB transactions.
 * CRITICAL: Every coin movement creates a transaction record. No direct balance mutation.
 */
export const transferCoins = async (senderId, receiverId, amount, metadata = {}) => {
  if (amount <= 0) throw new Error('Amount must be greater than 0');
  if (senderId.toString() === receiverId.toString()) throw new Error('Cannot transfer to yourself');

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    // Lock both users for atomic read-modify-write
    const sender = await User.findById(senderId).session(session);
    const receiver = await User.findById(receiverId).session(session);

    if (!sender) throw new Error('Sender not found');
    if (!receiver) throw new Error('Receiver not found');
    if (sender.vibeCoins < amount) throw new Error('Insufficient VibeCoin balance');

    // Update balances
    sender.vibeCoins -= amount;
    receiver.vibeCoins += amount;

    await sender.save({ session });
    await receiver.save({ session });

    // Create ledger record
    const transaction = await Transaction.create(
      [
        {
          senderId,
          receiverId,
          amount,
          type: metadata.type || TRANSACTION_TYPES.TRANSFER,
          metadata,
          status: 'completed',
          senderBalanceAfter: sender.vibeCoins,
          receiverBalanceAfter: receiver.vibeCoins,
        },
      ],
      { session }
    );

    await session.commitTransaction();

    return {
      transaction: transaction[0],
      senderBalance: sender.vibeCoins,
      receiverBalance: receiver.vibeCoins,
    };
  } catch (error) {
    await session.abortTransaction();
    throw error;
  } finally {
    session.endSession();
  }
};

/**
 * Send a gift to another user (deducts coins + awards XP).
 */
export const sendGift = async (senderId, receiverId, giftType, roomId) => {
  const cost = COIN_COSTS[giftType.toUpperCase()];
  if (!cost) throw new Error(`Unknown gift type: ${giftType}`);

  return transferCoins(senderId, receiverId, cost, {
    type: TRANSACTION_TYPES.GIFT,
    giftType,
    roomId,
  });
};

/**
 * Record a bKash/Nagad purchase (manual verification workflow).
 */
export const recordPurchase = async (userId, amount, bkashTrxId) => {
  const user = await User.findById(userId);
  if (!user) throw new Error('User not found');

  user.vibeCoins += amount;
  await user.save();

  const transaction = await Transaction.create({
    senderId: userId,
    receiverId: userId,
    amount,
    type: TRANSACTION_TYPES.PURCHASE,
    metadata: { bkashTrxId, note: 'bKash/Nagad top-up' },
    status: 'pending', // Admin must verify
    receiverBalanceAfter: user.vibeCoins,
  });

  return { transaction, newBalance: user.vibeCoins };
};

/**
 * Get paginated transaction history for a user.
 */
export const getUserTransactions = async (userId, page = 1, limit = 20) => {
  const skip = (page - 1) * limit;
  const query = { $or: [{ senderId: userId }, { receiverId: userId }] };

  const [transactions, total] = await Promise.all([
    Transaction.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('senderId', 'username avatar level')
      .populate('receiverId', 'username avatar level')
      .lean(),
    Transaction.countDocuments(query),
  ]);

  return { transactions, total, page, pages: Math.ceil(total / limit) };
};