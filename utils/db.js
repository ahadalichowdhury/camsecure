/**
 * Database Connection
 * MongoDB connection utility
 */

import mongoose from 'mongoose';
import config from '../config/index.js';
import { logInfo, logError } from './logger.js';

/**
 * Connect to MongoDB
 * @returns {Promise<void>}
 */
export async function connectDatabase() {
  try {
    const dbUri = process.env.DATABASE_URI || 'mongodb://localhost:27017/camsecure';
    
    await mongoose.connect(dbUri, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });

    logInfo(`✅ MongoDB connected: ${mongoose.connection.host}`);

    // Handle connection events
    mongoose.connection.on('error', (error) => {
      logError('MongoDB connection error', error);
    });

    mongoose.connection.on('disconnected', () => {
      logInfo('MongoDB disconnected');
    });

    // Graceful shutdown
    process.on('SIGINT', async () => {
      await mongoose.connection.close();
      logInfo('MongoDB connection closed through app termination');
      process.exit(0);
    });

  } catch (error) {
    logError('MongoDB connection failed', error);
    process.exit(1);
  }
}

/**
 * Disconnect from MongoDB
 * @returns {Promise<void>}
 */
export async function disconnectDatabase() {
  try {
    await mongoose.connection.close();
    logInfo('MongoDB disconnected');
  } catch (error) {
    logError('MongoDB disconnection error', error);
  }
}

/**
 * Get database connection status
 * @returns {string}
 */
export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  
  return states[mongoose.connection.readyState] || 'unknown';
}

export default {
  connectDatabase,
  disconnectDatabase,
  getDatabaseStatus,
};

