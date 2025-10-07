import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Social from "@/app/database/models/Social";
import Organization from "@/app/database/models/Organization";
import dbConnect from "@/app/database";
import axios from "axios";
import getDiscordAuthUrl from "@/lib/discordAuth";
import { TwitterAuthDataService } from "@/lib/services/TwitterAuthDataService";

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json(
        { error: "User not authenticated" },
        { status: 401 }
      );
    }

    await dbConnect();

    const body = await request.json();
    const { platformId, serverId, action, removeBot } = body;

    const isDiscord = String(platformId || "").toLowerCase() === "discord";
    const isDiscordConnect = isDiscord && action === "connect";

    // For Discord connect, allow missing serverId and redirect to OAuth for a new connection
    if (!platformId || !action || (!serverId && !isDiscordConnect)) {
      return NextResponse.json(
        { error: "Missing required fields: platformId, serverId, action" },
        { status: 400 }
      );
    }

    if (action !== "connect" && action !== "disconnect") {
      return NextResponse.json(
        { error: "Invalid action. Must be 'connect' or 'disconnect'" },
        { status: 400 }
      );
    }

    // Get the organization's g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    const organizationGId = organization.g_id;

    // Find the social record
    const social = await Social.findOne({ orgId: organizationGId });

    // If this is a Discord connect and there is no socials record yet, start a fresh OAuth connect
    if (!social && isDiscordConnect) {
      const stateObject = {
        source: "settings",
        action: "connect",
        platformId: platformId,
        timestamp: Date.now(),
      };

      const authUrl = getDiscordAuthUrl(JSON.stringify(stateObject));
      if (authUrl) {
        return NextResponse.json({
          success: true,
          action: "redirect_to_oauth",
          message: "Redirecting to Discord OAuth for new connection",
          authUrl: authUrl,
          platformId,
        });
      } else {
        return NextResponse.json(
          { error: "Discord integration is not properly configured" },
          { status: 500 }
        );
      }
    }

    if (!social) {
      return NextResponse.json(
        { error: "No social connections found for this organization" },
        { status: 404 }
      );
    }

    // Find the specific platform connection by server_id
    const connectionIndex = social.social_id.findIndex(
      (connection: any) => connection.server_id === serverId
    );

    if (connectionIndex === -1) {
      // If Discord connect is requested but no matching connection exists yet, redirect to OAuth for a new connection
      if (isDiscordConnect) {
        const stateObject = {
          source: "settings",
          action: "connect",
          platformId: platformId,
          timestamp: Date.now(),
        };

        const authUrl = getDiscordAuthUrl(JSON.stringify(stateObject));
        if (authUrl) {
          return NextResponse.json({
            success: true,
            action: "redirect_to_oauth",
            message: "Redirecting to Discord OAuth for new connection",
            authUrl: authUrl,
            platformId,
          });
        } else {
          return NextResponse.json(
            { error: "Discord integration is not properly configured" },
            { status: 500 }
          );
        }
      }

      return NextResponse.json(
        { error: "Platform connection not found" },
        { status: 404 }
      );
    }

    console.log(
      `Found connection at index ${connectionIndex}:`,
      social.social_id[connectionIndex]
    );

    // Update the active status
    const newActiveStatus = action === "connect";

    console.log(
      `Updating active from ${social.social_id[connectionIndex].active} to ${newActiveStatus}`
    );

    // If it's Discord and action is "connect" with a known serverId, redirect to OAuth for reconnection
    if (isDiscord && action === "connect" && serverId) {
      console.log(
        "\n🔄 Discord RECONNECTION - Redirecting to Discord OAuth..."
      );

      // Create state object for settings reconnection
      const stateObject = {
        source: "settings",
        action: "reconnect",
        platformId: platformId,
        serverId: serverId,
        timestamp: Date.now(),
      };

      console.log(
        "[Settings Reconnect] Sending state to Discord:",
        stateObject
      );

      const authUrl = getDiscordAuthUrl(JSON.stringify(stateObject));
      if (authUrl) {
        return NextResponse.json({
          success: true,
          action: "redirect_to_oauth",
          message: "Redirecting to Discord OAuth for reconnection",
          authUrl: authUrl,
          platformId,
          serverId,
        });
      } else {
        return NextResponse.json(
          { error: "Discord integration is not properly configured" },
          { status: 500 }
        );
      }
    }

    // Use Mongoose method to properly update nested array
    await Social.findOneAndUpdate(
      {
        orgId: organizationGId,
        "social_id.server_id": serverId,
      },
      {
        $set: { "social_id.$.active": newActiveStatus },
      },
      { new: true }
    );

    console.log(`Database updated successfully for server ${serverId}`);

    // If it's Discord, handle special Discord operations (excluding connect which was handled above)
    if (platformId.toLowerCase() === "discord") {
      try {
        // For disconnect, fetch bot info and optionally remove bot
        await logDiscordBotInfo(serverId, action);

        if (action === "disconnect" && removeBot === true) {
          console.log(
            "\n🚨 removeBot=true - Attempting to remove bot from Discord server..."
          );
          const botRemoved = await removeBotFromServer(serverId);

          if (botRemoved) {
            console.log("✅ Bot successfully removed from Discord server");
          } else {
            console.log("❌ Failed to remove bot from Discord server");
          }
        } else if (action === "disconnect") {
          console.log(
            `ℹ️ removeBot parameter: ${removeBot} (not removing bot from server)`
          );
        }
      } catch (error) {
        console.error("Error handling Discord operations:", error);
        // Don't fail the main operation if bot operations fail
      }
    }

    // If it's Telegram, handle bot removal
    if (platformId.toLowerCase() === "telegram") {
      try {
        await logTelegramBotInfo(serverId, action);

        // If disconnecting and removeBot is true, remove bot from chat
        if (action === "disconnect" && removeBot === true) {
          console.log(
            "\n📱 removeBot=true - Attempting to remove bot from Telegram chat..."
          );
          const botRemoved = await removeTelegramBotFromChat(serverId);

          if (botRemoved) {
            console.log("✅ Bot successfully removed from Telegram chat");
          } else {
            console.log("❌ Failed to remove bot from Telegram chat");
          }
        } else if (action === "disconnect") {
          console.log(
            `ℹ️ removeBot parameter: ${removeBot} (not removing bot from chat)`
          );
        }
      } catch (error) {
        console.error("Error handling Telegram bot operations:", error);
        // Don't fail the main operation if bot operations fail
      }
    }

    if (platformId.toLowerCase() === "twitter") {
      const username = social.social_id[connectionIndex].server_name;
      const server_id = social.social_id[connectionIndex].server_id;

      if (action === "disconnect") {
        // First disconnect from bot service
        await disconnectTwitter(username, server_id);

        // Then remove Twitter auth data from database
        try {
          const removed = await TwitterAuthDataService.removeTwitterAuthData(
            userId,
            orgId,
            server_id
          );
          console.log(
            `Twitter auth data removal ${
              removed ? "successful" : "failed"
            } for user ${username}`
          );
        } catch (error) {
          console.error("Error removing Twitter auth data:", error);
          // Don't fail the main operation if auth data removal fails
        }
      } else {
        // For connect action
        await connectTwitter(username);
      }
    }

    console.log(
      `Platform ${platformId} (server: ${serverId}) ${action}ed successfully for org: ${organizationGId}`
    );

    return NextResponse.json({
      success: true,
      message: `Platform ${action}ed successfully`,
      platformId,
      serverId,
      active: newActiveStatus,
      botRemoved:
        action === "disconnect" && removeBot === true ? "attempted" : false,
    });
  } catch (error) {
    console.error("Error toggling platform:", error);
    return NextResponse.json(
      {
        error: "An error occurred while updating platform status",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

async function connectTwitter(username: string) {
  console.log(
    "connectTwitter--------------------------------------------------------",
    username
  );

  try {
    // Re-enable scheduler by adding user via Grovio API
    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_TWITTER_BOT_URL}/users`,
      {
        username: username,
        tweet_refresh_rate_in_minutes: 60,
        user_data_refresh_rate_in_minutes: 10080,
      },
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data.success) {
      console.log(`✅ Twitter scheduler enabled for user ${username}`);
      console.log(`📊 Scheduler disabled: ${response.data.scheduler_disabled}`);
      return true;
    } else {
      console.log(
        `❌ Failed to enable scheduler for Twitter user ${username}:`,
        response.data.message || response.data
      );
      return false;
    }
  } catch (error: any) {
    console.error(
      `❌ Error enabling scheduler for Twitter user ${username}:`,
      error.response?.data || error.message
    );
    return false;
  }
}

async function disconnectTwitter(username: string, author_id: string) {
  console.log(
    "disconnectTwitter--------------------------------------------------------",
    `username: ${username}, author_id: ${author_id}`
  );

  try {
    // Disable scheduler using author_id directly - using deployed API
    const response = await axios.post(
      `${process.env.NEXT_PUBLIC_TWITTER_BOT_URL}/users/${author_id}/disable-scheduler`,
      {},
      {
        headers: {
          "Content-Type": "application/json",
        },
      }
    );

    if (response.data.success) {
      console.log(
        `✅ Twitter scheduler disabled for user ${username} (author_id: ${author_id})`
      );
      console.log(`📊 Scheduler disabled: ${response.data.scheduler_disabled}`);
      return true;
    } else {
      console.log(
        `❌ Failed to disable scheduler for Twitter user ${username}:`,
        response.data.message || response.data
      );
      return false;
    }
  } catch (error: any) {
    console.error(
      `❌ Error disabling scheduler for Twitter user ${username}:`,
      error.response?.data || error.message
    );
    return false;
  }
}

// Helper function to fetch and log Discord bot information
async function logDiscordBotInfo(serverId: string, action: string) {
  const botToken = process.env.NEXT_PUBLIC_DISCORD_TOKEN;

  if (!botToken) {
    console.log("Discord bot token not found - skipping bot info logging");
    return;
  }

  try {
    console.log(`\n=== Discord Bot Info (${action.toUpperCase()}) ===`);

    // Get bot's own user information
    const botUserResponse = await axios.get(
      "https://discord.com/api/v10/users/@me",
      {
        headers: {
          Authorization: `Bot ${botToken}`,
        },
      }
    );

    const botUser = botUserResponse.data;
    console.log(`🤖 Bot User ID: ${botUser.id}`);
    console.log(
      `🤖 Bot Username: ${botUser.username}#${botUser.discriminator}`
    );
    console.log(`🤖 Bot Global Name: ${botUser.global_name || "Not set"}`);
    console.log(
      `🤖 Bot Avatar: ${
        botUser.avatar
          ? `https://cdn.discordapp.com/avatars/${botUser.id}/${botUser.avatar}.png`
          : "No avatar"
      }`
    );

    // Get guild information
    const guildResponse = await axios.get(
      `https://discord.com/api/v10/guilds/${serverId}`,
      {
        headers: {
          Authorization: `Bot ${botToken}`,
        },
      }
    );

    const guild = guildResponse.data;
    console.log(`🏰 Guild Name: ${guild.name}`);
    console.log(`🏰 Guild ID: ${guild.id}`);
    console.log(`🏰 Guild Owner ID: ${guild.owner_id}`);
    console.log(
      `🏰 Member Count: ${guild.approximate_member_count || "Unknown"}`
    );

    // Get bot's member information in the guild
    const botMemberResponse = await axios.get(
      `https://discord.com/api/v10/guilds/${serverId}/members/${botUser.id}`,
      {
        headers: {
          Authorization: `Bot ${botToken}`,
        },
      }
    );

    const botMember = botMemberResponse.data;
    console.log(`👤 Bot Nickname: ${botMember.nick || "No nickname"}`);
    console.log(
      `👤 Bot Roles: [${botMember.roles.length} roles] ${botMember.roles.join(
        ", "
      )}`
    );
    console.log(`👤 Bot Joined At: ${botMember.joined_at}`);

    console.log(`=== End Discord Bot Info ===\n`);
  } catch (error: any) {
    console.error("Discord API Error:", error.response?.data || error.message);
    console.log(
      "Available bot info logging failed - continuing with main operation"
    );
  }
}

