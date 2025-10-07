"use server";

import dbConnect, { dbConnect_telegram } from "@/app/database";
import OTP from "@/app/database/models/OTP";
import Social from "@/app/database/models/Social";
import Organization from "@/app/database/models/Organization";

// Helper function to handle OTP processing
const handleOTPFound = async (orgId: string, otpDoc: any) => {
  // Use a fresh mongoose instance for main database operations
  const mongoose = (await import("mongoose")).default;

  // Force close any existing connection
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.close();
  }

  // Connect directly to main database with fresh connection
  const MONGODB_URI = process.env.MONGO_URI;
  if (!MONGODB_URI) {
    throw new Error("MONGO_URI environment variable not set");
  }

  await mongoose.connect(MONGODB_URI, {
    dbName: "Grovio_MAIN_DB",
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
  });

  console.log("Connected to main DB:", mongoose.connection.db?.databaseName);

  const org = await Organization.findOne({
    externalOrgId: orgId,
  });

  if (!org) {
    throw new Error("Organization not found");
  }

  let social = await Social.findOne({
    orgId: org.g_id,
  });

  if (!social) {
    // Create new Social document if it doesn't exist (onboarding flow)
    social = await Social.create({
      orgId: org.g_id,
      social_id: [],
    });
    console.log(
      "[connectTelegramToSocial] Created new social document for orgId:",
      orgId
    );
  }

  // Check if there's an existing inactive Telegram entry for this chat_id
  const existingTelegramIndex = social.social_id.findIndex(
    (connection: any) =>
      connection.platform?.toLowerCase() === "telegram" &&
      connection.server_id == String(otpDoc.chat_id) &&
      connection.active === false
  );

  if (existingTelegramIndex !== -1) {
    console.log(
      `🔄 Found existing inactive Telegram record at index ${existingTelegramIndex}`
    );
    console.log(`Updating existing entry for chat_id: ${otpDoc.chat_id}`);

    // Update existing inactive record
    const updateResult = await Social.findOneAndUpdate(
      {
        orgId: org.g_id,
        "social_id.platform": "telegram",
        "social_id.server_id": String(otpDoc.chat_id),
        "social_id.active": false,
      },
      {
        $set: {
          "social_id.$.server_name": otpDoc.group_name,
          "social_id.$.active": true,
        },
      },
      { new: true }
    );

    console.log(
      "[connectTelegramToSocial] Updated existing Telegram record:",
      updateResult
    );
    return true;
  } else {
    console.log("📱 Creating new Telegram connection entry");

    // Create new entry with active: true
    const newSocial = await Social.updateOne(
      { orgId: org.g_id },
      {
        $push: {
          social_id: {
            platform_id: "T001",
            server_id: String(otpDoc.chat_id),
            server_name: otpDoc.group_name,
            platform: "telegram",
            active: true, // Set active to true for new entries
          },
        },
      }
    );

    console.log(
      "[connectTelegramToSocial] Created new social data:",
      newSocial
    );
    return true;
  }
};

export const connectTelegramToSocial = async (orgId: string, otp: string) => {
  try {
    // Try Telegram database first
    await dbConnect_telegram();

    // Use atomic update to mark OTP as used and get the document
    const telegramOtpDoc = await OTP.findOneAndUpdate(
      {
        otp: otp,
        used: false,
        expires_at: { $gt: new Date() },
      },
      {
        used: true,
      },
      {
        new: false, // Return original document before update
      }
    );

    if (!telegramOtpDoc) {
      // Check if OTP exists but is already used or expired
      const existingOtp = await OTP.findOne({ otp: otp });
      if (!existingOtp) {
        throw new Error("OTP not found");
      } else if (existingOtp.used) {
        throw new Error("OTP has already been used");
      } else if (existingOtp.expires_at <= new Date()) {
        throw new Error("OTP has expired");
      } else {
        throw new Error("Invalid OTP state");
      }
    }

    console.log(
      "[connectTelegramToSocial] OTP validated and marked as used:",
      otp
    );

    // Process the OTP and connect Telegram
    const result = await handleOTPFound(orgId, telegramOtpDoc);
    return result;
  } catch (error) {
    console.error("Error connecting Telegram to social:", error);
    throw error;
  }
};
