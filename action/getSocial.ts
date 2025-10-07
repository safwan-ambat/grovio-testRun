"use server";

import Social from "@/app/database/models/Social";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";

export async function getSocial() {
  try {
    const { userId, orgId } = await auth();
    if (!userId) {
      return null;
    }

    // Ensure database connection
    await dbConnect();

    const org = await Organization.findOne({
      externalOrgId: orgId,
    });

    if (!org) {
      console.error("Organization not found for orgId:", orgId);
      return null;
    }

    const social = await Social.findOne({
      orgId: org.g_id,
    });

    console.log("Social data found:", !!social);

    // Convert Mongoose document to plain object and serialize ObjectId to string
    return social ? JSON.parse(JSON.stringify(social)) : null;
  } catch (error) {
    console.error("Error in getSocial:", error);
    return null;
  }
}