// Helper function to remove bot from Discord server with retry logic
async function removeBotFromServer(serverId: string, maxRetries: number = 3) {
  const botToken = process.env.NEXT_PUBLIC_DISCORD_TOKEN;

  console.log(`🔍 Bot token exists: ${botToken ? "YES" : "NO"}`);
  console.log(`🔍 Bot token length: ${botToken ? botToken.length : 0}`);
  console.log(`🔍 Server ID to remove from: ${serverId}`);

  if (!botToken) {
    console.log(
      "❌ Discord bot token not found - cannot remove bot from server"
    );
    return false;
  }

  try {
    // First, let's check if bot can access its own guilds
    console.log("🔍 Checking bot's current guilds...");
    const guildsResponse = await axios.get(
      "https://discord.com/api/v10/users/@me/guilds",
      {
        headers: {
          Authorization: `Bot ${botToken}`,
        },
      }
    );

    const guilds = guildsResponse.data;
    console.log(`🔍 Bot is in ${guilds.length} guilds total`);

    const targetGuild = guilds.find((guild: any) => guild.id === serverId);
    if (targetGuild) {
      console.log(
        `✅ Found target guild: ${targetGuild.name} (${targetGuild.id})`
      );
    } else {
      console.log(`❌ Bot is NOT in server ${serverId}`);
      console.log(
        `🔍 Bot's current guilds:`,
        guilds.map((g: any) => `${g.name} (${g.id})`)
      );
      return false;
    }

    // Attempt to remove bot with retry logic for rate limits
    return await attemptBotRemovalWithRetry(serverId, botToken, maxRetries);
  } catch (error: any) {
    console.error(
      "❌ Error in initial bot removal setup:",
      error.response?.data || error.message
    );
    return false;
  }
}

