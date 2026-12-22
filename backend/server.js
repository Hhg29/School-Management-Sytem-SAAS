import 'dotenv/config';
import mongoose from 'mongoose';
import app from './app.js';
import connectDB from './config/db.js';
import { validateEnv } from './config/env.js';

const { errors, warnings } = validateEnv();
warnings.forEach((w) => console.warn(`[env warning] ${w}`));
if (errors.length) {
  console.error('\nCannot start: fix these environment variables in backend/.env (or your host dashboard):');
  errors.forEach((e) => console.error(`  - ${e}`));
  console.error('');
  process.exit(1);
}

const PORT = process.env.PORT || 5000;
let server;

const start = async () => {
  await connectDB();
  server = app.listen(PORT, () => {
    console.log(`SMS API running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
  });
};

start().catch((err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

const shutdown = (reason) => {
  console.log(`${reason} received. Shutting down gracefully...`);
  const forceExit = setTimeout(() => process.exit(1), 10000);
  forceExit.unref();

  if (!server) return process.exit(0);
  server.close(async () => {
    await mongoose.connection.close();
    process.exit(0);
  });
};

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('unhandledRejection', (err) => {
  console.error('Unhandled rejection:', err);
  shutdown('unhandledRejection');
});
