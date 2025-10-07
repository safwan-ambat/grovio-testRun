import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect, ensureConnectionReady } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    const { orgId } = await auth();
    if (!orgId) {
      return NextResponse.json(
        { error: "Organization not authenticated" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const orgIdParam = searchParams.get("orgId");

    if (!orgIdParam) {
      return NextResponse.json(
        { error: "Organization ID parameter is required" },
        { status: 400 }
      );
    }

    // Ensure database connection is ready
    await ensureConnectionReady(dbConnect, 'Social Check API');
    
    // Check if socials exist for this organization
    const socialsCollection = dbConnect.collection('socials');
    const existingSocial = await socialsCollection.findOne({ 
      orgId: orgIdParam 
    });

    return NextResponse.json({
      exists: !!existingSocial,
      orgId: orgIdParam
    });

  } catch (error) {
    console.error("Error checking socials:", error);
    return NextResponse.json(
      { error: "Failed to check socials" },
      { status: 500 }
    );
  }
}
