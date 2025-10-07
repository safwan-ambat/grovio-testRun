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
    await ensureConnectionReady(dbConnect, 'Social Platforms API');
    
    // Get connected platforms from socials collection
    const socialsCollection = dbConnect.collection('socials');
    const existingSocial = await socialsCollection.findOne({ 
      orgId: orgIdParam 
    });

    if (!existingSocial || !existingSocial.social_id || !Array.isArray(existingSocial.social_id)) {
      return NextResponse.json({
        exists: false,
        connectedPlatforms: [],
        orgId: orgIdParam
      });
    }

    // Extract platform names from social_id array
    const connectedPlatforms = existingSocial.social_id
      .filter((social: any) => social.active === true)
      .map((social: any) => social.platform);

    return NextResponse.json({
      exists: true,
      connectedPlatforms: connectedPlatforms,
      orgId: orgIdParam
    });

  } catch (error) {
    console.error("Error getting connected platforms:", error);
    return NextResponse.json(
      { error: "Failed to get connected platforms" },
      { status: 500 }
    );
  }
}
