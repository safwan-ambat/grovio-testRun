import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";
import type { BrandSummary, BrandSummaryResponse } from "@/types/brand-summary";
import { validateAndGetGId } from "@/app/utils/organization";

export async function PUT(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId } = await auth();
    if (!userId) {
      console.log("Brand Summary PUT API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    // Validate and get g_id from external org ID
    const orgValidation = await validateAndGetGId(externalOrgId, "Brand Summary PUT API");
    if (!orgValidation.success) {
      return orgValidation.response;
    }
    const organization_id = orgValidation.gId;

    // Parse request body
    const body = await request.json();
    const { 
      mission_statement, 
      vision_statement, 
      tone_and_voice, 
      avoid_phrases, 
      preferred_phrases,
      formality_level, 
      emoji_usage,
      customer_profiles,
      website_url,
      social_links,
      strategic_keywords_seo,
      brand_documents,
      organization_name,
      summary,
    } = body;

    if (!mission_statement && !vision_statement && !tone_and_voice && !avoid_phrases && !preferred_phrases && !formality_level && !emoji_usage && !customer_profiles && !website_url && !social_links && !strategic_keywords_seo && organization_name === undefined && summary === undefined) {
      return NextResponse.json({ error: "At least one field is required" }, { status: 400 });
    }

    console.log("Brand Summary PUT API - Updating organization:", organization_id);
    console.log("Brand Summary PUT API - Data:", { 
      mission_statement, 
      vision_statement, 
      tone_and_voice, 
      avoid_phrases, 
      preferred_phrases,
      formality_level, 
      emoji_usage,
      customer_profiles,
      website_url,
      social_links,
      strategic_keywords_seo,
      organization_name,
      summary,
    });

    // Connect to main database
    const connection = dbConnect;
    const brandSummariesCollection = connection.collection("brand_summaries");
    const onboardingDataCollection = connection.collection("onboarding_data");

    // Update the brand summary document
    const updateData: any = {
      updated_at: new Date()
    };

    // Build the update object for nested fields
    if (mission_statement !== undefined) {
      updateData["summary.brand_core_and_vision.mission_statement"] = mission_statement;
    }
    if (vision_statement !== undefined) {
      updateData["summary.brand_core_and_vision.vision_statement"] = vision_statement;
    }
    if (tone_and_voice !== undefined) {
      updateData["summary.brand_identity_and_communication.tone_and_voice"] = tone_and_voice;
    }
    if (avoid_phrases !== undefined) {
      updateData["summary.brand_identity_and_communication.avoid_phrases"] = avoid_phrases;
    }
    if (preferred_phrases !== undefined) {
      updateData["summary.brand_identity_and_communication.preferred_phrases"] = preferred_phrases;
    }
    if (formality_level !== undefined) {
      updateData["summary.brand_identity_and_communication.formality_level"] = formality_level;
    }
    if (emoji_usage !== undefined) {
      updateData["summary.brand_identity_and_communication.emoji_usage"] = emoji_usage;
    }
    if (customer_profiles !== undefined) {
      updateData["customer_profiles"] = customer_profiles;
    }
    if (website_url !== undefined) {
      updateData["metadata.website_url"] = website_url;
    }
    if (strategic_keywords_seo !== undefined) {
      updateData["summary.strategic_keywords_seo"] = strategic_keywords_seo;
    }
    if (organization_name !== undefined) {
      updateData["organization_name"] = organization_name;
    }
    if (summary !== undefined) {
      updateData["summary.summary"] = summary;
    }

    // Update brand summary document (excluding social_links)
    const result = await brandSummariesCollection.updateOne(
      { organization_id: organization_id },
      { $set: updateData }
    );

    // Handle social_links separately in onboarding_data collection
    if (social_links !== undefined) {
      await onboardingDataCollection.updateOne(
        { organizationGId: organization_id },
        { 
          $set: { 
            socialLinks: social_links,
            updatedAt: new Date()
          } 
        }
      );
    }

    if (result.matchedCount === 0) {
      console.log("Brand Summary PUT API - No document found for organization:", organization_id);
      return NextResponse.json({ 
        success: false, 
        message: "No brand summary found for this organization" 
      }, { status: 404 });
    }

    console.log("Brand Summary PUT API - Successfully updated brand summary");
    
    const response: BrandSummaryResponse = {
      success: true,
      message: "Brand information updated successfully"
    };
    
    return NextResponse.json(response);

  } catch (error) {
    console.error("Brand Summary PUT API - Error:", error);
    const errorResponse: BrandSummaryResponse = { 
      success: false, 
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}

export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId } = await auth();
    if (!userId) {
      console.log("Brand Summary API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    // Validate and get g_id from external org ID
    const orgValidation = await validateAndGetGId(externalOrgId, "Brand Summary GET API");
    if (!orgValidation.success) {
      return orgValidation.response;
    }
    const organization_id = orgValidation.gId;

    console.log("Brand Summary API - Fetching data for organization:", organization_id);

    // Connect to main database
    const connection = dbConnect;
    console.log("Brand Summary API - Using main database connection");

    // Get the brand_summaries collection
    const brandSummariesCollection = connection.collection("brand_summaries");
    console.log("Brand Summary API - Got brand_summaries collection");

    // Get the onboarding_data collection for social_links
    const onboardingDataCollection = connection.collection("onboarding_data");
    console.log("Brand Summary API - Got onboarding_data collection");

    // Find the brand summary document
    const brandSummary = await brandSummariesCollection.findOne({
      organization_id: organization_id,
    });

    // Find the onboarding data document for social_links
    const onboardingData = await onboardingDataCollection.findOne({
      organizationGId: organization_id,
    });

    if (!brandSummary) {
      console.log("Brand Summary API - No brand summary found for organization:", organization_id);
      const response: BrandSummaryResponse = { 
        success: false, 
        message: "No brand summary found"
      };
      return NextResponse.json(response);
    }

    // Extract mission and vision statements from the new structure
    const missionStatement = brandSummary.summary?.brand_core_and_vision?.mission_statement || "";
    const visionStatement = brandSummary.summary?.brand_core_and_vision?.vision_statement || "";

    // Return the structured data
    const responseData: BrandSummary = {
      _id: brandSummary._id.toString(),
      organization_id: brandSummary.organization_id,
      organization_name: brandSummary.organization_name,
      brand_core_and_vision: {
        mission_statement: missionStatement,
        vision_statement: visionStatement,
      },
      brand_identity_and_communication: {
        tone_and_voice: brandSummary.summary?.brand_identity_and_communication?.tone_and_voice || "",
        avoid_phrases: brandSummary.summary?.brand_identity_and_communication?.avoid_phrases || "",
        preferred_phrases: brandSummary.summary?.brand_identity_and_communication?.preferred_phrases || "",
        formality_level: brandSummary.summary?.brand_identity_and_communication?.formality_level || "",
        emoji_usage: brandSummary.summary?.brand_identity_and_communication?.emoji_usage || "",
      },
      target_market_analysis: brandSummary.summary?.target_market_analysis || "",
      competitive_landscape: brandSummary.summary?.competitive_landscape || "",
      market_positioning: brandSummary.summary?.market_positioning || "",
      market_opportunity: brandSummary.summary?.market_opportunity || "",
      strategic_keywords_seo: {
        Primary_keywords: brandSummary.summary?.strategic_keywords_seo?.Primary_keywords || "",
        Content_keywords: brandSummary.summary?.strategic_keywords_seo?.Content_keywords || "",
        avoid_keywords: brandSummary.summary?.strategic_keywords_seo?.avoid_keywords || "",
      },
      recommendations_insights: brandSummary.summary?.recommendations_insights || "",
      summary: brandSummary.summary?.summary || "",
      customer_profiles: brandSummary.customer_profiles || [],
      metadata: {
        ...brandSummary.metadata,
        social_links: onboardingData?.socialLinks || brandSummary.metadata?.social_links || {}
      },
      created_at: brandSummary.created_at,
      updated_at: brandSummary.updated_at,
    };

    console.log("Brand Summary API - Successfully fetched brand summary");
    
    const response: BrandSummaryResponse = {
      success: true,
      data: responseData,
    };
    
    return NextResponse.json(response);

  } catch (error) {
    console.error("Brand Summary API - Error:", error);
    const errorResponse: BrandSummaryResponse = { 
      success: false, 
      error: "Internal server error",
      message: error instanceof Error ? error.message : "Unknown error"
    };
    return NextResponse.json(errorResponse, { status: 500 });
  }
}