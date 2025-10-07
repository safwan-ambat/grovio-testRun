import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import mongoose from "mongoose";
import { dbConnect_discord } from "@/app/database/connections";

export async function POST(request: Request) {
  try {
    // Get the current user from Clerk
    const { userId } = await auth();

    if (!userId) {
      console.log("Moderation API - No user ID found");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    console.log("Moderation API - User ID:", userId);

    // Parse the request body first
    const moderationData = await request.json();
    console.log("Moderation API - Received data:", moderationData);

    // Using Discord database connection
    console.log("Moderation API - Using Discord database connection");

    // Get the moderation collection from Discord database
    const mongoose = require("mongoose");
    
    // Check current connection state
    console.log("Mongoose connection state:", mongoose.connection.readyState);
    console.log("Current database name:", mongoose.connection.db?.databaseName);
    
    const db = mongoose.connection.db;
    if (!db) {
      throw new Error("Database connection not established");
    }
    
    const rulesDiscordCollection = db.collection("rules_discord");
    console.log("Moderation API - Got rules_discord collection");

    // Prepare the document to insert
    const moderationRule = {
      serverid: moderationData.serverid,
      rules_data: moderationData.rules_data,
      status: moderationData.status,
      create_by: moderationData.create_by,
      created_at: moderationData.created_at,
      updated_at: moderationData.updated_at,
      custom_confidence: moderationData.custom_confidence,
      moderation: moderationData.moderation,
    };

    console.log("Moderation API - Prepared rule document:", moderationRule);

    // Check if rules already exist for this server
    console.log("Moderation API - Checking for existing rule with serverid:", moderationData.serverid);
    
    const existingRule = await rulesDiscordCollection.findOne({
      serverid: moderationData.serverid
    });

    console.log("Moderation API - Existing rule found:", existingRule);

    if (existingRule) {
      // Update existing rule
      console.log("Moderation API - Updating existing rule");
      const result = await rulesDiscordCollection.updateOne(
        { serverid: moderationData.serverid },
        { 
          $set: {
            ...moderationRule,
            updated_at: new Date().toISOString()
          }
        }
      );
      
      console.log("Moderation API - Update result:", result);
      
      return NextResponse.json({
        success: true,
        message: "Moderation rules updated successfully",
        data: result
      });
    } else {
      // Create new rule
      console.log("Moderation API - Creating new rule");
      const result = await rulesDiscordCollection.insertOne(moderationRule);
      
      console.log("Moderation API - Insert result:", result);
      
      return NextResponse.json({
        success: true,
        message: "Moderation rules created successfully",
        data: result
      });
    }

  } catch (error) {
    console.error("Error in moderation API:", error);
    return NextResponse.json(
      { 
        error: "Internal server error", 
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}

// GET endpoint to check if rules exist
export async function GET(request: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const db = dbConnect_discord.db;
    if (!db) {
      throw new Error("Database connection not established");
    }
    const rulesDiscordCollection = db.collection("rules_discord");

    // Get all rules (organization-wide)
    const rules = await rulesDiscordCollection.find({}).toArray();
    
    console.log("GET Moderation API - Found rules:", rules);

    return NextResponse.json({
      success: true,
      data: rules,
      count: rules.length
    });

  } catch (error) {
    console.error("Error in GET moderation API:", error);
    return NextResponse.json(
      { 
        error: "Internal server error", 
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
} 