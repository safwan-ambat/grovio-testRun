/**
 * Utility functions for organization-related operations
 */
import { NextResponse } from "next/server";
import dbConnect from "@/app/database";

/**
 * Get g_id from external org ID by directly querying the database
 * @param externalOrgId - The external organization ID from Clerk
 * @returns The g_id if found, null otherwise
 */
export async function getGIdFromExternalOrgId(externalOrgId: string): Promise<string | null> {
  try {
    await dbConnect();
    
    // Import Organization model to query
    const Organization = (await import("@/app/database/models/Organization")).default;
    
    const orgDoc = await Organization.findOne({
      externalOrgId: externalOrgId,
    });
    
    if (!orgDoc) {
      console.log("Organization not found for externalOrgId:", externalOrgId);
      return null;
    }
    
    console.log("Successfully retrieved g_id:", orgDoc.g_id, "for externalOrgId:", externalOrgId);
    return orgDoc.g_id;
  } catch (error) {
    console.error("Error fetching g_id:", error);
    return null;
  }
}

/**
 * Validates and converts external org ID to g_id
 * @param externalOrgId - The external organization ID from Clerk
 * @param apiName - Name of the API for logging purposes
 * @returns Object with success status and either g_id or error response
 */
export async function validateAndGetGId(
  externalOrgId: string | null | undefined, 
  apiName: string
): Promise<{ success: true; gId: string } | { success: false; response: NextResponse }> {
  if (!externalOrgId) {
    console.log(`${apiName} - No organization ID provided`);
    return {
      success: false,
      response: NextResponse.json({ error: "Organization ID required" }, { status: 400 })
    };
  }

  const gId = await getGIdFromExternalOrgId(externalOrgId);
  
  if (!gId) {
    console.log(`${apiName} - Organization not found for externalOrgId:`, externalOrgId);
    return {
      success: false,
      response: NextResponse.json({ error: "Organization not found" }, { status: 404 })
    };
  }

  return { success: true, gId };
}