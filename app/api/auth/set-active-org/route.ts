import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

export async function POST(req: Request) {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const body = await req.json();
    const { organizationId } = body;

    // Get Clerk client
    const clerk = await clerkClient();

    // Get user's memberships to verify they belong to this org
    const memberships = await clerk.users.getOrganizationMembershipList({
      userId,
    });

    const isMember = memberships.data.some(
      (m) => m.organization.id === organizationId
    );

    if (!isMember) {
      return NextResponse.json(
        { error: "User is not a member of this organization" },
        { status: 403 }
      );
    }

    // Note: setActive is a client-side operation
    // Return the org info so client can set it active
    return NextResponse.json({
      success: true,
      message:
        "Organization verified. Use client-side setActive to activate it.",
      organizationId,
      instruction:
        "Call setActive({ organization: organizationId }) on the client",
    });
  } catch (error) {
    console.error("Error setting active organization:", error);
    return NextResponse.json(
      { error: "Failed to process request" },
      { status: 500 }
    );
  }
}

// Get user's organizations
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const clerk = await clerkClient();

    const memberships = await clerk.users.getOrganizationMembershipList({
      userId,
    });

    return NextResponse.json({
      organizations: memberships.data.map((m) => ({
        id: m.organization.id,
        name: m.organization.name,
        role: m.role,
        slug: m.organization.slug,
      })),
    });
  } catch (error) {
    console.error("Error fetching organizations:", error);
    return NextResponse.json(
      { error: "Failed to fetch organizations" },
      { status: 500 }
    );
  }
}
