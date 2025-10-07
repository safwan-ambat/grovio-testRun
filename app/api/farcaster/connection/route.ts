import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";
import Organization from "@/app/database/models/Organization";
import FarcasterConnection from "@/app/database/models/FarcasterConnection";
import { getGIdFromExternalOrgId } from "@/app/utils/organization";

// GET - Check if organization has existing Farcaster connection
export async function GET(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find organization by external org ID and get g_id
    const g_id = await getGIdFromExternalOrgId(orgId);
    if (!g_id) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Check if Farcaster connection exists for this organization using g_id
    const connection = await FarcasterConnection.findOne({ 
      orgId: g_id,
      isActive: true 
    });

    if (connection) {
      return NextResponse.json({
        success: true,
        hasConnection: true,
        connection: {
          fid: connection.fid,
          username: connection.username,
          displayName: connection.displayName,
          bio: connection.bio,
          pfpUrl: connection.pfpUrl,
          followerCount: connection.followerCount,
          followingCount: connection.followingCount,
          verifiedAddresses: connection.verifiedAddresses,
        },
      });
    } else {
      return NextResponse.json({
        success: true,
        hasConnection: false,
      });
    }
  } catch (error) {
    console.error("Error checking Farcaster connection:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// POST - Save new Farcaster connection
export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await request.json();
    const {
      fid,
      username,
      displayName,
      bio,
      pfpUrl,
      custodyAddress,
      verifiedAddresses,
      followerCount,
      followingCount,
    } = body;

    if (!fid || !username) {
      return NextResponse.json(
        { error: "FID and username are required" },
        { status: 400 }
      );
    }

    // Find organization by external org ID and get g_id
    const g_id = await getGIdFromExternalOrgId(orgId);
    if (!g_id) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Check if connection already exists using g_id
    const existingConnection = await FarcasterConnection.findOne({ 
      orgId: g_id 
    });

    if (existingConnection) {
      // Update existing connection
      existingConnection.fid = fid;
      existingConnection.username = username;
      existingConnection.displayName = displayName || "";
      existingConnection.bio = bio || "";
      existingConnection.pfpUrl = pfpUrl || "";
      existingConnection.custodyAddress = custodyAddress || "";
      existingConnection.verifiedAddresses = verifiedAddresses || { ethAddresses: [], solAddresses: [] };
      existingConnection.followerCount = followerCount || 0;
      existingConnection.followingCount = followingCount || 0;
      existingConnection.isActive = true;

      await existingConnection.save();

      console.log("Updated Farcaster connection for g_id:", g_id, "FID:", fid);

      return NextResponse.json({
        success: true,
        message: "Farcaster connection updated successfully",
        connection: existingConnection,
      });
    } else {
      // Create new connection using g_id
      const newConnection = new FarcasterConnection({
        orgId: g_id,
        fid,
        username,
        displayName: displayName || "",
        bio: bio || "",
        pfpUrl: pfpUrl || "",
        custodyAddress: custodyAddress || "",
        verifiedAddresses: verifiedAddresses || { ethAddresses: [], solAddresses: [] },
        followerCount: followerCount || 0,
        followingCount: followingCount || 0,
        isActive: true,
      });

      await newConnection.save();

      console.log("Created new Farcaster connection for g_id:", g_id, "FID:", fid);

      return NextResponse.json({
        success: true,
        message: "Farcaster connection saved successfully",
        connection: newConnection,
      });
    }
  } catch (error) {
    console.error("Error saving Farcaster connection:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

// DELETE - Remove Farcaster connection
export async function DELETE(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();

    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Find organization by external org ID and get g_id
    const g_id = await getGIdFromExternalOrgId(orgId);
    if (!g_id) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    // Find and deactivate the connection using g_id
    const connection = await FarcasterConnection.findOne({ orgId: g_id });
    
    if (connection) {
      connection.isActive = false;
      await connection.save();

      return NextResponse.json({
        success: true,
        message: "Farcaster connection removed successfully",
      });
    } else {
      return NextResponse.json(
        { error: "No Farcaster connection found" },
        { status: 404 }
      );
    }
  } catch (error) {
    console.error("Error removing Farcaster connection:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
