import { Webhook } from "svix";
import { headers } from "next/headers";
import { clerkClient } from "@clerk/nextjs/server";
import { randomBytes } from "crypto";

import User from "@/app/database/models/User";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import OrgCredit from "@/app/database/models/OrgCredit";
import mongoose from "mongoose";
import Transactionlog from "@/app/database/models/Transactionlog";

// Function to generate a unique G_ID for users
function generateUserGId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = randomBytes(8).toString("hex");
  return `G_${timestamp}_${randomPart}`.toUpperCase();
}

// Function to generate a unique G_ID for organizations
function generateOrgGId(): string {
  const timestamp = Date.now().toString(36);
  const randomPart = randomBytes(8).toString("hex");
  return `ORG_${timestamp}_${randomPart}`.toUpperCase();
}

export async function POST(req: Request) {
  // You can find this in the Clerk Dashboard -> Webhooks -> choose the webhook

  const WEBHOOK_SECRET = process.env.CLERK_WEBHOOK_SECRET;
  await dbConnect();
  if (!WEBHOOK_SECRET) {
    throw new Error(
      "Please add CLERK_WEBHOOK_SECRET from Clerk Dashboard to .env or .env.local"
    );
  }

  // Get the headers
  const headerPayload = await headers();
  const svix_id = headerPayload.get("svix-id");
  const svix_timestamp = headerPayload.get("svix-timestamp");
  const svix_signature = headerPayload.get("svix-signature");

  // If there are no headers, error out
  if (!svix_id || !svix_timestamp || !svix_signature) {
    return new Response("Error occured -- no svix headers", {
      status: 400,
    });
  }

  // Get the body
  const payload = await req.json();
  const body = JSON.stringify(payload);

  // Create a new Svix instance with your secret.
  const wh = new Webhook(WEBHOOK_SECRET);

  let evt: unknown;

  try {
    evt = wh.verify(body, {
      "svix-id": svix_id,
      "svix-timestamp": svix_timestamp,
      "svix-signature": svix_signature,
    });
  } catch (err) {
    console.error("Error verifying webhook:", err);
    return new Response("Error occured", {
      status: 400,
    });
  }

  // Type guard to ensure evt has a 'type' property
  if (!evt || typeof evt !== "object" || !("type" in evt)) {
    return new Response("Invalid event object", { status: 400 });
  }

  const eventType = (evt as { type: string }).type;
  console.log(eventType);
  if (eventType === "user.created") {
    try {
      const email = payload.data.email_addresses[0].email_address;

      // Check if user already exists
      let existingUser = await User.findOne({ email: email });

      if (existingUser) {
        // User exists, just update their externalUserId and imageUrl
        console.log(
          "User already exists, updating external ID and image:",
          existingUser.email
        );
        existingUser.externalUserId = payload.data.id;
        existingUser.imageUrl = payload.data.image_url || existingUser.imageUrl;
        await existingUser.save();

        // Update Clerk metadata with existing gId
        try {
          const clerk = await clerkClient();
          await clerk.users.updateUserMetadata(payload.data.id, {
            publicMetadata: {
              gId: existingUser.gId,
            },
          });
          console.log(
            `Existing G_ID ${existingUser.gId} stored in Clerk session for user ${payload.data.id}`
          );
        } catch (clerkError) {
          console.error("Error updating Clerk metadata:", clerkError);
        }
      } else {
        // New user, generate G_ID and create
        const gId = generateUserGId();

        const newUser = new User({
          externalUserId: payload.data.id,
          email: email,
          gId: gId,
          imageUrl: payload.data.image_url || "",
        });

        const savedUser = await newUser.save();
        console.log("New user created:", savedUser);

        // Update Clerk user metadata with new G_ID
        try {
          const clerk = await clerkClient();
          await clerk.users.updateUserMetadata(payload.data.id, {
            publicMetadata: {
              gId: gId,
            },
          });
          console.log(
            `New G_ID ${gId} stored in Clerk session for user ${payload.data.id}`
          );
        } catch (clerkError) {
          console.error("Error updating Clerk metadata:", clerkError);
        }
      }
    } catch (error) {
      console.error("Error handling user creation:", error);
    }
  }

  if (eventType === "user.updated") {
    try {
      await User.findOneAndUpdate(
        { externalUserId: payload.data.id },
        {
          imageUrl: payload.data.image_url,
        }
      );
    } catch (error) {
      console.error("Error updating user:", error);
    }
  }

  if (eventType === "user.deleted") {
    try {
      await User.findOneAndDelete({
        externalUserId: payload.data.id,
      });
    } catch (error) {
      console.error("Error deleting user:", error);
    }
  }

  // Organization event handlers
  if (eventType === "organization.created") {
    try {
      const orgGId = generateOrgGId();

      const session = await mongoose.startSession();
      let savedOrg;

      try {
        session.startTransaction();

        // Create organization in transaction
        const organization = new Organization({
          g_id: orgGId,
          externalOrgId: payload.data.id,
          organizationName: payload.data.name,
          slug: payload.data.slug || "",
          websiteUrl: payload.data.website_url || "",
          mission: payload.data.mission || "",
          onboardingCompleted: false,
        });
        savedOrg = await organization.save({ session });

        // Create OrgCredit with default values (e.g., 1000 credits, can be adjusted)
        const orgCredit = new OrgCredit({
          org_id: orgGId,
          credit_left: 1000,
          Last_update: new Date(),
          Org_limit_daily: 500,
          Org_limit_monthly: 10000,
        });
        await orgCredit.save({ session });

        // Log the initial credit allocation
        const transactionLog = new Transactionlog({
          org_id: orgGId,
          transaction_id: `INIT_${Date.now()}`,
          transaction_type: "credit",
          amount: 1000,
          timestamp: new Date(),
          action_taken: "Initial credit allocation",
          action_taken_at: new Date(),
          reason: "Organization created",
        });
        await transactionLog.save({ session });

        await session.commitTransaction();
      } catch (err) {
        await session.abortTransaction();
        console.error(
          "Error in org creation/credit/transactionlog transaction:",
          err
        );
        throw err;
      } finally {
        session.endSession();
      }
      console.log("Organization saved:", savedOrg);
      try {
        const clerk = await clerkClient();
        await clerk.organizations.updateOrganizationMetadata(payload.data.id, {
          publicMetadata: {
            gId: orgGId,
            onboardingCompleted: false,
          },
        });
        console.log(
          `Organization G_ID ${orgGId} and onboarding status stored in Clerk metadata for org ${payload.data.id}`
        );
      } catch (clerkError) {
        console.error(
          "Error updating Clerk organization metadata:",
          clerkError
        );
      }
    } catch (error) {
      console.error("Error creating organization:", error);
    }
  }

  if (eventType === "organization.updated") {
    try {
      // Find organization by Clerk organization ID and update
      const updateData: any = {};

      if (payload.data.name) {
        updateData.organizationName = payload.data.name;
      }
      if (payload.data.slug) {
        updateData.slug = payload.data.slug;
      }
      if (payload.data.website_url) {
        updateData.websiteUrl = payload.data.website_url;
      }
      if (payload.data.image_url) {
        updateData.imageUrl = payload.data.image_url;
      }

      const updatedOrg = await Organization.findOneAndUpdate(
        { externalOrgId: payload.data.id }, // Use Clerk organization ID for reliable identification
        updateData,
        { new: true }
      );

      console.log("Organization updated:", updatedOrg);
    } catch (error) {
      console.error("Error updating organization:", error);
    }
  }

  if (eventType === "organization.deleted") {
    try {
      const deletedOrg = await Organization.findOneAndDelete({
        externalOrgId: payload.data.id, // Use Clerk organization ID for reliable identification
      });

      console.log("Organization deleted:", deletedOrg);
    } catch (error) {
      console.error("Error deleting organization:", error);
    }
  }

  // Organization membership event handlers
  if (eventType === "organizationMembership.created") {
    try {
      console.log("User added to organization:", payload.data);

      // Get the organization gId directly from Clerk's metadata (preferred method)
      const organizationGId = payload.data.organization.public_metadata?.gId;

      if (!organizationGId) {
        console.error(
          "Organization gId not found in public_metadata, falling back to database lookup"
        );

        // Fallback: Get the organization from our database
        const organization = await Organization.findOne({
          externalOrgId: payload.data.organization.id,
        });

        if (!organization) {
          console.error(
            "Organization not found for ID:",
            payload.data.organization.id
          );
          return new Response("Organization not found", { status: 400 });
        }

        // Update the user with the organization's g_id from database
        const updatedUser = await User.findOneAndUpdate(
          { externalUserId: payload.data.public_user_data.user_id },
          { organizationGId: organization.g_id },
          { new: true }
        );

        if (!updatedUser) {
          console.error(
            "User not found for ID:",
            payload.data.public_user_data.user_id
          );
          // Log all users to help debug
          const allUsers = await User.find(
            {},
            { externalUserId: 1, email: 1, gId: 1 }
          );
          console.log("All users in database:", allUsers);
          return new Response("User not found", { status: 400 });
        }

        console.log(
          `User ${updatedUser.email} added to organization ${organization.organizationName}`
        );
        console.log("Updated user:", updatedUser);

        // Update user's Clerk metadata to include the organizationGId
        try {
          const clerk = await clerkClient();
          await clerk.users.updateUserMetadata(
            payload.data.public_user_data.user_id,
            {
              publicMetadata: {
                gId: updatedUser.gId,
                organizationGId: organization.g_id,
              },
            }
          );
          console.log(
            `Updated user's Clerk metadata with organizationGId: ${organization.g_id}`
          );
        } catch (clerkError) {
          console.error("Error updating user's Clerk metadata:", clerkError);
        }
      } else {
        // Primary method: Use gId directly from Clerk metadata
        const updatedUser = await User.findOneAndUpdate(
          { externalUserId: payload.data.public_user_data.user_id },
          { organizationGId: organizationGId },
          { new: true }
        );

        if (!updatedUser) {
          console.error(
            "User not found for ID:",
            payload.data.public_user_data.user_id
          );
          // Log all users to help debug
          const allUsers = await User.find(
            {},
            { externalUserId: 1, email: 1, gId: 1 }
          );
          console.log("All users in database:", allUsers);
          return new Response("User not found", { status: 400 });
        }

        console.log(
          `User ${updatedUser.email} added to organization ${payload.data.organization.name}`
        );
        console.log("Updated user with organizationGId:", organizationGId);

        // Update user's Clerk metadata to include the organizationGId
        try {
          const clerk = await clerkClient();
          await clerk.users.updateUserMetadata(
            payload.data.public_user_data.user_id,
            {
              publicMetadata: {
                gId: updatedUser.gId,
                organizationGId: organizationGId,
              },
            }
          );
          console.log(
            `Updated user's Clerk metadata with organizationGId: ${organizationGId}`
          );
        } catch (clerkError) {
          console.error("Error updating user's Clerk metadata:", clerkError);
        }
      }
    } catch (error) {
      console.error("Error handling organization membership creation:", error);
    }
  }

  if (eventType === "organizationMembership.updated") {
    try {
      console.log("Organization membership updated:", payload.data);

      // Get the organization gId from Clerk's metadata
      const organizationGId = payload.data.organization.public_metadata?.gId;

      if (organizationGId) {
        // Update the user's organization mapping (in case it changed)
        const updatedUser = await User.findOneAndUpdate(
          { externalUserId: payload.data.public_user_data.user_id },
          { organizationGId: organizationGId },
          { new: true }
        );

        if (updatedUser) {
          console.log(
            `User ${updatedUser.email} membership updated in organization ${payload.data.organization.name}`
          );
          console.log("New role:", payload.data.role);
        } else {
          console.error(
            "User not found for ID:",
            payload.data.public_user_data.user_id
          );
        }
      }
    } catch (error) {
      console.error("Error handling organization membership update:", error);
    }
  }

  if (eventType === "organizationMembership.deleted") {
    try {
      console.log("User removed from organization:", payload.data);

      // Remove the organization g_id from the user
      const updatedUser = await User.findOneAndUpdate(
        { externalUserId: payload.data.public_user_data.user_id },
        { organizationGId: null },
        { new: true }
      );

      if (!updatedUser) {
        console.error(
          "User not found for ID:",
          payload.data.public_user_data.user_id
        );
        // Log all users to help debug
        const allUsers = await User.find(
          {},
          { externalUserId: 1, email: 1, gId: 1 }
        );
        console.log("All users in database:", allUsers);
        return new Response("User not found", { status: 400 });
      }

      console.log(
        `User ${updatedUser.email} removed from organization ${payload.data.organization.name}`
      );
      console.log("Updated user:", updatedUser);

      // Update user's Clerk metadata to remove the organizationGId
      try {
        const clerk = await clerkClient();
        await clerk.users.updateUserMetadata(
          payload.data.public_user_data.user_id,
          {
            publicMetadata: {
              gId: updatedUser.gId,
              organizationGId: null,
            },
          }
        );
        console.log(`Removed organizationGId from user's Clerk metadata`);
      } catch (clerkError) {
        console.error("Error updating user's Clerk metadata:", clerkError);
      }
    } catch (error) {
      console.error("Error handling organization membership deletion:", error);
    }
  }

  return new Response("", { status: 200 });
}
