import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";

export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId } = await auth();
    if (!userId) {
      console.log("Get G_ID API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("external_org_id");

    if (!externalOrgId) {
      console.log("Get G_ID API - No external organization ID provided");
      return NextResponse.json({ error: "External organization ID required" }, { status: 400 });
    }

    console.log("Get G_ID API - Looking up g_id for externalOrgId:", externalOrgId);

    // Connect to main database
    const connection = dbConnect;
    const organizationsClerkCollection = connection.collection("organizations_clerk");
    
    const orgDoc = await organizationsClerkCollection.findOne({
      externalOrgId: externalOrgId,
    });
    
    if (!orgDoc) {
      console.log("Get G_ID API - Organization not found for externalOrgId:", externalOrgId);
      return NextResponse.json({ 
        success: false,
        error: "Organization not found" 
      }, { status: 404 });
    }
    
    console.log("Get G_ID API - Found organization with g_id:", orgDoc.g_id);
    
    return NextResponse.json({
      success: true,
      data: {
        g_id: orgDoc.g_id,
        organization_name: orgDoc.organizationName,
        external_org_id: orgDoc.externalOrgId
      }
    });

  } catch (error) {
    console.error("Get G_ID API - Error:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Internal server error",
        message: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}