// Helper function to attempt bot removal with retry logic
async function attemptBotRemovalWithRetry(
  serverId: string,
  botToken: string,
  maxRetries: number = 3
): Promise<boolean> {
  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      console.log(
        `🤖 Attempting to remove bot from server: ${serverId} (Attempt ${attempt}/${maxRetries})`
      );

      // Make bot leave the guild
      const response = await axios.delete(
        `https://discord.com/api/v10/users/@me/guilds/${serverId}`,
        {
          headers: {
            Authorization: `Bot ${botToken}`,
          },
        }
      );

      if (response.status === 204) {
        console.log(`✅ Bot successfully removed from server: ${serverId}`);
        return true;
      } else {
        console.log(
          `❌ Unexpected response when removing bot: ${response.status}`
        );
        return false;
      }
    } catch (error: any) {
      const errorData = error.response?.data;

      if (errorData?.message === "You are being rate limited.") {
        const retryAfter = errorData.retry_after || 1; // Default to 1 second if not provided
        console.log(
          `⏳ Rate limited. Retry after ${retryAfter} seconds (Attempt ${attempt}/${maxRetries})`
        );

        if (attempt < maxRetries) {
          console.log(`⏱️ Waiting ${retryAfter * 1000}ms before retry...`);
          await new Promise((resolve) =>
            setTimeout(resolve, retryAfter * 1000)
          );
          continue; // Try again
        } else {
          console.log(`❌ Rate limit exceeded max retries (${maxRetries})`);
          return false;
        }
      } else {
        // Handle other errors
        console.error(
          "❌ Error removing bot from server:",
          errorData || error.message
        );

        if (error.response?.status === 404) {
          console.log("❌ Bot was not in the server or server doesn't exist");
        } else if (error.response?.status === 403) {
          console.log(
            "❌ Bot doesn't have permission to leave or is the owner"
          );
        } else if (error.response?.status === 401) {
          console.log("❌ Bot token is invalid or expired");
        }

        return false; // Don't retry for non-rate-limit errors
      }
    }
  }

  console.log(`❌ Failed to remove bot after ${maxRetries} attempts`);
  return false;
}

