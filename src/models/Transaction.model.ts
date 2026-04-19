import mongoose from 'mongoose';
import { TRANSACTION_TYPES, GIFT_TYPES } from '../config/constants';

const transactionSchema = new mongoose.Schema(
  {
    senderId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    receiverId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null, // null for purchases/rewards (system transactions)
    },
    amount: {
      type: Number,
      required: true,
      min: [0, 'Amount cannot be negative'],
    },
    type: {
      type: String,
      enum: Object.values(TRANSACTION_TYPES),
      required: true,
    },
    metadata: {
      giftType: {
        type: String,
        enum: [...GIFT_TYPES, null],
        default: null,
      },
      gameType: {
        type: String,
        default: null,
      },
      bkashTrxId: {
        type: String,
        default: null,
      },
      roomId: {
        type: String,
        default: null,
      },
      note: {
        type: String,
        maxlength: 100,
        default: null,
      },
    },
    status: {
      type: String,
      enum: ['pending', 'completed', 'failed', 'reversed'],
      default: 'completed',
    },
    // Balance snapshots after transaction (for audit trail)
    senderBalanceAfter: {
      type: Number,
      default: null,
    },
    receiverBalanceAfter: {
      type: Number,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Compound index for efficient ledger queries
transactionSchema.index({ senderId: 1, createdAt: -1 });
transactionSchema.index({ receiverId: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });

const Transaction = mongoose.model('Transaction', transactionSchema);
export default Transaction;