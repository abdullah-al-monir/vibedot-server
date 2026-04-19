import Chat from '../../models/Chat.model';
import Room from '../../models/Room.model';
import { awardXp } from '../../services/xp.service';
import { CHAT_HISTORY_LIMIT } from '../../config/constants';

export const registerChatHandlers = (io, socket) => {
  // Join a room
  socket.on('room:join', async ({ roomId }) => {
    try {
      // Leave current room first
      if (socket.currentRoom) {
        socket.leave(socket.currentRoom);
        socket.to(socket.currentRoom).emit('user:left', {
          userId: socket.user._id,
          username: socket.user.username,
          roomId: socket.currentRoom,
        });
        await Room.findByIdAndUpdate(socket.currentRoom, { $inc: { activeUsers: -1 } }).catch(() => {});
      }

      socket.join(roomId);
      socket.currentRoom = roomId;

      // Update user's current room
      socket.user.currentRoom = roomId;
      await socket.user.save().catch(() => {});

      // Update room active user count
      await Room.findByIdAndUpdate(roomId, { $inc: { activeUsers: 1 } }).catch(() => {});

      // Send chat history to joining user
      const history = await Chat.getRoomHistory(roomId, CHAT_HISTORY_LIMIT);
      socket.emit('chat:history', { roomId, messages: history });

      // Notify others in room
      socket.to(roomId).emit('user:joined', {
        userId: socket.user._id,
        username: socket.user.username,
        avatar: socket.user.avatar,
        level: socket.user.level,
        roomId,
      });

      // Send current online users list to joining user
      const roomSockets = await io.in(roomId).fetchSockets();
      const onlineUsers = roomSockets.map((s) => ({
        userId: s.user._id,
        username: s.user.username,
        avatar: s.user.avatar,
        level: s.user.level,
      }));
      socket.emit('room:users', { roomId, users: onlineUsers });
    } catch (error) {
      socket.emit('error', { message: 'Failed to join room' });
    }
  });

  // Leave a room
  socket.on('room:leave', async ({ roomId }) => {
    socket.leave(roomId);
    if (socket.currentRoom === roomId) socket.currentRoom = null;

    await Room.findByIdAndUpdate(roomId, { $inc: { activeUsers: -1 } }).catch(() => {});

    socket.to(roomId).emit('user:left', {
      userId: socket.user._id,
      username: socket.user.username,
      roomId,
    });
  });

  // Send a message
  socket.on('message:send', async ({ roomId, content }) => {
    try {
      if (!content?.trim() || content.length > 500) return;
      if (!roomId) return;

      // Save to DB
      const message = await Chat.create({
        roomId,
        senderId: socket.user._id,
        content: content.trim(),
        type: 'text',
      });

      // Populate sender info
      await message.populate('senderId', 'username avatar level');

      const payload = {
        _id: message._id,
        roomId,
        content: message.content,
        type: 'text',
        sender: {
          _id: socket.user._id,
          username: socket.user.username,
          avatar: socket.user.avatar,
          level: socket.user.level,
        },
        createdAt: message.createdAt,
      };

      // Broadcast to all in room (including sender for confirmation)
      io.to(roomId).emit('message:new', payload);

      // Award XP
      const xpResult = await awardXp(socket.user._id, 'MESSAGE_SENT');
      if (xpResult.leveledUp) {
        io.to(roomId).emit('user:levelup', {
          userId: socket.user._id,
          username: socket.user.username,
          newLevel: xpResult.newLevel,
        });
      }
      // Update socket user cache
      socket.user.level = xpResult.user.level;
      socket.user.totalXp = xpResult.user.totalXp;

      // Update room message count + enforce cap
      await Room.findByIdAndUpdate(roomId, { $inc: { totalMessages: 1 } }).catch(() => {});
      await Chat.enforceRoomCap(roomId, CHAT_HISTORY_LIMIT).catch(() => {});

      // Confirm delivery to sender
      socket.emit('message:delivered', { tempId: content._tempId, messageId: message._id });
    } catch (error) {
      socket.emit('message:error', { message: 'Failed to send message' });
    }
  });

  // Typing indicators
  socket.on('typing:start', ({ roomId }) => {
    socket.to(roomId).emit('typing:update', {
      userId: socket.user._id,
      username: socket.user.username,
      isTyping: true,
    });
  });

  socket.on('typing:stop', ({ roomId }) => {
    socket.to(roomId).emit('typing:update', {
      userId: socket.user._id,
      username: socket.user.username,
      isTyping: false,
    });
  });
};