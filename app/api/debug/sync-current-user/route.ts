import { NextResponse } from "next/server";
import { auth, currentUser } from "@clerk/nextjs/server";
import dbConnect from "@/app/database";
import User from "@/app/database/models/User";

// Simple function to generate a unique gId
function generateGId(): string {
  const timestamp = Date.now().toString(36);
  const randomStr = Math.random().toString(36).substring(2, 15);
  return `g_${timestamp}_${randomStr}`;
}

export async function GET() {
  try {
    // Get the current user from Clerk
    const { userId, orgId } = await auth();
    const user = await currentUser();

    if (!userId || !user) {
      return NextResponse.json({ error: "No user found" }, { status: 401 });
    }

    // Connect to the database
    await dbConnect();

    // Check if user already exists
    let existingUser = await User.findOne({ externalUserId: userId });

    if (existingUser) {
      return NextResponse.json({
        message: "User already exists",
        user: existingUser,
      });
    }

    // Create new user
    const newUser = await User.create({
      externalUserId: userId,
      email: user.primaryEmailAddress?.emailAddress || `${userId}@example.com`,
      gId: generateGId(), // Generate a unique gId
      organizationGId: orgId || null,
      imageUrl: user.imageUrl || null,
      role: "normal_admin",
    });

    return NextResponse.json({
      message: "User created successfully",
      user: newUser,
    });
  } catch (error) {
    console.error("Error syncing user:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}

export async function POST() {
  // Same as GET but forces update
  try {
    const { userId, orgId } = await auth();
    const user = await currentUser();

    if (!userId || !user) {
      return NextResponse.json({ error: "No user found" }, { status: 401 });
    }

    await dbConnect();

    // Update or create user
    const updatedUser = await User.findOneAndUpdate(
      { externalUserId: userId },
      {
        email:
          user.primaryEmailAddress?.emailAddress || `${userId}@example.com`,
        organizationGId: orgId || null,
        imageUrl: user.imageUrl || null,
        ...(orgId && { organizationGId: orgId }),
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
        runValidators: false, // Skip validation to avoid gId required error
      }
    );

    // If it's a new user, we need to set the gId
    if (!updatedUser.gId) {
      updatedUser.gId = generateGId();
      await updatedUser.save();
    }

    return NextResponse.json({
      message: "User synced successfully",
      user: updatedUser,
    });
  } catch (error) {
    console.error("Error syncing user:", error);
    return NextResponse.json(
      {
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
