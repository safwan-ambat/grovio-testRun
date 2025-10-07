import mongoose, { Mongoose } from "mongoose";

// Type declarations for global variables
declare global {
  var mongoose: {
    conn: Mongoose | null;
    promise: Promise<Mongoose> | null;
  };
}

// Initialize cached object
let cached = global.mongoose || { conn: null, promise: null };

if (!cached) {
  cached = global.mongoose = { conn: null, promise: null };
}

const MONGODB_URI = process.env.MONGO_URI;

if (!MONGODB_URI) {
  throw new Error(
    "Please define the MONGO_URI environment variable inside .env"
  );
}

const dbConnect = async (): Promise<Mongoose> => {
  // Return cached connection if available
  if (cached.conn) {
    return cached.conn;
  }

  // If no cached promise, create new connection
  if (!cached.promise) {
    const opts = {
      dbName: "Grovio_MAIN_DB",
      bufferCommands: true,
      // SSL/TLS Configuration
      ssl: true,
      retryWrites: true,
      // Connection timeout settings
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      // Additional stability options
      maxPoolSize: 10,
      minPoolSize: 1,
    };

    try {
      cached.promise = mongoose.connect(MONGODB_URI, opts);
    } catch (e) {
      cached.promise = null;
      throw e;
    }
  }

  // Wait for connection
  try {
    cached.conn = await cached.promise;
    console.log("Connected to MongoDB:", cached.conn.connection.host);
    console.log("Database name:", cached.conn.connection.db?.databaseName);
    return cached.conn;
  } catch (e) {
    cached.promise = null;
    cached.conn = null;
    throw e;
  }
};

// For Discord database connection, use a separate connection
const dbConnect_discord = async () => {
  try {
    // Check if already connected to Discord database
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.db?.databaseName === "Grovio_Discord"
    ) {
      console.log("Already connected to Discord DB");
      return mongoose.connection;
    }

    // Close existing connection if connected to different database
    if (mongoose.connection.readyState === 1) {
      console.log("Closing existing connection to switch to Discord DB");
      await mongoose.connection.close();
    }

    const opts = {
      dbName: "Grovio_Discord",
      bufferCommands: true,
      // SSL/TLS Configuration
      ssl: true,
      retryWrites: true,
      // Connection timeout settings
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      // Additional stability options
      maxPoolSize: 10,
      minPoolSize: 1,
    };

    console.log("Discord DB - Attempting connection...");
    await mongoose.connect(MONGODB_URI, opts);

    console.log("Connected to Discord DB:", mongoose.connection.host);
    console.log("Discord Database name:", mongoose.connection.db?.databaseName);

    return mongoose.connection;
  } catch (error) {
    console.error("Discord DB connection error:", error);
    throw error;
  }
};

// For Telegram database connection, use a separate connection
const dbConnect_telegram = async () => {
  try {
    // Always ensure OTP model is imported/registered
    await import("./models/OTP");

    // Check if already connected to Telegram database
    if (
      mongoose.connection.readyState === 1 &&
      mongoose.connection.db?.databaseName === "Grovio_Telegram"
    ) {
      console.log("Already connected to Telegram DB");
      return mongoose.connection;
    }

    // Close existing connection if connected to different database
    if (mongoose.connection.readyState === 1) {
      console.log("Closing existing connection to switch to Telegram DB");
      await mongoose.connection.close();
    }

    const opts = {
      dbName: "Grovio_Telegram",
      bufferCommands: false,
      // SSL/TLS Configuration
      ssl: true,
      retryWrites: true,
      // Connection timeout settings
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
      // Additional stability options
      maxPoolSize: 10,
      minPoolSize: 1,
    };

    console.log("Telegram DB - Attempting connection...");
    await mongoose.connect(MONGODB_URI, opts);

    console.log("Connected to Telegram DB:", mongoose.connection.host);
    console.log(
      "Telegram Database name:",
      mongoose.connection.db?.databaseName
    );

    return mongoose.connection;
  } catch (error) {
    console.error("Telegram DB connection error:", error);
    throw error;
  }
};

export default dbConnect;
export { dbConnect_discord, dbConnect_telegram };
