import { NextRequest, NextResponse } from 'next/server';
import { dbConnect_discord } from '@/app/database/connections';
import { RulesDiscord, IRulesData } from '@/app/database/models/RulesDiscord';

export async function POST(request: NextRequest) {
  try {

    const body = await request.json();
    const {
      customConfidence,
      moderationEnabled,
      autoDeleteEnabled,
      selectedModerationParams,
      serverid
    } = body;

    // Validate required fields
    if (!serverid) {
      return NextResponse.json(
        { error: 'Server ID is required' },
        { status: 400 }
      );
    }

    // Convert selectedModerationParams array to rules_data object
    const rules_data: IRulesData = {
      safe_content: selectedModerationParams.includes('safe_content'),
      threat_or_violence: selectedModerationParams.includes('threat_or_violence'),
      hate_speech: selectedModerationParams.includes('hate_speech'),
      explicit_sexual_content: selectedModerationParams.includes('explicit_sexual_content'),
      harassment_or_bullying: selectedModerationParams.includes('harassment_or_bullying'),
      self_harm_content: selectedModerationParams.includes('self_harm_content'),
      spam_or_scam_content: selectedModerationParams.includes('spam_or_scam_content')
    };

    // Check if a rule already exists for this server
    const existingRule = await RulesDiscord.findOne({ serverid });

    if (existingRule) {
      // Update existing rule
      existingRule.rules_data = rules_data;
      existingRule.custom_confidence = customConfidence;
      existingRule.moderation = moderationEnabled;
      existingRule.updated_at = new Date();

      await existingRule.save();

      return NextResponse.json({
        success: true,
        message: 'Moderation settings updated successfully',
        data: existingRule
      });
    } else {
      // Create new rule
      const newRule = new RulesDiscord({
        serverid,
        rules_data,
        status: true,
        create_by: 'admin',
        custom_confidence: customConfidence,
        moderation: moderationEnabled
      });

      await newRule.save();
      console.log('Moderation settings created successfully serverid', serverid);
      return NextResponse.json({
        success: true,
        message: 'Moderation settings created successfully',
        data: newRule
      });
    }
  } catch (error) {
    console.error('Error saving moderation settings:', error);
    return NextResponse.json(
      { error: 'Failed to save moderation settings' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {

    const { searchParams } = new URL(request.url);
    const serverid = searchParams.get('serverid');

    if (!serverid) {
      return NextResponse.json(
        { error: 'Server ID is required' },
        { status: 400 }
      );
    }

    const rule = await RulesDiscord.findOne({ serverid });

    if (!rule) {
      return NextResponse.json(
        { error: 'No moderation settings found for this server' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: rule
    });
  } catch (error) {
    console.error('Error fetching moderation settings:', error);
    return NextResponse.json(
      { error: 'Failed to fetch moderation settings' },
      { status: 500 }
    );
  }
} 