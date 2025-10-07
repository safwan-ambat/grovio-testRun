import { NextRequest, NextResponse } from 'next/server';
import { auth } from "@clerk/nextjs/server";
import dbConnect from '@/app/database';
import ModerationRules, { ModerationRule } from '@/app/database/models/ModerationRules';
import DiscordServer from '@/app/database/models/DiscordServer';
import { validateAndGetGId } from "@/app/utils/organization";

// Default moderation rules aligned with frontend keys
const DEFAULT_RULES: ModerationRule[] = [
  {
    key: "threat_or_violence",
    description: "threats of violence, violent content, or incitement to violence",
    active: true
  },
  {
    key: "hate_speech",
    description: "hate speech based on race, religion, gender, sexuality, nationality, or other protected characteristics",
    active: true
  },
  {
    key: "sexual_content",
    description: "explicit sexual content, nudity, or sexually suggestive material — includes any sexual content involving minors (child sexual exploitation), which should be treated as high priority.",
    active: true
  },
  {
    key: "harassment_or_bullying",
    description: "harassment, bullying, personal attacks, or targeting individuals",
    active: false
  },
  {
    key: "self_harm",
    description: "content promoting, encouraging, or depicting self-harm, suicide, or dangerous activities; includes instructions for self-injury or encouraging others to harm themselves.",
    active: true
  },
  {
    key: "spam_or_scam_content",
    description: "spam, scam attempts, phishing, or repeated unwanted content",
    active: true
  },
  {
    key: "doxxing",
    description: "sharing personal information without consent or doxxing attempts like phone numbers, emails, addresses, etc.",
    active: true
  },
  {
    key: "misinformation",
    description: "spreading false information or misinformation like fake news, conspiracy theories, etc.",
    active: false
  },
  {
    key: "illegal_activities",
    description: "content facilitating, promoting, or providing instructions for illegal activities or criminal behavior promoting alcohol, drugs, weapons, or other illegal activities",
    active: false
  },
  {
    key: "graphic_content",
    description: "graphic depictions of violence, gore, or serious bodily harm",
    active: false
  },
  {
    key: "profanity_offensive_language",
    description: "profanity, slurs, or strongly offensive language not otherwise classified as hate speech like racist, homophobic, transphobic, etc.",
    active: false
  },
  {
    key: "political_content_and_conspiracies",
    description: "political content including partisan discussion, political persuasion, election-related claims, and policy debates, as well as political conspiracy theories and unverified or fringe claims about political actors/institutions; includes coordinated disinformation or calls to action tied to such conspiracies.",
    active: false
  }
];


