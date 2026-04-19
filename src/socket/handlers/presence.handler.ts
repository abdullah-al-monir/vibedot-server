import User from '../../models/User.model';
import Room from '../../models/Room.model';

export const registerPresenceHandlers = (io, socket) => {
  // On connect — mark online
  const markOnline = async () => {
    try {
      await User.findByIdAndUpdate(socket.user._id, {
        isOnline: true,
        socketId: socket.id,
      });
      // Broadcast to all connected clients
      io.emit('presence:online', {
        userId: socket.user._id,
        username: socket.user.username,
      });
    } catch (_) {}
  };

  markOnline();

  // On disconnect
  socket.on('disconnect', async () => {
    try {
      const roomId = socket.currentRoom;

      await User.findByIdAndUpdate(socket.user._id, {
        isOnline: false,
        socketId: null,
        currentRoom: null,
      });

      io.emit('presence:offline', {
        userId: socket.user._id,
        username: socket.user.username,
      });

      if (roomId) {
        socket.to(roomId).emit('user:left', {
          userId: socket.user._id,
          username: socket.user.username,
          roomId,
        });
        await Room.findByIdAndUpdate(roomId, {
          $inc: { activeUsers: -1 },
        }).catch(() => {});
      }
    } catch (_) {}
  });
};