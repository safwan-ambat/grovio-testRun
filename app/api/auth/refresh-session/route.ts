import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Get the Clerk client
    const clerk = await clerkClient();

    // Get user's organization memberships
    const memberships = await clerk.users.getOrganizationMembershipList({
      userId,
    });

    // Get current user
    const user = await clerk.users.getUser(userId);

    // Return the user's current organization context
    return NextResponse.json({
      success: true,
      userId,
      organizationMemberships: memberships.data,
      activeOrganizationId: user.publicMetadata?.activeOrganizationId || null,
      message: "Session refreshed successfully",
    });
  } catch (error) {
    console.error("Error refreshing session:", error);
    return NextResponse.json(
      { error: "Failed to refresh session" },
      { status: 500 }
    );
  }
}
