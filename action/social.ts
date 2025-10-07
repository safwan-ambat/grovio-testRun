"use server";

import { auth } from "@clerk/nextjs/server";
import Social from "@/app/database/models/Social";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import crypto from "crypto";

export async function handleSocialAction(
  server_id: string,
  platform: string,
  serverName: string,
  isReconnection: boolean = false
) {
  try {
    await dbConnect();
    const { userId, orgId } = await auth();
    console.log(`User ID: ${userId}, Org ID: ${orgId}`);

    if (!orgId) {
      throw new Error("Organization not authenticated");
    }

    // Get the organization's g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      throw new Error("Organization not found");
    }

    const organizationGId = organization.g_id;
    console.log(`Organization G_ID: ${organizationGId}`);

    if (!platform || typeof platform !== "string") {
      throw new Error("Invalid platform selection");
    }

    let uuid;
    const social = await Social.findOne({ orgId: organizationGId });

    // Idempotency guard: if the same platform/server is already present, do not add again
    if (social) {
      const normalizedPlatform = platform.toLowerCase();
      const existingIndex = social.social_id.findIndex(
        (connection: any) =>
          connection.platform?.toLowerCase() === normalizedPlatform &&
          String(connection.server_id) === String(server_id)
      );

      if (existingIndex !== -1) {
        const existing = social.social_id[existingIndex];
        if (existing.active === true) {
          console.log(
            `🔁 ${platform} server ${server_id} already connected — skipping duplicate save`
          );
          return {
            success: true,
            message: `Platform ${platform} already connected to server ${server_id}.`,
            alreadyConnected: true,
          };
        }

        // Reactivate existing inactive record instead of creating a new one
        await Social.findOneAndUpdate(
          {
            orgId: organizationGId,
            "social_id.server_id": server_id,
            "social_id.platform": platform,
          },
          {
            $set: {
              "social_id.$.active": true,
              "social_id.$.server_name": serverName,
            },
          },
          { new: true }
        );

        console.log(
          `✅ Reactivated existing ${platform} record for server ${server_id} instead of creating duplicate`
        );
        return {
          success: true,
          message: `Platform ${platform} reactivated for server ${server_id}.`,
          reconnected: true,
        };
      }
    }

    // Handle Discord reconnection - update existing disconnected record
    if (platform.toLowerCase() === "discord" && isReconnection && social) {
      console.log(
        "🔄 Handling Discord reconnection - looking for existing disconnected record"
      );

      // Find existing Discord record that's inactive
      const existingDiscordIndex = social.social_id.findIndex(
        (connection: any) =>
          connection.platform?.toLowerCase() === "discord" &&
          connection.active === false
      );

      if (existingDiscordIndex !== -1) {
        console.log(
          `✅ Found existing disconnected Discord record at index ${existingDiscordIndex}`
        );
        console.log(
          `Updating server_id from ${social.social_id[existingDiscordIndex].server_id} to ${server_id}`
        );

        // Update existing record
        await Social.findOneAndUpdate(
          {
            orgId: organizationGId,
            "social_id.platform": "discord",
            "social_id.active": false,
          },
          {
            $set: {
              "social_id.$.server_id": server_id,
              "social_id.$.server_name": serverName,
              "social_id.$.active": true,
            },
          },
          { new: true }
        );

        console.log(
          `✅ Discord reconnection successful - updated existing record`
        );
        return {
          success: true,
          message: `Discord reconnected successfully to server ${server_id}`,
          reconnected: true,
        };
      } else {
        console.log(
          "⚠️ No existing disconnected Discord record found, creating new one"
        );
      }
    }

    if (platform.toLowerCase() === "discord") {
      // Find the highest D### in social_id array for Discord
      let nextNumber = 1;
      if (social && Array.isArray(social.social_id)) {
        const discordIds = social.social_id
          .filter(
            (obj: { platform_id: string; server_id: string }) =>
              obj.platform_id && /^D\d{3}$/.test(obj.platform_id)
          )
          .map((obj: { platform_id: string; server_id: string }) =>
            parseInt(obj.platform_id.slice(1), 10)
          );
        if (discordIds.length > 0) {
          nextNumber = Math.max(...discordIds) + 1;
        }
      }
      uuid = `D${String(nextNumber).padStart(3, "0")}`;
    } else {
      // fallback to random UUID for other platforms
      uuid = crypto.randomUUID();
    }

    if (!social) {
      await Social.create({
        orgId: organizationGId,
        social_id: [
          {
            platform_id: uuid,
            server_id: server_id,
            server_name: serverName,
            platform: platform,
            active: true,
          },
        ],
      });
      console.log(
        `Created new social record for organization ${organizationGId}`
      );
    } else {
      console.log(
        `Social record found for organization ${organizationGId}:`,
        social
      );
      console.log(
        `Adding social_id for organization ${organizationGId} with platform_id: ${uuid}, server_id: ${server_id}.`
      );
      social.social_id.push({
        platform_id: uuid,
        server_id: server_id,
        server_name: serverName,
        platform: platform,
        active: true,
      });
      await social.save();
    }

    console.log(
      `Organization ${organizationGId} selected platform: ${platform} with platform_id: ${uuid} and server_id: ${server_id}`
    );

    return {
      success: true,
      message: `Platform ${platform} added successfully with server_id ${server_id}.`,
    };
  } catch (error) {
    console.error("Error handling social action:", error);
    throw error;
  }
}