// Helper function to fetch and log Telegram bot information
async function logTelegramBotInfo(chatId: string, action: string) {
  const botToken = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;

  if (!botToken) {
    console.log("Telegram bot token not found - skipping bot info logging");
    return;
  }

  try {
    console.log(`\n=== Telegram Bot Info (${action.toUpperCase()}) ===`);

    // Get bot's own information
    const botInfoResponse = await axios.get(
      `https://api.telegram.org/bot${botToken}/getMe`
    );

    if (!botInfoResponse.data.ok) {
      console.error("Failed to get Telegram bot info:", botInfoResponse.data);
      return;
    }

    const botInfo = botInfoResponse.data.result;
    console.log(`🤖 Bot ID: ${botInfo.id}`);
    console.log(`🤖 Bot Username: @${botInfo.username}`);
    console.log(`🤖 Bot First Name: ${botInfo.first_name}`);
    console.log(`🤖 Bot Can Join Groups: ${botInfo.can_join_groups}`);
    console.log(
      `🤖 Bot Can Read All Group Messages: ${botInfo.can_read_all_group_messages}`
    );
    console.log(
      `🤖 Bot Supports Inline Queries: ${botInfo.supports_inline_queries}`
    );

    // Get chat information
    const chatInfoResponse = await axios.get(
      `https://api.telegram.org/bot${botToken}/getChat?chat_id=${chatId}`
    );

    if (chatInfoResponse.data.ok) {
      const chatInfo = chatInfoResponse.data.result;
      console.log(`💬 Chat ID: ${chatInfo.id}`);
      console.log(`💬 Chat Type: ${chatInfo.type}`);
      console.log(`💬 Chat Title: ${chatInfo.title || "N/A"}`);
      console.log(
        `💬 Chat Username: ${
          chatInfo.username ? `@${chatInfo.username}` : "N/A"
        }`
      );

      if (chatInfo.member_count) {
        console.log(`💬 Member Count: ${chatInfo.member_count}`);
      }

      if (chatInfo.description) {
        console.log(`💬 Chat Description: ${chatInfo.description}`);
      }
    } else {
      console.log(
        `❌ Failed to get chat info: ${chatInfoResponse.data.description}`
      );
    }

    // Get bot's status in the chat
    try {
      const botMemberResponse = await axios.get(
        `https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${chatId}&user_id=${botInfo.id}`
      );

      if (botMemberResponse.data.ok) {
        const botMember = botMemberResponse.data.result;
        console.log(`👤 Bot Status in Chat: ${botMember.status}`);

        if (botMember.can_be_edited !== undefined) {
          console.log(`👤 Bot Can Be Edited: ${botMember.can_be_edited}`);
        }

        if (botMember.can_manage_chat !== undefined) {
          console.log(`👤 Bot Can Manage Chat: ${botMember.can_manage_chat}`);
        }

        if (botMember.can_delete_messages !== undefined) {
          console.log(
            `👤 Bot Can Delete Messages: ${botMember.can_delete_messages}`
          );
        }

        if (botMember.can_manage_video_chats !== undefined) {
          console.log(
            `👤 Bot Can Manage Video Chats: ${botMember.can_manage_video_chats}`
          );
        }

        if (botMember.can_restrict_members !== undefined) {
          console.log(
            `👤 Bot Can Restrict Members: ${botMember.can_restrict_members}`
          );
        }

        if (botMember.can_promote_members !== undefined) {
          console.log(
            `👤 Bot Can Promote Members: ${botMember.can_promote_members}`
          );
        }
      }
    } catch (memberError: any) {
      console.log(
        `⚠️ Could not get bot member info: ${
          memberError.response?.data?.description || memberError.message
        }`
      );
    }

    console.log(`=== End Telegram Bot Info ===\n`);
  } catch (error: any) {
    console.error("Telegram API Error:", error.response?.data || error.message);
    console.log(
      "Telegram bot info logging failed - continuing with main operation"
    );
  }
}

