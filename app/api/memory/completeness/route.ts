import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";
import { validateAndGetGId } from "@/app/utils/organization";

export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId } = await auth();
    if (!userId) {
      console.log("Completeness API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    // Validate and get g_id from external org ID
    const orgValidation = await validateAndGetGId(externalOrgId, "Completeness API");
    if (!orgValidation.success) {
      return orgValidation.response;
    }
    const organization_id = orgValidation.gId;

    console.log("Completeness API - Calculating completeness for organization:", organization_id);

    // Connect to main database
    const connection = dbConnect;
    const brandSummariesCollection = connection.collection("brand_summaries");
    const brandDocumentsCollection = connection.collection("brand_documents");

    // Fetch brand summary data
    const brandSummary = await brandSummariesCollection.findOne({
      organization_id: organization_id,
    });

    // Fetch brand documents count
    const documentsCount = await brandDocumentsCollection.countDocuments({
      organization_id: organization_id,
    });

    console.log("Completeness API - Brand summary found:", !!brandSummary);
    console.log("Completeness API - Documents count:", documentsCount);

    let completeness = 0;

    if (brandSummary) {
      // Mission Statement (5%)
      if (brandSummary.summary?.brand_core_and_vision?.mission_statement?.trim()) {
        completeness += 5;
      }

      // Vision Statement (5%)
      if (brandSummary.summary?.brand_core_and_vision?.vision_statement?.trim()) {
        completeness += 5;
      }

      // At least 1 Customer Profile (10%)
      if (brandSummary.customer_profiles && brandSummary.customer_profiles.length > 0) {
        completeness += 10;
      }

      // AI-Generated Summary (10%)
      // Check for raw summary text (could be in summary.summary or summary_text field)
      const rawSummary = brandSummary.summary?.summary || brandSummary.summary_text || (typeof brandSummary.summary === 'string' ? brandSummary.summary : '');
      if (rawSummary && rawSummary.trim && rawSummary.trim()) {
        completeness += 10;
      }

      // Voice Styles (5%)
      if (brandSummary.summary?.brand_identity_and_communication?.tone_and_voice?.trim()) {
        completeness += 5;
      }

      // Avoid Phrases (5%)
      if (brandSummary.summary?.brand_identity_and_communication?.avoid_phrases?.trim()) {
        completeness += 5;
      }

      // Emoji Usage (5%)
      if (brandSummary.summary?.brand_identity_and_communication?.emoji_usage?.trim()) {
        completeness += 5;
      }

      // Formality Level (5%)
      if (brandSummary.summary?.brand_identity_and_communication?.formality_level?.trim()) {
        completeness += 5;
      }

      // Website URL (4%)
      if (brandSummary.metadata?.website_url?.trim()) {
        completeness += 4;
      }

      // Discord (4%)
      if (brandSummary.metadata?.social_links?.discord?.trim()) {
        completeness += 4;
      }

      // Telegram (4%)
      if (brandSummary.metadata?.social_links?.telegram?.trim()) {
        completeness += 4;
      }

      // X (Twitter) (4%)
      if (brandSummary.metadata?.social_links?.x?.trim()) {
        completeness += 4;
      }

      // LinkedIn (4%)
      if (brandSummary.metadata?.social_links?.linkedin?.trim()) {
        completeness += 4;
      }

      // Avoid Keywords (10%)
      if (brandSummary.summary?.strategic_keywords_seo?.avoid_keywords?.trim()) {
        completeness += 10;
      }

      // Primary Keywords (5%)
      if (brandSummary.summary?.strategic_keywords_seo?.Primary_keywords?.trim()) {
        completeness += 5;
      }

      // Content Keywords (5%)
      if (brandSummary.summary?.strategic_keywords_seo?.Content_keywords?.trim()) {
        completeness += 5;
      }
    }

    // At least 1 Brand Document (10%)
    if (documentsCount > 0) {
      completeness += 10;
    }

    console.log("Completeness API - Final completeness:", completeness);

    return NextResponse.json({
      success: true,
      data: {
        completeness: completeness,
        breakdown: {
          mission_statement: brandSummary?.summary?.brand_core_and_vision?.mission_statement?.trim() ? 5 : 0,
          vision_statement: brandSummary?.summary?.brand_core_and_vision?.vision_statement?.trim() ? 5 : 0,
          customer_profiles: (brandSummary?.customer_profiles && brandSummary.customer_profiles.length > 0) ? 10 : 0,
          brand_documents: documentsCount > 0 ? 10 : 0,
          ai_summary: (() => {
            const rawSummary = brandSummary?.summary?.summary || brandSummary?.summary_text || (typeof brandSummary?.summary === 'string' ? brandSummary?.summary : '');
            return (rawSummary && rawSummary.trim && rawSummary.trim()) ? 10 : 0;
          })(),
          voice_styles: brandSummary?.summary?.brand_identity_and_communication?.tone_and_voice?.trim() ? 5 : 0,
          avoid_phrases: brandSummary?.summary?.brand_identity_and_communication?.avoid_phrases?.trim() ? 5 : 0,
          emoji_usage: brandSummary?.summary?.brand_identity_and_communication?.emoji_usage?.trim() ? 5 : 0,
          formality_level: brandSummary?.summary?.brand_identity_and_communication?.formality_level?.trim() ? 5 : 0,
          website_url: brandSummary?.metadata?.website_url?.trim() ? 4 : 0,
          discord: brandSummary?.metadata?.social_links?.discord?.trim() ? 4 : 0,
          telegram: brandSummary?.metadata?.social_links?.telegram?.trim() ? 4 : 0,
          x: brandSummary?.metadata?.social_links?.x?.trim() ? 4 : 0,
          linkedin: brandSummary?.metadata?.social_links?.linkedin?.trim() ? 4 : 0,
          avoid_keywords: brandSummary?.summary?.strategic_keywords_seo?.avoid_keywords?.trim() ? 10 : 0,
          primary_keywords: brandSummary?.summary?.strategic_keywords_seo?.Primary_keywords?.trim() ? 5 : 0,
          content_keywords: brandSummary?.summary?.strategic_keywords_seo?.Content_keywords?.trim() ? 5 : 0,
        }
      },
    });

  } catch (error) {
    console.error("Completeness API - Error:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}