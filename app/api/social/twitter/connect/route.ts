import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/app/database";
import Social from "@/app/database/models/Social";
import Organization from "@/app/database/models/Organization";
import { auth } from "@clerk/nextjs/server";

interface TwitterUserCreateBody {
  username: string;
  tweet_refresh_rate_in_minutes?: number;
  user_data_refresh_rate_in_minutes?: number;
}

interface TwitterBotApiResponse {
  success: boolean;
  message: string;
  data?: {
    username: string;
    author_id: string;
    name?: string;
    description?: string;
    location?: string;
    followers_count?: number;
    following_count?: number;
    verified?: boolean;
    verified_type?: string | null;
    verified_followers_count?: number | null;
    status_count?: number;
    like_count?: number | null;
    fetch_frequency_in_minutes?: number;
    tweet_refresh_rate_in_minutes?: number;
    user_data_refresh_rate_in_minutes?: number;
  };
}

export async function POST(request: NextRequest) {
  try {
    const { userId, orgId } = await auth();
    if (!userId || !orgId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    // Resolve organization g_id
    const organization = await Organization.findOne({ externalOrgId: orgId });
    if (!organization) {
      return NextResponse.json(
        { error: "Organization not found" },
        { status: 404 }
      );
    }

    let body: TwitterUserCreateBody;
    try {
      body = (await request.json()) as TwitterUserCreateBody;
    } catch (e) {
      return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
    }

    if (!body?.username || typeof body.username !== "string") {
      return NextResponse.json(
        { error: "'username' is required" },
        { status: 400 }
      );
    }

    // Call external Twitter bot API
    const externalResponse = await fetch(
      `${process.env.NEXT_PUBLIC_TWITTER_BOT_URL}/users`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          username: body.username,
          tweet_refresh_rate_in_minutes:
            body.tweet_refresh_rate_in_minutes ?? 1,
          user_data_refresh_rate_in_minutes:
            body.user_data_refresh_rate_in_minutes ?? 30,
        }),
      }
    );

    if (!externalResponse.ok) {
      const text = await externalResponse.text();
      return NextResponse.json(
        { error: "Failed to call Twitter bot API", details: text },
        { status: 502 }
      );
    }

    const apiJson = (await externalResponse.json()) as TwitterBotApiResponse;
    if (!apiJson.success || !apiJson.data?.author_id) {
      return NextResponse.json(
        { error: "Unexpected Twitter bot API response", details: apiJson },
        { status: 502 }
      );
    }

    const username = apiJson.data.username;
    const authorId = apiJson.data.author_id;

    // Upsert social entry for platform "twitter" using X### sequence
    let social = await Social.findOne({ orgId: organization.g_id });

    if (!social) {
      social = await Social.create({ orgId: organization.g_id, social_id: [] });
    }

    // If already exists for same author_id, set active and update server_name
    const existingIndex = (social.social_id as any[]).findIndex(
      (entry: any) =>
        entry.platform?.toLowerCase() === "twitter" &&
        entry.server_id === authorId
    );

    if (existingIndex !== -1) {
      // Existing entry for this author_id: just activate and update name
      social.social_id[existingIndex].server_name = username;
      social.social_id[existingIndex].active = true;
      social.markModified("social_id");
      await social.save();
    } else {
      // No entry for this author_id. Reuse an existing Twitter entry if present
      const twitterIndices: number[] = (social.social_id as any[])
        .map((entry: any, idx: number) => ({ entry, idx }))
        .filter(({ entry }) => (entry.platform || "").toLowerCase() === "twitter")
        .map(({ idx }) => idx);

      if (twitterIndices.length > 0) {
        // Prefer an inactive twitter entry to update in place; otherwise the first one
        const inactiveIndex = twitterIndices.find(
          (idx) => social.social_id[idx]?.active === false
        );
        const targetIndex = inactiveIndex !== undefined ? inactiveIndex : twitterIndices[0];

        social.social_id[targetIndex].server_id = authorId;
        social.social_id[targetIndex].server_name = username;
        social.social_id[targetIndex].active = true;
        social.markModified("social_id");
        await social.save();
      } else {
        // No twitter entries at all; create the first one with next X### id
        let nextNumber = 1;
        const xIds = (social.social_id as any[])
          .filter(
            (obj: any) => obj.platform_id && /^X\d{3}$/.test(obj.platform_id)
          )
          .map((obj: any) => parseInt(String(obj.platform_id).slice(1), 10))
          .filter((n: number) => Number.isFinite(n));
        if (xIds.length > 0) {
          nextNumber = Math.max(...xIds) + 1;
        }

        const platformId = `X${String(nextNumber).padStart(3, "0")}`;

        social.social_id.push({
          platform_id: platformId,
          server_id: authorId,
          server_name: username,
          platform: "twitter",
          active: true,
        });
        await social.save();
      }
    }

    return NextResponse.json({
      success: true,
      message: `User @${username} connected to socials with platform 'twitter'.`,
      data: {
        username,
        author_id: authorId,
      },
    });
  } catch (error: any) {
    console.error("[twitter/connect] error:", error);
    return NextResponse.json(
      { error: error?.message || "Internal Server Error" },
      { status: 500 }
    );
  }
}
