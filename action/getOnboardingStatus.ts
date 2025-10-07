"use server";
import Organization from "@/app/database/models/Organization";
import { auth } from "@clerk/nextjs/server";

export const getOnboardingData = async () => {
  try {
    const { userId, orgId } = await auth();

    // If no user or organization, onboarding is not completed
    if (!userId || !orgId) {
      console.log("No userId or orgId found, returning false");
      return false;
    }

    // Use mongoose directly with SSL configuration to avoid cached connection issues
    const mongoose = await import("mongoose");

    // Force a fresh connection with SSL if not connected
    if (mongoose.default.connection.readyState !== 1) {
      console.log("Connecting to MongoDB with SSL configuration...");
      await mongoose.default.connect(process.env.MONGO_URI!, {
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
      });
    }

    const org = await Organization.findOne({
      externalOrgId: orgId,
    });

    if (!org) {
      console.log("No organization found for orgId:", orgId);
      return false;
    }

    console.log("Organization onboarding status:", org.onboardingCompleted);
    return org.onboardingCompleted === true;
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    // Return false on error to ensure user is redirected to onboarding
    return false;
  }
};

export const UpdataOnboardingData = async () => {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      console.error("No userId or orgId found in UpdataOnboardingData");
      return false;
    }

    // Use mongoose directly with SSL configuration to avoid cached connection issues
    const mongoose = await import("mongoose");

    // Force a fresh connection with SSL if not connected
    if (mongoose.default.connection.readyState !== 1) {
      console.log("Connecting to MongoDB with SSL configuration...");
      await mongoose.default.connect(process.env.MONGO_URI!, {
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
      });
    }

    const result = await Organization.findOneAndUpdate(
      { externalOrgId: orgId },
      { onboardingCompleted: true },
      { new: true }
    );

    if (!result) {
      console.error("No organization found with externalOrgId:", orgId);
      return false;
    }

    console.log("Onboarding completed for organization:", orgId);
    return true;
  } catch (error) {
    console.error("Error updating onboarding status:", error);
    return false;
  }
};
