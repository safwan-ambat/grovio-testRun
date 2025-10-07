import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import TwitterAuthData from "@/app/database/models/TwitterAuthData";
import Organization from "@/app/database/models/Organization";

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    console.log("Testing Twitter auth data save...");
    console.log("User ID:", userId);
    console.log("Org ID:", orgId);
    console.log("Organization G_ID:", organization.g_id);

    // Create test data
    const testData = {
      userId,
      orgId,
      organizationGId: organization.g_id,
      twitterUserId: "test_twitter_id_" + Date.now(),
      username: "test_user_" + Date.now(),
      name: "Test User",
      followersCount: 100,
      followingCount: 50,
      tweetCount: 25,
      authorId: "test_author_id_" + Date.now(),
      isActive: true,
      accessToken: "test_token",
      tokenType: "bearer",
      lastTokenRefresh: new Date(),
      botApiResponse: {
        success: true,
        data: {
          username: "test_user",
          author_id: "test_author_id",
        },
      },
    };

    console.log("Test data prepared:", testData);

    // Try to save
    const newRecord = new TwitterAuthData(testData);
    const savedRecord = await newRecord.save();

    console.log("✅ Record saved successfully:", savedRecord._id);

    // Verify it exists
    const foundRecord = await TwitterAuthData.findById(savedRecord._id);

    if (foundRecord) {
      console.log("✅ Record verified in database");
    } else {
      console.log("❌ Record not found after save");
    }

    // Count total records
    const totalRecords = await TwitterAuthData.countDocuments({
      orgId,
      organizationGId: organization.g_id,
    });

    console.log("Total records for this org:", totalRecords);

    return NextResponse.json({
      success: true,
      message: "Test save successful",
      data: {
        savedId: savedRecord._id,
        verified: !!foundRecord,
        totalRecords,
        testData: {
          userId: testData.userId,
          orgId: testData.orgId,
          username: testData.username,
          twitterUserId: testData.twitterUserId,
        },
      },
    });
  } catch (error: any) {
    console.error("❌ Test save failed:", error);
    return NextResponse.json(
      {
        error: "Test save failed",
        details: error.message,
        stack: error.stack,
      },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Get organization
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Get all records for this org
    const records = await TwitterAuthData.find({
      orgId,
      organizationGId: organization.g_id,
    }).select({
      username: 1,
      twitterUserId: 1,
      authorId: 1,
      isActive: 1,
      created_at: 1,
    });

    // Get collection stats
    const totalRecords = await TwitterAuthData.countDocuments();
    const orgRecords = records.length;

    return NextResponse.json({
      success: true,
      data: {
        organizationRecords: records,
        stats: {
          totalInDatabase: totalRecords,
          forThisOrg: orgRecords,
          orgId,
          organizationGId: organization.g_id,
        },
      },
    });
  } catch (error: any) {
    console.error("❌ Test get failed:", error);
    return NextResponse.json(
      {
        error: "Test get failed",
        details: error.message,
      },
      { status: 500 }
    );
  }
}
