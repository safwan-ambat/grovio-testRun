import { auth, clerkClient } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

// This is an example admin endpoint - secure it properly in production!
export async function POST(req: Request) {
  try {
    // Get the current user's auth
    const { userId: adminUserId } = await auth();

    if (!adminUserId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Parse request body
    const body = await req.json();
    const { userEmail, organizationId } = body;

    if (!userEmail || !organizationId) {
      return NextResponse.json(
        { error: "Missing required fields: userEmail, organizationId" },
        { status: 400 }
      );
    }

    // Get Clerk client
    const clerk = await clerkClient();

    // Find user by email
    const users = await clerk.users.getUserList({
      emailAddress: [userEmail],
    });

    if (users.data.length === 0) {
      return NextResponse.json(
        { error: "User not found with that email" },
        { status: 404 }
      );
    }

    const targetUser = users.data[0];

    // Check if organization exists
    try {
      const org = await clerk.organizations.getOrganization({
        organizationId,
      });

      // Add user to organization
      const membership = await clerk.organizations.createOrganizationMembership(
        {
          organizationId,
          userId: targetUser.id,
          role: "org:member", // or whatever default role you want
        }
      );

      return NextResponse.json({
        success: true,
        message: `User ${userEmail} added to organization ${org.name}`,
        membership: {
          userId: membership.publicUserData?.userId,
          organizationId: membership.organization.id,
          role: membership.role,
          createdAt: membership.createdAt,
        },
      });
    } catch (error: any) {
      if (error.errors?.[0]?.code === "user_already_organization_member") {
        return NextResponse.json(
          { error: "User is already a member of this organization" },
          { status: 400 }
        );
      }
      throw error;
    }
  } catch (error) {
    console.error("Error adding user to organization:", error);
    return NextResponse.json(
      { error: "Failed to add user to organization", details: error },
      { status: 500 }
    );
  }
}

// Get list of organizations for admin UI
export async function GET() {
  try {
    const { userId } = await auth();

    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const clerk = await clerkClient();

    // Get all organizations (you might want to paginate this)
    const organizations = await clerk.organizations.getOrganizationList({
      limit: 100,
    });

    return NextResponse.json({
      organizations: organizations.data.map((org) => ({
        id: org.id,
        name: org.name,
        slug: org.slug,
        membersCount: org.membersCount,
        createdAt: org.createdAt,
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
