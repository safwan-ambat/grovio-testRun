import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const fid = searchParams.get("fid");
    const limit = searchParams.get("limit") || "25";

    if (!fid) {
      return NextResponse.json(
        { error: "FID is required" },
        { status: 400 }
      );
    }

    console.log("Fetching casts for FID:", fid);

    // Use Neynar REST API directly to fetch user casts
    const neynarUrl = new URL("https://api.neynar.com/v2/farcaster/feed/user/casts");
    neynarUrl.searchParams.set("fid", fid);
    neynarUrl.searchParams.set("limit", limit);
    neynarUrl.searchParams.set("include_replies", "true");

    const response = await fetch(neynarUrl.toString(), {
      method: "GET",
      headers: {
        "x-api-key": process.env.NEYNAR_API_KEY || "NEYNAR_API_DOCS",
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Neynar API error:", response.status, errorText);
      throw new Error(`Neynar API error: ${response.status} - ${errorText}`);
    }

    const data = await response.json();
    console.log("Neynar API response received, casts count:", data.casts?.length || 0);

    if (data && data.casts) {
      const formattedCasts = data.casts.map((cast: any) => ({
        hash: cast.hash,
        text: cast.text || "",
        timestamp: cast.timestamp,
        author: {
          username: cast.author.username,
          display_name: cast.author.display_name,
          fid: cast.author.fid,
        },
        reactions: {
          likes_count: cast.reactions?.likes_count || 0,
          recasts_count: cast.reactions?.recasts_count || 0,
          replies_count: cast.replies?.count || 0,
        },
        embeds: cast.embeds || [],
        parent_hash: cast.parent_hash,
        parent_url: cast.parent_url,
      }));

      return NextResponse.json({
        success: true,
        casts: formattedCasts,
        next_cursor: data.next?.cursor,
      });
    } else {
      return NextResponse.json({
        success: true,
        casts: [],
      });
    }
  } catch (error) {
    console.error("Error fetching casts:", error);
    return NextResponse.json(
      { 
        error: "Failed to fetch casts",
        details: error instanceof Error ? error.message : "Unknown error"
      },
      { status: 500 }
    );
  }
}
