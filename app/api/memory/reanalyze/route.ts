import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";
import OnboardingData from "@/app/database/models/onboarding_data";

// Helper function to log reanalysis operations
async function logReanalysisOperation(
  organization_id: string,
  userEmail: string,
  reanalysisDetails: any
) {
  try {
    const connection = dbConnect;
    const logsCollection = connection.collection("brand_summary_logs");

    const logEntry = {
      tab: "Memory",
      edited_sec: "reanalysis",
      action: "ai_generated",
      timestamp: new Date(),
      previous_state: null,
      new_state: "reanalyzed",
      user: userEmail,
      organization_id,
      details: `AI reanalysis triggered - Organization: ${
        reanalysisDetails.organizationName
      }, Payload: ${JSON.stringify(reanalysisDetails, null, 2)}`,
    };

    await logsCollection.insertOne(logEntry);
    console.log("Reanalysis operation logged:", logEntry);
  } catch (error) {
    console.error("Error logging reanalysis operation:", error);
    // Don't throw error to avoid blocking the main operation
  }
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId, sessionClaims } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json(
        { success: false, message: "Unauthorized" },
        { status: 401 }
      );
    }

    // Parse request body to get email
    const body = await request.json();

    if (!orgId) {
      console.log("Memory Reanalyze API - No organization ID provided");
      return NextResponse.json(
        {
          success: false,
          message: "Organization ID required",
        },
        { status: 400 }
      );
    }

    console.log(
      "Memory Reanalyze API - Looking up g_id for externalOrgId:",
      orgId
    );

    // Connect to main database - same pattern as get_gid_using_orgid route
    const connection = dbConnect;
    const organizationsClerkCollection = connection.collection(
      "organizations_clerk"
    );

    const orgDoc = await organizationsClerkCollection.findOne({
      externalOrgId: orgId,
    });

    if (!orgDoc) {
      console.log(
        "Memory Reanalyze API - Organization not found for externalOrgId:",
        orgId
      );
      return NextResponse.json(
        {
          success: false,
          message: "Organization not found",
        },
        { status: 404 }
      );
    }

    const organizationGId = orgDoc.g_id;
    const organizationName = orgDoc.organizationName;
    console.log(
      "Memory Reanalyze API - Found organization with g_id:",
      organizationGId
    );

    // Get onboarding data for additional information
    let onboardingData;
    try {
      // Import mongoose connection for models
      const mongoose = await import("mongoose");
      if (!mongoose.default.connection.readyState) {
        await mongoose.default.connect(process.env.MONGO_URI!, {
          dbName: "Grovio_MAIN_DB",
          // SSL/TLS Configuration
          ssl: true,
          retryWrites: true,
          // Connection timeout settings
          serverSelectionTimeoutMS: 10000,
          socketTimeoutMS: 45000,
          // Additional stability options
          maxPoolSize: 10,
          minPoolSize: 1,
        });
      }

      onboardingData = await OnboardingData.findOne({
        organizationGId: organizationGId,
      });
    } catch (error) {
      console.warn("Onboarding data not found, proceeding with available data");
      onboardingData = null;
    }

    // Get brand summary data to extract additional details
    let brandSummaryResponse;
    try {
      const brandSummaryUrl = new URL(`/api/memory/brand_summary`, request.url);
      brandSummaryUrl.searchParams.set("organization_id", orgId);

      brandSummaryResponse = await fetch(brandSummaryUrl.toString(), {
        headers: {
          "Content-Type": "application/json",
          // Forward necessary headers for internal authentication
          cookie: request.headers.get("cookie") || "",
        },
      });

      if (!brandSummaryResponse.ok) {
        throw new Error("Failed to fetch brand summary");
      }
    } catch (error) {
      console.error("Error fetching brand summary:", error);
      brandSummaryResponse = null;
    }

    let brandData = null;
    if (brandSummaryResponse) {
      const brandSummaryResult = await brandSummaryResponse.json();
      if (brandSummaryResult.success && brandSummaryResult.data) {
        brandData = brandSummaryResult.data;
      }
    }

    // Prepare the payload for the external API
    const safeObject = (value: any) =>
      value && typeof value === "object" && !Array.isArray(value) ? value : {};
    const payload = {
      g_id: organizationGId,
      organizationName: organizationName || brandData?.organization_name || "",
      websiteUrl:
        brandData?.metadata?.website_url || onboardingData?.websiteUrl || "",
      mission:
        brandData?.brand_core_and_vision?.mission_statement ||
        onboardingData?.mission ||
        "",
      socialLinks:
        safeObject(brandData?.metadata?.social_links) ||
        safeObject(onboardingData?.socialLinks),
      brandAssets: onboardingData?.brandAssets || [],
      connectedChannels: onboardingData?.connectedChannels || [],
      onboardingCompleted: onboardingData?.completedAt ? true : false,
    };

    console.log("Sending initial analysis request with payload:", payload);

    // Resolve base URL with sensible defaults for local/dev
    const baseUrl =
      process.env.RAG_URL ||
      process.env.NEXT_PUBLIC_RAG_URL ||
      "http://localhost:8001";

    const endpointsToTry: string[] = [
      `${baseUrl}/api/rag`,
      // Backward compatibility in case the server still exposes the old route
      `${baseUrl}/api/rag/reanalyze`,
    ];

    let response: Response | undefined;
    let lastError: unknown;

    for (const url of endpointsToTry) {
      try {
        console.log("Calling RAG API:", url);
        response = await fetch(url, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(payload),
        });

        if (response.ok) {
          break;
        } else {
          const errText = await response.text().catch(() => "");
          console.warn(
            "RAG API returned non-OK response:",
            response.status,
            errText
          );
        }
      } catch (e) {
        lastError = e;
        // Log and try next endpoint
        console.warn(
          "RAG API call failed:",
          url,
          (e as any)?.code || (e as any)?.message || String(e)
        );
      }
    }

    if (!response || !response.ok) {
      const errorText =
        (lastError as any)?.message || "Failed to reach RAG service";
      console.error("External RAG API error:", errorText);
      return NextResponse.json(
        {
          success: false,
          message: "Failed to trigger initial analysis",
          error: errorText,
        },
        { status: 502 }
      );
    }

    const result = await response.json();

    // Get email from request body or fallback to session claims
    const userEmail = body.user_email || "unknown";

    // Log the reanalysis operation
    await logReanalysisOperation(organizationGId, userEmail, {
      organizationName: payload.organizationName,
      websiteUrl: payload.websiteUrl,
      mission: payload.mission,
      connectedChannels: payload.connectedChannels,
      onboardingCompleted: payload.onboardingCompleted,
    });

    return NextResponse.json({
      success: true,
      message: "Reanalysis triggered successfully",
      data: result,
    });
  } catch (error) {
    console.error("Error in reanalyze API:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Internal server error",
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
