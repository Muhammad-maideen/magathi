const mongoose = require('mongoose');
const { logger } = require('./logger');

/**
 * Ensures MongoDB connection is ready for database operations
 * Uses the existing connection from server.js instead of creating new ones
 * @returns {Promise<void>}
 * @throws {Error} If connection cannot be established after timeout
 */
async function ensureDBConnection() {
  // If already connected and ping succeeds, we're good
  if (mongoose.connection.readyState === 1) {
    try {
      await mongoose.connection.db.admin().ping();
      return; // Connection is working
    } catch (error) {
      logger.warn("Connection ping failed, connection may be stale");
      // Connection exists but ping failed - need to reconnect
      // But don't disconnect here, let server.js handle reconnection
    }
  }

  // If connecting (state 2), wait for it
  if (mongoose.connection.readyState === 2) {
    logger.debug("MongoDB connection in progress, waiting...");
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        mongoose.connection.removeListener('connected', onConnected);
        mongoose.connection.removeListener('error', onError);
        reject(new Error('Connection timeout: waiting for existing connection attempt'));
      }, 30000); // Wait up to 30 seconds

      const cleanup = () => {
        clearTimeout(timeout);
      };

      const onConnected = () => {
        cleanup();
        // Verify with ping after connection
        mongoose.connection.db.admin().ping()
          .then(() => resolve())
          .catch((err) => reject(new Error(`Connection established but ping failed: ${err.message}`)));
      };

      const onError = (err) => {
        cleanup();
        reject(err);
      };

      mongoose.connection.once('connected', onConnected);
      mongoose.connection.once('error', onError);
    });
    return;
  }

  // If disconnected (state 0), trigger reconnection
  logger.debug("MongoDB disconnected, attempting reconnection...");
  
  try {
    const MONGODB_URI = process.env.MONGODB_URI;
    if (!MONGODB_URI) {
      throw new Error("MONGODB_URI is not set in environment variables");
    }
    
    // Use same connection options as server.js
    const connectOptions = {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 30000,
      socketTimeoutMS: 45000,
      retryWrites: true,
      retryReads: true,
      connectTimeoutMS: 30000,
      bufferCommands: false,
      maxIdleTimeMS: 30000,
      heartbeatFrequencyMS: 10000,
      compressors: ['zlib'],
      zlibCompressionLevel: 6
    };
    
    // Try to reconnect (mongoose handles duplicate connections gracefully)
    await mongoose.connect(MONGODB_URI, connectOptions);
    
    // Wait for connection to be ready
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => {
        mongoose.connection.removeListener('connected', onConnected);
        mongoose.connection.removeListener('error', onError);
        reject(new Error('Connection timeout'));
      }, 30000);

      const cleanup = () => {
        clearTimeout(timeout);
      };

      const onConnected = () => {
        cleanup();
        // Verify with ping
        mongoose.connection.db.admin().ping()
          .then(() => resolve())
          .catch((err) => reject(new Error(`Connection established but ping failed: ${err.message}`)));
      };

      const onError = (err) => {
        cleanup();
        reject(err);
      };

      // Check if already connected before setting up listeners
      if (mongoose.connection.readyState === 1) {
        mongoose.connection.db.admin().ping()
          .then(() => {
            cleanup();
            resolve();
          })
          .catch(() => {
            mongoose.connection.once('connected', onConnected);
            mongoose.connection.once('error', onError);
          });
      } else {
        mongoose.connection.once('connected', onConnected);
        mongoose.connection.once('error', onError);
      }
    });
  } catch (error) {
    logger.error("Database connection check failed:", { error: error.message });
    throw new Error(`Database connection unavailable: ${error.message}`);
  }
}

/**
 * Check if database is currently available
 * @returns {Promise<boolean>}
 */
async function isDBAvailable() {
  try {
    if (mongoose.connection.readyState === 1) {
      await mongoose.connection.db.admin().ping();
      return true;
    }
    return false;
  } catch (error) {
    return false;
  }
}

module.exports = {
  ensureDBConnection,
  isDBAvailable
};

