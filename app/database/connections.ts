// database/connections.ts
import mongoose from "mongoose";

// Utility function to ensure database connection is ready
export async function ensureConnectionReady(connection: any, context: string) {
  if (connection.readyState !== 1) {
    const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
    console.log(`${context} - Database connection state: ${states[connection.readyState]}, waiting for connection...`);
    await new Promise<void>((resolve, reject) => {
      if (connection.readyState === 1) {
        resolve();
      } else if (connection.readyState === 0) {
        // Connection is disconnected, try to reconnect
        connection.once('connected', () => resolve());
        connection.once('error', reject);
        // Timeout after 10 seconds
        setTimeout(() => reject(new Error('Database connection timeout')), 10000);
      } else {
        // Connection is connecting or disconnecting
        connection.once('connected', () => resolve());
        connection.once('error', reject);
        // Timeout after 10 seconds
        setTimeout(() => reject(new Error('Database connection timeout')), 10000);
      }
    });
    console.log(`${context} - Database connection established successfully`);
  }
}

export const dbConnect = mongoose.createConnection(process.env.MONGO_URI!, {
  dbName: "Grovio_MAIN_DB",
  // SSL/TLS Configuration
  ssl: true,
  retryWrites: true,
  // Connection timeout settings
  serverSelectionTimeoutMS: 10000,
  socketTimeoutMS: 45000,
  // Additional stability options
  maxPoolSize: 10,
  minPoolSize: 1,
});

export const dbConnect_discord = mongoose.createConnection(
  process.env.MONGO_URI!,
  {
    dbName: "Grovio_Discord",
    // SSL/TLS Configuration
    ssl: true,
    retryWrites: true,
    // Connection timeout settings
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    // Additional stability options
    maxPoolSize: 10,
    minPoolSize: 1,
  }
);

export const dbConnect_telegram = mongoose.createConnection(
  process.env.MONGO_URI!,
  {
    dbName: "Grovio_Telegram",
    // SSL/TLS Configuration
    ssl: true,
    retryWrites: true,
    // Connection timeout settings
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    // Additional stability options
    maxPoolSize: 10,
    minPoolSize: 1,
  }
);

export const dbConnect_farcaster = mongoose.createConnection(
  process.env.MONGO_URI!,
  {
    dbName: "Grovio_Farcaster",
    // SSL/TLS Configuration
    ssl: true,
    retryWrites: true,
    // Connection timeout settings
    serverSelectionTimeoutMS: 10000,
    socketTimeoutMS: 45000,
    // Additional stability options
    maxPoolSize: 10,
    minPoolSize: 1,
  }
);