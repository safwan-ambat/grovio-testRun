import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import Organization from "@/app/database/models/Organization";

export async function GET() {
  try {
    await dbConnect();
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({
        error: "No userId or orgId found",
        userId,
        orgId,
      });
    }

    const org = await Organization.findOne({
      externalOrgId: orgId,
    });

    return NextResponse.json({
      userId,
      orgId,
      organization: org,
      onboardingCompleted: org?.onboardingCompleted || false,
    });
  } catch (error) {
    return NextResponse.json({
      error: "Error checking onboarding status",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
}

export async function POST() {
  try {
    await dbConnect();
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({
        error: "No userId or orgId found",
      });
    }

    const result = await Organization.findOneAndUpdate(
      { externalOrgId: orgId },
      { onboardingCompleted: true },
      { new: true, upsert: true }
    );

    return NextResponse.json({
      success: true,
      organization: result,
      message: "Onboarding status updated to complete",
    });
  } catch (error) {
    return NextResponse.json({
      error: "Error updating onboarding status",
      details: error instanceof Error ? error.message : "Unknown error",
    });
  }
}
