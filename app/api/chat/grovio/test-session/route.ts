import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import ChatSession from "@/app/database/models/ChatSession";
import ChatMessage from "@/app/database/models/ChatMessage";
import dbConnect from "@/app/database";

export async function GET(request: NextRequest) {
  try {
    console.log("🧪 Test session endpoint called");

    // Get the current user from Clerk
    const { userId, orgId } = await auth();
    console.log("Auth result:", { userId, orgId });

    if (!userId) {
      return NextResponse.json(
        {
          success: false,
          error: "Unauthorized",
          step: "auth",
        },
        { status: 401 }
      );
    }

    console.log("📊 Connecting to database...");
    await dbConnect();
    console.log("✅ Database connected");

    // Find organization by external org ID to get their g_id
    console.log("🏢 Looking for organization with orgId:", orgId);
    const organization = await Organization.findOne({ externalOrgId: orgId });
    console.log("Organization found:", organization ? "✅" : "❌");

    if (!organization || !organization.g_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Organization not found or G_ID not available",
          step: "organization",
          orgId,
        },
        { status: 404 }
      );
    }

    console.log("✅ Organization G_ID:", organization.g_id);

    // Test session count
    const sessionCount = await ChatSession.countDocuments({
      g_id: organization.g_id,
    });
    console.log("📚 Session count for user:", sessionCount);

    // Test message count
    const messageCount = await ChatMessage.countDocuments({
      g_id: organization.g_id,
    });
    console.log("💬 Message count for user:", messageCount);

    return NextResponse.json({
      success: true,
      test_results: {
        auth: "✅ OK",
        database: "✅ Connected",
        organization: "✅ Found",
        g_id: organization.g_id,
        session_count: sessionCount,
        message_count: messageCount,
        models_loaded: {
          ChatSession: !!ChatSession,
          ChatMessage: !!ChatMessage,
          Organization: !!Organization,
        },
      },
    });
  } catch (error) {
    console.error("❌ Test endpoint error:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Test failed",
        details: (error as Error).message,
        stack: (error as Error).stack,
      },
      { status: 500 }
    );
  }
}
