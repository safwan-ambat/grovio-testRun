import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import User from "@/app/database/models/User";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import OnboardingData from "@/app/database/models/onboarding_data";

export async function OPTIONS(request: Request) {
  return new Response(null, {
    status: 200,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization",
    },
  });
}

export async function GET(request: Request) {
  try {
    const { userId, sessionClaims, orgId } = await auth();
    if (!orgId) {
      return NextResponse.json(
        {
          error: "Organization not authenticated. Please log in and try again.",
        },
        { status: 401 }
      );
    }

    await dbConnect();

    // Find the organization first
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        {
          success: true,
          message: "No organization found",
          onboardingData: null,
        },
        { status: 200 }
      );
    }

    // Find onboarding data using organization's g_id
    const onboardingRecord = await OnboardingData.findOne({
      organizationGId: organization.g_id,
    }).populate("organization");

    if (!onboardingRecord) {
      return NextResponse.json(
        {
          success: true,
          message: "No onboarding data found",
          onboardingData: null,
          organization: {
            id: organization._id,
            gId: organization.g_id,
            externalOrgId: organization.externalOrgId,
            organizationName: organization.organizationName,
            onboardingCompleted: organization.onboardingCompleted,
          },
        },
        { status: 200 }
      );
    }

    const response = NextResponse.json({
      success: true,
      message: "Onboarding data retrieved successfully",
      onboardingData: {
        id: onboardingRecord._id,
        organizationGId: onboardingRecord.organizationGId,
        websiteUrl: onboardingRecord.websiteUrl,
        socialLinks:
          onboardingRecord.socialLinks &&
          typeof onboardingRecord.socialLinks === "object" &&
          !Array.isArray(onboardingRecord.socialLinks)
            ? onboardingRecord.socialLinks
            : {},
        mission: onboardingRecord.mission,
        brandAssets: onboardingRecord.brandAssets || [],
        connectedChannels: onboardingRecord.connectedChannels,
        discordServerInfo: onboardingRecord.discordServerInfo,
        onboardingStep: onboardingRecord.onboardingStep,
        completedAt: onboardingRecord.completedAt,
        isComplete: !!onboardingRecord.completedAt,
        createdAt: onboardingRecord.createdAt,
        updatedAt: onboardingRecord.updatedAt,
      },
      organization: {
        id: organization._id,
        gId: organization.g_id,
        externalOrgId: organization.externalOrgId,
        organizationName: organization.organizationName,
        websiteUrl: organization.websiteUrl,
        mission: organization.mission,
        onboardingCompleted: organization.onboardingCompleted,
        onboarding_step_completed: organization.onboarding_step_completed,
      },
    });

    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
    response.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );

    return response;
  } catch (error) {
    console.error("Error retrieving onboarding data:", error);
    return NextResponse.json(
      {
        error: "An error occurred while retrieving onboarding data.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const { userId, sessionClaims, orgId } = await auth();
    if (!orgId) {
      return NextResponse.json(
        {
          error: "Organization not authenticated. Please log in and try again.",
        },
        { status: 401 }
      );
    }

    await dbConnect();
    const onboardingData = await request.json();

    console.log("Received onboarding data:", {
      socialLinksType: typeof onboardingData.socialLinks,
      socialLinksValue: onboardingData.socialLinks,
      brandAssetsType: typeof onboardingData.brandAssets,
      brandAssetsValue: onboardingData.brandAssets,
    });

    // Find the organization by externalOrgId
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found. Please contact support." },
        { status: 404 }
      );
    }

    console.log("Found organization:", {
      id: organization._id,
      g_id: organization.g_id,
      externalOrgId: organization.externalOrgId,
      name: organization.organizationName,
    });

    // Discord connection is persisted during OAuth callback; avoid duplicate saves here

    // Find existing onboarding data using Organization's g_id
    let onboardingRecord = await OnboardingData.findOne({
      organizationGId: organization.g_id,
    });

    console.log(
      "Existing onboarding record:",
      onboardingRecord ? "Found" : "Not found"
    );

    // Prepare onboarding data payload (PATCH-style: only set provided fields)
    const onboardingPayload: any = {
      organizationGId: organization.g_id, // Always set g_id
    };

    // websiteUrl: only update if provided and non-empty string
    if (
      typeof onboardingData.websiteUrl === "string" &&
      onboardingData.websiteUrl.trim() !== ""
    ) {
      onboardingPayload.websiteUrl = onboardingData.websiteUrl.trim();
    }

    // socialLinks: merge with existing if provided
    if (typeof onboardingData.socialLinks !== "undefined") {
      try {
        const incomingSocialLinks =
          typeof onboardingData.socialLinks === "string"
            ? JSON.parse(onboardingData.socialLinks)
            : onboardingData.socialLinks;
        if (
          incomingSocialLinks &&
          typeof incomingSocialLinks === "object" &&
          !Array.isArray(incomingSocialLinks)
        ) {
          const existingSocialLinks =
            onboardingRecord?.socialLinks &&
            typeof onboardingRecord.socialLinks === "object" &&
            !Array.isArray(onboardingRecord.socialLinks)
              ? onboardingRecord.socialLinks
              : {};
          onboardingPayload.socialLinks = { ...existingSocialLinks, ...incomingSocialLinks };
        }
      } catch (error) {
        console.error("Error parsing socialLinks:", error);
      }
    }

    // mission: only update if provided and non-empty string
    if (typeof onboardingData.mission === "string" && onboardingData.mission.trim() !== "") {
      onboardingPayload.mission = onboardingData.mission.trim();
    }

    // brandAssets: only update if provided (non-empty array or object)
    if (typeof onboardingData.brandAssets !== "undefined") {
      try {
        const incomingBrandAssets =
          typeof onboardingData.brandAssets === "string"
            ? JSON.parse(onboardingData.brandAssets)
            : onboardingData.brandAssets;
        if (Array.isArray(incomingBrandAssets)) {
          onboardingPayload.brandAssets = incomingBrandAssets;
        }
      } catch (error) {
        console.error("Error parsing brandAssets:", error);
      }
    }

    // connectedChannels: only update if provided (preserve if omitted)
    if (
      typeof onboardingData.connectedChannels !== "undefined" &&
      Array.isArray(onboardingData.connectedChannels)
    ) {
      onboardingPayload.connectedChannels = onboardingData.connectedChannels;
    }

    // discordServerInfo: only update provided subfields
    if (typeof onboardingData.discordServerInfo !== "undefined") {
      const existingDiscord = onboardingRecord?.discordServerInfo || {};
      onboardingPayload.discordServerInfo = {
        connected:
          typeof onboardingData.discordServerInfo?.connected === "boolean"
            ? onboardingData.discordServerInfo.connected
            : existingDiscord.connected ?? false,
        serverId:
          typeof onboardingData.discordServerInfo?.serverId === "string" &&
          onboardingData.discordServerInfo.serverId !== ""
            ? onboardingData.discordServerInfo.serverId
            : existingDiscord.serverId || "",
        serverName:
          typeof onboardingData.discordServerInfo?.serverName === "string" &&
          onboardingData.discordServerInfo.serverName !== ""
            ? onboardingData.discordServerInfo.serverName
            : existingDiscord.serverName || "",
      };
    }

    // onboardingStep: only update if provided
    if (
      typeof onboardingData.onboardingStep === "number" &&
      Number.isFinite(onboardingData.onboardingStep)
    ) {
      onboardingPayload.onboardingStep = onboardingData.onboardingStep;
    }

    console.log("Parsed onboarding payload:", {
      socialLinks: onboardingPayload.socialLinks,
      brandAssets: onboardingPayload.brandAssets,
    });

    if (!onboardingRecord) {
      // Create new onboarding data record
      console.log(
        "Creating new onboarding record with payload:",
        onboardingPayload
      );
      onboardingRecord = new OnboardingData(onboardingPayload);

      // Mark as complete if requested
      if (onboardingData.onboardingCompleted) {
        onboardingRecord.completedAt = new Date();
        console.log("Marking onboarding as completed");
      }

      await onboardingRecord.save();
      console.log("New onboarding record saved with ID:", onboardingRecord._id);
    } else {
      // Update existing onboarding data
      console.log("Updating existing onboarding record");
      Object.assign(onboardingRecord, onboardingPayload);

      // Update completion status
      if (onboardingData.onboardingCompleted && !onboardingRecord.completedAt) {
        onboardingRecord.completedAt = new Date();
        console.log("Marking existing onboarding as completed");
      }

      await onboardingRecord.save();
      console.log("Existing onboarding record updated");
    }

    // Update organization's onboarding status based on onboarding data
    const wasOnboardingCompleted = organization.onboardingCompleted;
    organization.onboardingCompleted = !!onboardingRecord.completedAt;

    // Update organization basic info if provided
    if (onboardingData.organizationName) {
      organization.organizationName = onboardingData.organizationName;
    }
    if (onboardingData.websiteUrl) {
      organization.websiteUrl = onboardingData.websiteUrl;
    }
    if (onboardingData.mission) {
      organization.mission = onboardingData.mission;
    }

    // Set onboarding step completed to 1 when organization setup is completed
    if (onboardingData.organizationName && onboardingData.websiteUrl) {
      organization.onboarding_step_completed = 1;
      console.log("Organization setup completed, setting onboarding_step_completed = 1");
    }

    await organization.save();
    console.log(
      "Organization updated, onboarding completed:",
      organization.onboardingCompleted
    );

    // Populate the organization data in the response
    await onboardingRecord.populate("organization");

    const response = NextResponse.json({
      success: true,
      message: "Onboarding data saved successfully",
      organization: {
        id: organization._id,
        gId: organization.g_id,
        externalOrgId: organization.externalOrgId,
        organizationName: organization.organizationName,
        websiteUrl: organization.websiteUrl,
        mission: organization.mission,
        onboardingCompleted: organization.onboardingCompleted,
        onboarding_step_completed: organization.onboarding_step_completed,
      },
      onboardingData: {
        id: onboardingRecord._id,
        organizationGId: onboardingRecord.organizationGId,
        websiteUrl: onboardingRecord.websiteUrl,
        socialLinks:
          onboardingRecord.socialLinks &&
          typeof onboardingRecord.socialLinks === "object" &&
          !Array.isArray(onboardingRecord.socialLinks)
            ? onboardingRecord.socialLinks
            : {},
        mission: onboardingRecord.mission,
        brandAssets: onboardingRecord.brandAssets || [],
        connectedChannels: onboardingRecord.connectedChannels,
        discordServerInfo: onboardingRecord.discordServerInfo,
        onboardingStep: onboardingRecord.onboardingStep,
        completedAt: onboardingRecord.completedAt,
        isComplete: onboardingRecord.isComplete(),
        createdAt: onboardingRecord.createdAt,
        updatedAt: onboardingRecord.updatedAt,
      },
    });

    response.headers.set("Access-Control-Allow-Origin", "*");
    response.headers.set(
      "Access-Control-Allow-Methods",
      "GET, POST, PUT, DELETE, OPTIONS"
    );
    response.headers.set(
      "Access-Control-Allow-Headers",
      "Content-Type, Authorization"
    );

    return response;
  } catch (error) {
    console.error("Error saving onboarding data:", error);
    return NextResponse.json(
      {
        error: "An error occurred during onboarding.",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
