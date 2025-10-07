import { NextResponse } from "next/server";
import dbConnect from "@/app/database";
import User from "@/app/database/models/User";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const externalUserId = searchParams.get("userId");

    if (!externalUserId) {
      return NextResponse.json(
        { error: "userId is required" },
        { status: 400 }
      );
    }

    // Connect to the database
    await dbConnect();

    // Find user by externalUserId
    const user = await User.findOne({ externalUserId });

    if (!user) {
      console.log("User not found for externalUserId:", externalUserId);
      // Return a default email or the clerk user's email
      return NextResponse.json({ email: null }, { status: 200 });
    }

    return NextResponse.json({ email: user.email }, { status: 200 });
  } catch (error) {
    console.error("Error fetching email:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
