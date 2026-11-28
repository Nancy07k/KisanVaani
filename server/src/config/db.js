import mongoose from 'mongoose';

let dbState = {
  configured: false,
  connected: false,
  lastError: null,
};

/**
 * Connect to MongoDB when MONGODB_URI is provided.
 * Fails gracefully so core voice/AI/weather features remain available
 * in stateless session mode when persistence is not configured.
 */
export async function connectDB() {
  const uri = process.env.MONGODB_URI?.trim();
  if (!uri) {
    dbState = {
      configured: false,
      connected: false,
      lastError: null,
    };
    console.info('[DB] MONGODB_URI not set. Running in stateless session mode.');
    return false;
  }

  dbState.configured = true;

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    dbState.connected = true;
    dbState.lastError = null;
    console.info('[DB] Connected to MongoDB.');

    mongoose.connection.on('disconnected', () => {
      dbState.connected = false;
      console.warn('[DB] MongoDB disconnected.');
    });

    mongoose.connection.on('reconnected', () => {
      dbState.connected = true;
      dbState.lastError = null;
      console.info('[DB] MongoDB reconnected.');
    });

    return true;
  } catch (error) {
    dbState.connected = false;
    dbState.lastError = error.message;
    console.warn('[DB] MongoDB connection failed; continuing in stateless mode:', error.message);
    return false;
  }
}

export function isDBConnected() {
  return mongoose.connection.readyState === 1;
}

export function getDBStatus() {
  return {
    configured: dbState.configured,
    connected: isDBConnected(),
    readyState: mongoose.connection.readyState,
  };
}
