import Chat from '../../models/Chat.model';
import { sendGift } from '../../services/wallet.service';
import { awardXp } from '../../services/xp.service';
import { COIN_COSTS } from '../../config/constants';

export const registerGiftHandlers = (io, socket) => {
  socket.on('gift:send', async ({ roomId, receiverId, giftType }) => {
    try {
      if (!roomId || !receiverId || !giftType) {
        return socket.emit('gift:error', { message: 'Missing required gift parameters' });
      }

      const cost = COIN_COSTS[giftType.toUpperCase()];
      if (!cost) {
        return socket.emit('gift:error', { message: `Unknown gift type: ${giftType}` });
      }

      // Process the coin transfer
      const result = await sendGift(socket.user._id, receiverId, giftType, roomId);

      // Save gift message to chat history
      const message = await Chat.create({
        roomId,
        senderId: socket.user._id,
        content: `sent a ${giftType} 🎁`,
        type: 'gift',
        metadata: {
          giftType,
          targetUserId: receiverId,
        },
      });

      await message.populate('senderId', 'username avatar level');

      const giftPayload = {
        _id: message._id,
        roomId,
        type: 'gift',
        giftType,
        sender: {
          _id: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar,
          level: socket.user.level,
        },
        receiverId,
        cost,
        createdAt: message.createdAt,
      };

      // Broadcast gift event to whole room (triggers animation on all clients)
      io.to(roomId).emit('gift:received', giftPayload);

      // Notify sender of new balance
      socket.emit('wallet:updated', { newBalance: result.senderBalance });

      // Award XP to sender
      const xpResult = await awardXp(socket.user._id, 'GIFT_SENT');
      socket.user.level = xpResult.user.level;

      if (xpResult.leveledUp) {
        io.to(roomId).emit('user:levelup', {
          userId: socket.user._id,
          username: socket.user.username,
          newLevel: xpResult.newLevel,
        });
      }
    } catch (error) {
      const message =
        error.message === 'Insufficient VibeCoin balance'
          ? 'Not enough VibeCoins! Top up your wallet.'
          : 'Failed to send gift. Please try again.';
      socket.emit('gift:error', { message });
    }
  });
};