import { NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import { dbConnect } from "@/app/database/connections";
import BrandDocument from "@/app/database/models/BrandDocument";

// Helper function to log document operations
async function logDocumentOperation(
  organization_id: string,
  action: "uploaded" | "deleted",
  previous_state: string | null,
  new_state: string | null,
  userEmail: string
) {
  try {
    const connection = dbConnect;
    const logsCollection = connection.collection("brand_summary_logs");

    const logEntry = {
      tab: "Documents",
      edited_sec: "document",
      action,
      timestamp: new Date(),
      previous_state,
      new_state,
      user: userEmail,
      organization_id,
    };

    await logsCollection.insertOne(logEntry);
    console.log("Document operation logged:", logEntry);
  } catch (error) {
    console.error("Error logging document operation:", error);
    // Don't throw error to avoid blocking the main operation
  }
}

export async function GET(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId } = await auth();
    if (!userId) {
      console.log("Brand Documents API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;
    const categoryFilter = url.searchParams.get("category") || "brand_asset";

    if (!externalOrgId) {
      console.log("Brand Documents API - No organization ID provided");
      return NextResponse.json({ 
        success: false, 
        error: "Organization ID required" 
      }, { status: 400 });
    }

    console.log("Brand Documents API - Looking up g_id for externalOrgId:", externalOrgId);

    // Connect to main database - same pattern as get_gid_using_orgid route
    const connection = dbConnect;
    const organizationsClerkCollection = connection.collection("organizations_clerk");
    
    const orgDoc = await organizationsClerkCollection.findOne({
      externalOrgId: externalOrgId,
    });
    
    if (!orgDoc) {
      console.log("Brand Documents API - Organization not found for externalOrgId:", externalOrgId);
      return NextResponse.json({ 
        success: false, 
        error: "Organization not found" 
      }, { status: 404 });
    }
    
    const organization_id = orgDoc.g_id;
    console.log("Brand Documents API - Found organization with g_id:", organization_id);

    const brandDocumentsCollection = connection.collection("brand_documents");

    // Find documents for the specific organization and category
    const documents = await brandDocumentsCollection
      .find({
        organization_id: organization_id,
        category: categoryFilter,
      })
      .toArray();

    console.log(
      "Brand Documents API - Found documents:",
      documents.length,
      "for category:",
      categoryFilter
    );

    // Transform documents to match frontend interface
    const transformedDocuments = documents.map((doc) => ({
      id: doc._id.toString(),
      name: doc.metadata?.original_name || doc.content || "Unknown Document",
      content: doc.content || "",
      type: doc.metadata?.content_type || "application/octet-stream",
      size: doc.metadata?.size || 0,
      uploadDate: doc.updated_at || doc.created_at || new Date(),
      s3Url: doc.metadata?.s3_url || doc.source || "",
      category: doc.category || "brand_asset",
      contentType: doc.metadata?.content_type || "application/octet-stream",
    }));

    return NextResponse.json({
      success: true,
      data: transformedDocuments,
    });

  } catch (error) {
    console.error("Brand Documents API - Error:", error);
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

export async function POST(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId, sessionClaims } = await auth();
    if (!userId) {
      console.log("Brand Documents API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    if (!externalOrgId) {
      console.log("Brand Documents API - No organization ID provided");
      return NextResponse.json({ 
        success: false, 
        error: "Organization ID required" 
      }, { status: 400 });
    }

    console.log("Brand Documents API - Looking up g_id for externalOrgId:", externalOrgId);

    // Connect to main database - same pattern as get_gid_using_orgid route
    const connection = dbConnect;
    const organizationsClerkCollection = connection.collection("organizations_clerk");
    
    const orgDoc = await organizationsClerkCollection.findOne({
      externalOrgId: externalOrgId,
    });
    
    if (!orgDoc) {
      console.log("Brand Documents API - Organization not found for externalOrgId:", externalOrgId);
      return NextResponse.json({ 
        success: false, 
        error: "Organization not found" 
      }, { status: 404 });
    }
    
    const organization_id = orgDoc.g_id;
    console.log("Brand Documents API - Found organization with g_id:", organization_id);

    const body = await request.json();
    const { documents, user_email } = body;

    if (!documents || !Array.isArray(documents)) {
      return NextResponse.json(
        { error: "Invalid request body. 'documents' array is required." },
        { status: 400 }
      );
    }

    console.log("Brand Documents API - Saving documents for organization:", organization_id);

    const brandDocumentsCollection = connection.collection("brand_documents");

    // Get user email
    const userEmail = user_email || sessionClaims?.email || "unknown";

    // Save documents to database
    const savedDocuments = [];
    for (const doc of documents) {
      const brandDocument = new BrandDocument({
        source: doc.source,
        source_type: doc.source_type,
        category: doc.category,
        content: doc.content,
        organization_id: organization_id,
        metadata: doc.metadata,
      });

      const savedDoc = await brandDocument.save();
      savedDocuments.push(savedDoc);

      // Log the document addition
      const documentName = doc.metadata?.original_name || doc.content || "Unknown Document";
      await logDocumentOperation(
        organization_id,
        "uploaded",
        null,
        documentName,
        userEmail
      );
    }

    console.log("Brand Documents API - Saved documents:", savedDocuments.length);

    return NextResponse.json({
      success: true,
      message: `${savedDocuments.length} document(s) saved successfully`,
      data: savedDocuments,
    });

  } catch (error) {
    console.error("Brand Documents API - Error:", error);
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

export async function DELETE(request: Request) {
  try {
    // Authenticate user
    const { userId, orgId, sessionClaims } = await auth();
    if (!userId) {
      console.log("Brand Documents API - Unauthorized access");
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const url = new URL(request.url);
    const externalOrgId = url.searchParams.get("organization_id") || orgId;

    if (!externalOrgId) {
      console.log("Brand Documents API - No organization ID provided");
      return NextResponse.json({ 
        success: false, 
        error: "Organization ID required" 
      }, { status: 400 });
    }

    console.log("Brand Documents API - Looking up g_id for externalOrgId:", externalOrgId);

    // Connect to main database - same pattern as get_gid_using_orgid route
    const connection = dbConnect;
    const organizationsClerkCollection = connection.collection("organizations_clerk");
    
    const orgDoc = await organizationsClerkCollection.findOne({
      externalOrgId: externalOrgId,
    });
    
    if (!orgDoc) {
      console.log("Brand Documents API - Organization not found for externalOrgId:", externalOrgId);
      return NextResponse.json({ 
        success: false, 
        error: "Organization not found" 
      }, { status: 404 });
    }
    
    const organization_id = orgDoc.g_id;
    console.log("Brand Documents API - Found organization with g_id:", organization_id);

    const body = await request.json();
    const { documentId, user_email } = body;

    if (!documentId) {
      return NextResponse.json(
        { error: "Document ID is required." },
        { status: 400 }
      );
    }

    console.log("Brand Documents API - Deleting document:", documentId);

    const brandDocumentsCollection = connection.collection("brand_documents");

    // Get user email
    const userEmail = user_email || sessionClaims?.email || "unknown";

    // Find the document before deleting to get its name for logging
    const documentToDelete = await BrandDocument.findOne({
      _id: documentId,
      organization_id: organization_id,
    });

    if (!documentToDelete) {
      return NextResponse.json(
        { error: "Document not found or unauthorized" },
        { status: 404 }
      );
    }

    // Delete document from database
    const result = await BrandDocument.findOneAndDelete({
      _id: documentId,
      organization_id: organization_id,
    });

    if (!result) {
      return NextResponse.json(
        { error: "Document not found or unauthorized" },
        { status: 404 }
      );
    }

    // Log the document deletion
    const documentName = documentToDelete.metadata?.original_name || documentToDelete.content || "Unknown Document";
    await logDocumentOperation(
      organization_id,
      "deleted",
      documentName,
      null,
      userEmail
    );

    console.log("Brand Documents API - Document deleted successfully");

    return NextResponse.json({
      success: true,
      message: "Document deleted successfully",
    });

  } catch (error) {
    console.error("Brand Documents API - Error:", error);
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