import { transferCoins, recordPurchase, getUserTransactions } from '../services/wallet.service';

export const getBalance = async (req, res) => {
  res.json({
    success: true,
    balance: req.user.vibeCoins,
    level: req.user.level,
    totalXp: req.user.totalXp,
  });
};

export const transfer = async (req, res, next) => {
  try {
    const { receiverId, amount, note } = req.body;

    if (!receiverId || !amount) {
      return res.status(400).json({ success: false, message: 'receiverId and amount are required' });
    }
    if (amount < 1) {
      return res.status(400).json({ success: false, message: 'Minimum transfer is 1 VibeCoin' });
    }

    const result = await transferCoins(req.user._id, receiverId, Number(amount), { note });

    res.json({
      success: true,
      message: `${amount} VibeCoins sent successfully!`,
      ...result,
    });
  } catch (error) {
    if (error.message === 'Insufficient VibeCoin balance') {
      return res.status(400).json({ success: false, message: error.message });
    }
    next(error);
  }
};

export const purchase = async (req, res, next) => {
  try {
    const { amount, bkashTrxId } = req.body;

    if (!amount || !bkashTrxId) {
      return res.status(400).json({ success: false, message: 'Amount and transaction ID required' });
    }

    const result = await recordPurchase(req.user._id, Number(amount), bkashTrxId);

    res.json({
      success: true,
      message: 'Purchase request submitted. Will be verified within 1 hour.',
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

export const getTransactions = async (req, res, next) => {
  try {
    const { page = 1, limit = 20 } = req.query;
    const result = await getUserTransactions(req.user._id, Number(page), Number(limit));
    res.json({ success: true, ...result });
  } catch (error) {
    next(error);
  }
};