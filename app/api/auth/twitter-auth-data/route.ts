import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";
import Organization from "@/app/database/models/Organization";

export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    const searchParams = request.nextUrl.searchParams;
    const includeTokens = searchParams.get("includeTokens") === "true";
    const twitterUserId = searchParams.get("twitterUserId");
    const username = searchParams.get("username");

    // Build query
    let query: any = {
      orgId,
      organizationGId: organization.g_id,
    };

    if (twitterUserId) {
      query.twitterUserId = twitterUserId;
    }

    if (username) {
      query.username = { $regex: new RegExp(username, "i") };
    }

    // Select fields based on whether tokens should be included
    let selectFields = {};
    if (!includeTokens) {
      selectFields = {
        accessToken: 0,
        refreshToken: 0,
        rawTokenResponse: 0,
      };
    }

    const twitterAuthData = await TwitterAuthData.find(query, selectFields)
      .sort({ created_at: -1 })
      .limit(50);

    return NextResponse.json({
      success: true,
      data: twitterAuthData,
      count: twitterAuthData.length,
    });
  } catch (error) {
    console.error("Error fetching Twitter auth data:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// POST endpoint to update specific Twitter auth data
export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await request.json();
    const { twitterUserId, isActive } = body;

    if (!twitterUserId) {
      return NextResponse.json(
        { error: "twitterUserId is required" },
        { status: 400 }
      );
    }

    // Get organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    const updateData: any = {};
    if (typeof isActive === "boolean") {
      updateData.isActive = isActive;
      updateData.updated_at = new Date();
    }

    const updatedAuthData = await TwitterAuthData.findOneAndUpdate(
      {
        orgId,
        organizationGId: organization.g_id,
        twitterUserId,
      },
      updateData,
      {
        new: true,
        select: { accessToken: 0, refreshToken: 0, rawTokenResponse: 0 },
      }
    );

    if (!updatedAuthData) {
      return NextResponse.json(
        { error: "Twitter auth data not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: updatedAuthData,
    });
  } catch (error) {
    console.error("Error updating Twitter auth data:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}

// DELETE endpoint to remove Twitter auth data
export async function DELETE(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const searchParams = request.nextUrl.searchParams;
    const twitterUserId = searchParams.get("twitterUserId");

    if (!twitterUserId) {
      return NextResponse.json(
        { error: "twitterUserId is required" },
        { status: 400 }
      );
    }

    // Get organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    const deletedAuthData = await TwitterAuthData.findOneAndDelete({
      orgId,
      organizationGId: organization.g_id,
      twitterUserId,
    });

    if (!deletedAuthData) {
      return NextResponse.json(
        { error: "Twitter auth data not found" },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: "Twitter auth data deleted successfully",
      data: {
        twitterUserId: deletedAuthData.twitterUserId,
        username: deletedAuthData.username,
      },
    });
  } catch (error) {
    console.error("Error deleting Twitter auth data:", error);
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    );
  }
}
