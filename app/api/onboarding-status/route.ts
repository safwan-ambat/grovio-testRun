import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";
import User from "@/app/database/models/User";

export async function GET() {
  try {
    const { userId, orgId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // First, check if user has Clerk orgId
    if (orgId) {
      // Find organization by Clerk's organization ID
      const organization = await Organization.findOne({ externalOrgId: orgId });

      if (organization) {
        return NextResponse.json({
          onboardingCompleted: true, // User has organization access
          organizationName: organization.organizationName,
          g_id: organization.g_id,
        });
      }
    }

    // If no Clerk orgId, check if user has organizationGId in database
    const user = await User.findOne({ externalUserId: userId });

    if (user && user.organizationGId) {
      // Find organization by g_id
      const organization = await Organization.findOne({
        g_id: user.organizationGId,
      });

      if (organization) {
        return NextResponse.json({
          onboardingCompleted: true, // User has organization access via database
          organizationName: organization.organizationName,
          g_id: organization.g_id,
        });
      }
    }

    // No organization access found
    return NextResponse.json(
      {
        error: "No organization access",
        onboardingCompleted: false,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Error checking onboarding status:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST endpoint to update onboarding status
export async function POST(req: Request) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { onboardingCompleted } = await req.json();

    await dbConnect();

    const organization = await Organization.findOneAndUpdate(
      { externalOrgId: orgId },
      { onboardingCompleted },
      { new: true }
    );

    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      onboardingCompleted: organization.onboardingCompleted,
    });
  } catch (error) {
    console.error("Error updating onboarding status:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
