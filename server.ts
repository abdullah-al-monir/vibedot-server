import 'dotenv/config';
import http from 'http';
import app from './src/app';
import connectDB from './src/config/db';
import { initSocket } from './src/socket/index';

const PORT = process.env.PORT || 5000;

const start = async () => {
  await connectDB();

  const httpServer = http.createServer(app);
  const io = initSocket(httpServer);

  // Make io available to Express routes if needed
  app.set('io', io);

  httpServer.listen(PORT, () => {
    console.log(`
╔══════════════════════════════════╗
║        VibeDot API Server        ║
║  🚀  Running on port ${PORT}       ║
║  📡  Socket.io enabled           ║
╚══════════════════════════════════╝
    `);
  });

  // Graceful shutdown
  process.on('SIGTERM', () => {
    console.log('SIGTERM received. Shutting down gracefully...');
    httpServer.close(() => {
      console.log('Server closed.');
      process.exit(0);
    });
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});