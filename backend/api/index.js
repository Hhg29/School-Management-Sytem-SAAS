
import mongoose from 'mongoose';
import app from '../app.js';
import connectDB from '../config/db.js';

let dbConnectionPromise;

async function ensureDBConnection() {
  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!dbConnectionPromise) {
    dbConnectionPromise = connectDB().catch((error) => {
      dbConnectionPromise = null;
      throw error;
    });
  }

  await dbConnectionPromise;
}

export default async function handler(req, res) {
  try {
    await ensureDBConnection();
    return app(req, res);
  } catch (error) {
    console.error('Vercel API initialization error:', error);

    return res.status(503).json({
      success: false,
      message: 'Database connection unavailable'
    });
  }
}
