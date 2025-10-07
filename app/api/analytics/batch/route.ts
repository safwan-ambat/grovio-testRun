import { NextRequest, NextResponse } from "next/server";
import { auth } from "@clerk/nextjs/server";

type Timeframe = "1d" | "7d" | "30d" | "90d";

type DiscordPlatformInput = {
  platform: "discord";
  server_id: string;
  include_ai_map?: Partial<Record<Timeframe, boolean>>;
};

type TelegramPlatformInput = {
  platform: "telegram";
  chat_id: string;
};

type PlatformInput = DiscordPlatformInput | TelegramPlatformInput;

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = (await req.json()) as {
      platforms: PlatformInput[];
      timeframes: Timeframe[];
      force_refresh?: boolean;
    };

    const {
      platforms = [],
      timeframes = [],
      force_refresh = false,
    } = body || {};

    if (platforms.length === 0 || timeframes.length === 0) {
      return NextResponse.json(
        { error: "platforms and timeframes are required" },
        { status: 400 }
      );
    }

    const origin = req.nextUrl.origin;
    const cookie = req.headers.get("cookie") || "";

    // Build all tasks
    const tasks: Array<Promise<any>> = [];

    for (const p of platforms) {
      for (const tf of timeframes) {
        if (p.platform === "discord") {
          const include_ai_map = p.include_ai_map || {};
          // Default to including AI metrics for all timeframes so cache matches UI expectations
          const include_ai = include_ai_map[tf] ?? true;
          const task = (async () => {
            const start = Date.now();
            const res = await fetch(`${origin}/api/analytics/parallel`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                // forward cookies for auth/session
                cookie,
              },
              body: JSON.stringify({
                server_id: p.server_id,
                include_ai_metrics: include_ai,
                date_range: tf,
                platform: "discord",
                force_refresh,
              }),
            });
            const timing = (Date.now() - start) / 1000;
            if (!res.ok) {
              const text = await res.text();
              return {
                platform: "discord",
                timeframe: tf,
                status: "error",
                error: `HTTP ${res.status}: ${text.substring(0, 180)}`,
                timing,
              };
            }
            const json = await res.json();
            return {
              platform: "discord",
              timeframe: tf,
              status: json.cached ? "hit" : "refreshed",
              timing,
              cached: !!json.cached,
            };
          })();
          tasks.push(task);
        } else if (p.platform === "telegram") {
          const task = (async () => {
            const start = Date.now();
            const res = await fetch(`${origin}/api/analytics/telegram`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                cookie,
              },
              body: JSON.stringify({
                chat_id: p.chat_id,
                date_range: tf,
                force_refresh,
              }),
            });
            const timing = (Date.now() - start) / 1000;
            if (!res.ok) {
              const text = await res.text();
              return {
                platform: "telegram",
                timeframe: tf,
                status: "error",
                error: `HTTP ${res.status}: ${text.substring(0, 180)}`,
                timing,
              };
            }
            const json = await res.json();
            return {
              platform: "telegram",
              timeframe: tf,
              status: json.cached ? "hit" : "refreshed",
              timing,
              cached: !!json.cached,
            };
          })();
          tasks.push(task);
        }
      }
    }

    const startedAt = Date.now();
    const settled = await Promise.allSettled(tasks);
    const total_time = (Date.now() - startedAt) / 1000;

    const results: Record<string, Record<string, any>> = {};
    const errors: Array<{
      platform: string;
      timeframe: string;
      error: string;
    }> = [];

    settled.forEach((r) => {
      if (r.status === "fulfilled") {
        const v = r.value as {
          platform: string;
          timeframe: string;
          status: string;
          timing: number;
          cached?: boolean;
          error?: string;
        };
        results[v.platform] = results[v.platform] || {};
        results[v.platform][v.timeframe] = {
          status: v.status,
          cached: v.cached ?? false,
          timing: v.timing,
        };
        if (v.status === "error" && v.error) {
          errors.push({
            platform: v.platform,
            timeframe: v.timeframe,
            error: v.error,
          });
        }
      } else {
        // unknown rejection
        errors.push({
          platform: "unknown",
          timeframe: "unknown",
          error: String(r.reason),
        });
      }
    });

    return NextResponse.json({
      success: true,
      total_time,
      results,
      errors: errors.length ? errors : undefined,
    });
  } catch (error) {
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 }
    );
  }
}
