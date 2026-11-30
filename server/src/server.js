import dns from 'node:dns';
import dotenv from 'dotenv';
import app from './app.js';
import { connectDB } from './config/db.js';

dns.setDefaultResultOrder('ipv4first');
dotenv.config();

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.info(`[Server] KisanVaani API running on http://localhost:${PORT}`);
  });

  server.on('error', (err) => {
    if (err?.code === 'EADDRINUSE') {
      console.error(
        `[Server] Port ${PORT} is already in use. Another backend instance is likely running. Stop it or change PORT in server/.env.`
      );
      process.exit(1);
    }
    console.error('[Server] Server error:', err?.message || err);
    process.exit(1);
  });

  const shutdown = (signal) => {
    console.info(`[Server] Received ${signal}. Shutting down gracefully...`);
    server.close(() => {
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[Server] Failed to start:', err.message);
  process.exit(1);
});