export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const serverid = searchParams.get('serverid');
    const platform = searchParams.get('platform') as 'discord' | 'telegram';
    const externalOrgId = searchParams.get('organization_id') || orgId;
    
    if (!serverid || !platform) {
      return NextResponse.json(
        { error: 'Server ID and platform are required' },
        { status: 400 }
      );
    }

    // Validate and get gId
    const orgValidation = await validateAndGetGId(externalOrgId, "Moderation Rules GET API");
    if (!orgValidation.success) return orgValidation.response;

    const organization_id = orgValidation.gId;

    await dbConnect();

    // Look for document with this organization_id only
    let query: any = { org_id: organization_id };
    
    console.log('Querying with:', query);

    // Find existing moderation rules for this organization
    let moderationRules = await ModerationRules.findOne(query);

    if (!moderationRules) {
      // No rules exist for this organization
      console.log(`No moderation rules found for org ${organization_id}`);
      return NextResponse.json({
        success: true,
        data: null,
        message: "No rules set"
      });
    } else {
      // Document exists, check if platform section exists
      const platformIdField = platform === 'discord' ? 'server_id' : platform === 'telegram' ? 'chat_id' : 'account_id';
      
      if (!moderationRules[platform]) {
        // Platform section doesn't exist, return no rules
        console.log(`No ${platform} rules found for org ${organization_id}`);
        return NextResponse.json({
          success: true,
          data: null,
          message: "No rules set"
        });
      } else if (moderationRules[platform][platformIdField] !== serverid) {
        // Platform section exists but with different server_id, update it
        moderationRules[platform][platformIdField] = serverid;
        await moderationRules.save();
        console.log(`Updated ${platform} server_id in existing moderation rules for org ${organization_id}`);
      } else {
        console.log(`Found existing moderation rules for org ${organization_id}, platform ${platform}, server ${serverid}`);
      }
    }

    return NextResponse.json({
      success: true,
      data: moderationRules
    });

  } catch (error) {
    console.error('Error fetching moderation rules:', error);
    return NextResponse.json(
      { error: 'Failed to fetch moderation rules' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      serverid,
      platform,
      selectedRules,
      moderationEnabled,
      customConfidence,
      autoReplyEnabled
    } = body;
    const externalOrgId = body.organization_id || orgId;
    
    if (!serverid || !platform) {
      return NextResponse.json(
        { error: 'Server ID and platform are required' },
        { status: 400 }
      );
    }

    // Validate and get gId
    const orgValidation = await validateAndGetGId(externalOrgId, "Moderation Rules POST API");
    if (!orgValidation.success) return orgValidation.response;

    const organization_id = orgValidation.gId;

    await dbConnect();

    // Look for document with this organization_id only
    let query: any = { org_id: organization_id };

    console.log('Updating rules with query:', query);

    // Find existing moderation rules for this organization
    let moderationRules = await ModerationRules.findOne(query);

    if (!moderationRules) {
      // Create new document with default rules for all platforms
      const createPlatformData = (platformName: 'discord' | 'telegram', serverId?: string) => {
        const idField = platformName === 'discord' ? 'server_id' : 'chat_id';
        
        return {
          [idField]: serverId || '',
          rules: [...DEFAULT_RULES], // Create a copy of default rules
          moderation: false,
          auto_reply: false,
          custom_confidence: 75
        };
      };

      // Initialize supported platforms with default rules
      const newRulesData: any = {
        org_id: organization_id,
        discord: createPlatformData('discord', platform === 'discord' ? serverid : undefined),
        telegram: createPlatformData('telegram', platform === 'telegram' ? serverid : undefined)
      };

      // Set the current platform's server ID and settings
      if (platform === 'discord') {
        newRulesData.discord.server_id = serverid;
        newRulesData.discord.moderation = moderationEnabled || false;
        newRulesData.discord.auto_reply = autoReplyEnabled || false;
        newRulesData.discord.custom_confidence = customConfidence || 75;
      } else if (platform === 'telegram') {
        newRulesData.telegram.chat_id = serverid;
        newRulesData.telegram.moderation = moderationEnabled || false;
        newRulesData.telegram.auto_reply = autoReplyEnabled || false;
        newRulesData.telegram.custom_confidence = customConfidence || 75;
      }

      moderationRules = new ModerationRules(newRulesData);
      console.log(`Created new moderation rules document for org ${organization_id} with default rules for all platforms`);
    } else {
      // Document exists, ensure platform section exists
      const platformIdField = platform === 'discord' ? 'server_id' : 'chat_id';
      
      if (!moderationRules[platform]) {
        // Platform section doesn't exist, create it with default rules
        moderationRules[platform] = {
          [platformIdField]: serverid,
          rules: [...DEFAULT_RULES], // Create a copy of default rules
          moderation: moderationEnabled || false,
          auto_reply: autoReplyEnabled || false,
          custom_confidence: customConfidence || 75
        };
        console.log(`Added ${platform} section with default rules to existing moderation rules for org ${organization_id}`);
      } else {
        // Platform section exists, update server_id if different
        if (moderationRules[platform][platformIdField] !== serverid) {
          moderationRules[platform][platformIdField] = serverid;
        }
      }
    }

    // Update rules based on selected rules (optional)
    if (moderationRules[platform]) {
      // Ensure rules array exists
      if (!moderationRules[platform].rules || moderationRules[platform].rules.length === 0) {
        moderationRules[platform].rules = [...DEFAULT_RULES];
        console.log(`Initialized default rules for ${platform} platform`);
      }

      // Update rule activation based on selected rules if provided
      if (Array.isArray(selectedRules)) {
        const selectedSet = new Set<string>(selectedRules);
        moderationRules[platform].rules.forEach((rule: ModerationRule) => {
          rule.active = selectedSet.has(rule.key);
        });
      }
      
      // Update moderation settings if provided
      if (moderationEnabled !== undefined) {
        moderationRules[platform].moderation = moderationEnabled;
      }
      if (autoReplyEnabled !== undefined) {
        moderationRules[platform].auto_reply = autoReplyEnabled;
      }
      if (customConfidence !== undefined) {
        moderationRules[platform].custom_confidence = customConfidence;
      }
      
      console.log(`Updated rules for org ${organization_id}, platform ${platform}, server ${serverid}:`, selectedRules);
    }

    await moderationRules.save();

    // If it's Discord and auto_reply is being set, update the Discord servers collection
    if (platform === 'discord' && autoReplyEnabled !== undefined) {
      try {
        console.log(`Updating Discord server ${serverid} sendReplies to ${autoReplyEnabled}`);
        await DiscordServer.findOneAndUpdate(
          { id: serverid },
          { 
            $set: { 
              "switch.sendReplies": autoReplyEnabled 
            } 
          },
          { new: true }
        );
        console.log(`Successfully updated Discord server ${serverid} sendReplies setting`);
      } catch (error) {
        console.error(`Error updating Discord server ${serverid} sendReplies:`, error);
        // Don't fail the entire request if Discord server update fails
      }
    }

    return NextResponse.json({
      success: true,
      message: 'Moderation rules updated successfully',
      data: moderationRules
    });

  } catch (error) {
    console.error('Error updating moderation rules:', error);
    return NextResponse.json(
      { error: 'Failed to update moderation rules' },
      { status: 500 }
    );
  }
} 