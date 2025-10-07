import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";
import { validateAndGetGId } from "@/app/utils/organization";

// GET /api/memory/summary_logs - Fetch logs
export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId, sessionClaims } = await auth();
    if (!userId) {
      console.log("Brand Summary Log API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    // Validate and get gId
    const orgValidation = await validateAndGetGId(externalOrgId, "Brand Summary Log API");
    if (!orgValidation.success) return orgValidation.response;

    const organization_id = orgValidation.gId;

    const connection = dbConnect;
    const logsCollection = connection.collection("brand_summary_logs");

    // Fetch logs for this organization, sorted by timestamp descending
    const logs = await logsCollection
      .find({ organization_id })
      .sort({ timestamp: -1 })
      .limit(100) // Limit to last 100 entries
      .toArray();

    console.log("Brand Summary Log API - Fetched logs:", logs.length);

    return NextResponse.json({ 
      success: true, 
      data: logs 
    });
  } catch (error) {
    console.error("Brand Summary Log API - Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

// POST /api/brand-summary/log
export async function POST(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId, sessionClaims } = await auth();
    if (!userId) {
      console.log("Brand Summary Log API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    // Validate and get gId
    const orgValidation = await validateAndGetGId(externalOrgId, "Brand Summary Log API");
    if (!orgValidation.success) return orgValidation.response;

    const organization_id = orgValidation.gId;

    // Parse request body
    const body = await request.json();
    const { section, previous_value, new_value } = body;

    // Get email from request body or fallback to session claims
    const userEmail = body.user_email || sessionClaims?.email || "unknown";

    if (!["mission_statement", "vision_statement", "tone_and_voice", "avoid_phrases", "preferred_phrases", "formality_level", "emoji_usage", "website_url", "discord", "telegram", "x", "linkedin", "primary_keywords", "content_keywords", "avoid_keywords", "customer_profile_add", "customer_profile_edit", "customer_profile_delete"].includes(section)) {
      return NextResponse.json({ error: "Invalid section" }, { status: 400 });
    }

    let edited_sec = "";
    let tab = "";
    
    if (section === "mission_statement") {
      edited_sec = "Mission Statement";
      tab = "Brand Core & Vision";
    } else if (section === "vision_statement") {
      edited_sec = "Vision Statement";
      tab = "Brand Core & Vision";
    } else if (section === "tone_and_voice") {
      edited_sec = "Voice Style";
      tab = "Tone & Voice";
    } else if (section === "avoid_phrases") {
      edited_sec = "Avoid Phrases";
      tab = "Tone & Voice";
    } else if (section === "preferred_phrases") {
      edited_sec = "Preferred Phrases";
      tab = "Tone & Voice";
    } else if (section === "formality_level") {
      edited_sec = "Formality Level";
      tab = "Tone & Voice";
    } else if (section === "emoji_usage") {
      edited_sec = "Emoji Usage";
      tab = "Tone & Voice";
    } else if (section === "website_url") {
      edited_sec = "Website";
      tab = "Channels & Links";
    } else if (section === "discord") {
      edited_sec = "Discord";
      tab = "Channels & Links";
    } else if (section === "telegram") {
      edited_sec = "Telegram";
      tab = "Channels & Links";
    } else if (section === "x") {
      edited_sec = "X (Twitter)";
      tab = "Channels & Links";
    } else if (section === "linkedin") {
      edited_sec = "LinkedIn";
      tab = "Channels & Links";
    } else if (section === "primary_keywords") {
      edited_sec = "Core Keywords";
      tab = "Keywords & Topics";
    } else if (section === "content_keywords") {
      edited_sec = "Topic Preferences";
      tab = "Keywords & Topics";
    } else if (section === "avoid_keywords") {
      edited_sec = "Avoid Keywords";
      tab = "Keywords & Topics";
    } else if (section === "customer_profile_add") {
      edited_sec = "Customer Profile";
      tab = "Ideal Customer Profiles";
    } else if (section === "customer_profile_edit") {
      edited_sec = "Customer Profile";
      tab = "Ideal Customer Profiles";
    } else if (section === "customer_profile_delete") {
      edited_sec = "Customer Profile";
      tab = "Ideal Customer Profiles";
    }

    let action = "edited";
    if (section === "customer_profile_add") {
      action = "added";
    } else if (section === "customer_profile_delete") {
      action = "deleted";
    } else if (section === "customer_profile_edit") {
      action = "edited";
    } else if (!previous_value && new_value) {
      action = "added";
    } else if (previous_value && !new_value) {
      action = "removed";
    }

    const logEntry = {
      tab,
      edited_sec,
      action,
      timestamp: new Date(),
      previous_state: previous_value,
      new_state: new_value,
      user: userEmail,
      organization_id,
    };

    const connection = dbConnect;
    const logsCollection = connection.collection("brand_summary_logs");

    await logsCollection.insertOne(logEntry);

    console.log("Brand Summary Log API - Log added:", logEntry);

    return NextResponse.json({ success: true, message: "Log entry created" });
  } catch (error) {
    console.error("Brand Summary Log API - Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
