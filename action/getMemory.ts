"use server";

import Summary from "@/app/database/models/Summary";
import dbConnect from "@/app/database";
import mongoose from "mongoose";

export async function getMemory(organization_id: string) {
  try {
    // Ensure database connection
    const conn = await dbConnect();

    // Make sure we have an active connection
    if (!conn || conn.connection.readyState !== 1) {
      console.error("Database connection not ready");
      return [];
    }

    // Use the connection's db object
    const db = conn.connection.db;

    if (!db) {
      console.error("Database object not available");
      return [];
    }

    const brandSummariesCollection = db.collection("brand_summaries");

    // Find the specific organization's brand summary
    const specificDoc = await brandSummariesCollection.findOne({
      organization_id,
    });

    console.log("Fetching memory for organization_id:", organization_id);
    console.log("Found memory:", specificDoc);

    if (specificDoc) {
      // Convert MongoDB document to plain object to avoid serialization issues
      const plainDoc = {
        _id: specificDoc._id.toString(),
        organization_id: specificDoc.organization_id,
        organization_name: specificDoc.organization_name,
        summary: specificDoc.summary,
        metadata: specificDoc.metadata,
        created_at: specificDoc.created_at,
        updated_at: specificDoc.updated_at,
      };
      return [plainDoc];
    }

    return [];
  } catch (error) {
    console.error("Error in getMemory:", error);
    return [];
  }
}
