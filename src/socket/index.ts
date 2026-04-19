import { Server } from 'socket.io';
import { socketAuthMiddleware } from './middleware/socketAuth';
import { registerChatHandlers } from './handlers/chat.handler';
import { registerGiftHandlers } from './handlers/gift.handler';
import { registerDiceHandlers } from './handlers/dice.handler';
import { registerPresenceHandlers } from './handlers/presence.handler';

export const initSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:3000',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    connectionStateRecovery: {
      maxDisconnectionDuration: 2 * 60 * 1000, // 2 minutes
      skipMiddlewares: true,
    },
  });

  // Auth middleware
  io.use(socketAuthMiddleware);

  io.on('connection', (socket) => {
    console.log(`🔌 ${socket.user.username} connected [${socket.id}]`);

    // Register all handlers
    registerPresenceHandlers(io, socket);
    registerChatHandlers(io, socket);
    registerGiftHandlers(io, socket);
    registerDiceHandlers(io, socket);

    socket.on('error', (err) => {
      console.error(`Socket error [${socket.user?.username}]:`, err.message);
    });
  });

  return io;
};