// Helper function to remove bot from Telegram chat
async function removeTelegramBotFromChat(chatId: string) {
  const botToken = process.env.NEXT_PUBLIC_TELEGRAM_BOT_TOKEN;

  console.log(`🔍 Telegram bot token exists: ${botToken ? "YES" : "NO"}`);
  console.log(`🔍 Chat ID to leave: ${chatId}`);

  if (!botToken) {
    console.log(
      "❌ Telegram bot token not found - cannot remove bot from chat"
    );
    return false;
  }

  try {
    console.log(`📱 Attempting to remove bot from Telegram chat: ${chatId}`);

    // Make bot leave the chat
    const response = await axios.post(
      `https://api.telegram.org/bot${botToken}/leaveChat`,
      {
        chat_id: chatId,
      }
    );

    if (response.data.ok) {
      console.log(`✅ Bot successfully left Telegram chat: ${chatId}`);
      return true;
    } else {
      console.log(`❌ Failed to leave chat: ${response.data.description}`);
      return false;
    }
  } catch (error: any) {
    console.error(
      "❌ Error removing bot from Telegram chat:",
      error.response?.data || error.message
    );

    const errorData = error.response?.data;
    if (errorData) {
      console.log(`❌ Telegram API Error: ${errorData.description}`);

      if (errorData.error_code === 400) {
        console.log(
          "❌ Bad request - chat ID might be invalid or bot is not in the chat"
        );
      } else if (errorData.error_code === 403) {
        console.log("❌ Bot doesn't have permission to leave or was kicked");
      } else if (errorData.error_code === 401) {
        console.log("❌ Bot token is invalid");
      }
    }

    return false;
  }
}

export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}
