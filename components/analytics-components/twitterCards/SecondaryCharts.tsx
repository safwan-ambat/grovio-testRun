/* eslint-disable */
import { HelpCircle } from "lucide-react";

interface SecondaryChartsProps {
  data: any;
  dateRange: string;
}

// Generate empty data with proper date format for current date range
const generateEmptyData = (dateRange: string, days: number = 7) => {
  const dates = [];
  const today = new Date();

  for (let i = days - 1; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(today.getDate() - i);
    dates.push({
      date: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      value: 0,
      posts: 0,
      replies: 0,
    });
  }
  return dates;
};

export const SecondaryCharts: React.FC<SecondaryChartsProps> = ({
  data,
  dateRange,
}) => {
  // Only use API data; do not synthesize fallback bars
  const followsData = Array.isArray(data?.chartData?.followsData)
    ? data.chartData.followsData
    : [];
  const postsRepliesData = Array.isArray(data?.chartData?.postsRepliesData)
    ? data.chartData.postsRepliesData
    : [];

  // Lock charts to the most recent 7 days
  const followsDataLimited = Array.isArray(followsData)
    ? followsData.slice(-7)
    : followsData;
  const postsRepliesDataLimited = Array.isArray(postsRepliesData)
    ? postsRepliesData.slice(-7)
    : postsRepliesData;

  // Compute dynamic domain with padding and support negative deltas
  const rawValues = followsDataLimited.map((d: any) => Number(d.value) || 0);
  const minFollowsRaw = rawValues.length ? Math.min(...rawValues) : 0;
  const maxFollowsRaw = rawValues.length ? Math.max(...rawValues) : 0;
  const domainPadding = Math.max(
    1,
    Math.round((maxFollowsRaw - minFollowsRaw) * 0.1)
  );
  const minFollows = minFollowsRaw - domainPadding;
  const maxFollows = Math.max(1, maxFollowsRaw + domainPadding);

  const formatCompact = (n: number) =>
    new Intl.NumberFormat("en-US", { notation: "compact" }).format(n);
  const formatFull = (n: number) =>
    new Intl.NumberFormat("en-US").format(Math.round(n));
  const formatTick = (n: number) => formatCompact(n);

  const formatXAxisDate = (raw: string) => {
    // Try ISO first
    const d = new Date(raw);
    if (!isNaN(d.getTime())) {
      return d.toLocaleDateString("en-US", {
        month: "short",
        day: "2-digit",
      });
    }
    // Try formats like "Sep 05" or already short
    const parts = raw.split(" ");
    if (parts.length >= 2) return `${parts[0]} ${parts[1]}`;
    return raw;
  };
  const maxPosts =
    postsRepliesDataLimited.length > 0
      ? Math.max(
          ...postsRepliesDataLimited.map((d: any) =>
            Math.max(d.posts, d.replies)
          ),
          1
        )
      : 1;
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Follows over time */}
      <div className="p-5 rounded-lg border border-zinc-800/80 bg-zinc-900/30">
        <div className="flex items-center justify-between mb-5">
          <h3 className="text-base font-medium text-white">
            Follows over time
          </h3>
          <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
        </div>

        <div className="h-48 flex">
          {/* Y-axis labels */}
          <div className="flex flex-col justify-between text-right pr-2 pt-2 pb-0 h-40">
            <span className="text-[9px] text-muted-foreground">
              {formatTick(maxFollows)}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {formatTick(
                Math.round(minFollows + (maxFollows - minFollows) * 0.75)
              )}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {formatTick(
                Math.round(minFollows + (maxFollows - minFollows) * 0.5)
              )}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {formatTick(
                Math.round(minFollows + (maxFollows - minFollows) * 0.25)
              )}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {formatTick(minFollows)}
            </span>
          </div>

          {/* Chart area with grid lines */}
          <div className="flex-1 relative">
            {/* Horizontal grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between h-40">
              {[0, 1, 2, 3, 4].map((line) => (
                <div key={line} className="w-full h-px bg-zinc-800/30" />
              ))}
            </div>

            {/* Bars */}
            {followsDataLimited.length === 0 ? (
              <div className="flex items-center justify-center w-full text-xs text-muted-foreground">
                No follow data available
              </div>
            ) : (
              <div className="flex items-end justify-between px-2 relative z-10 h-40">
                {followsDataLimited.map((d: any) => {
                  const val = Number(d.value) || 0;
                  const height =
                    maxFollows === minFollows
                      ? 2
                      : Math.max(
                          ((val - minFollows) / (maxFollows - minFollows)) *
                            160,
                          4
                        );
                  return (
                    <div key={d.date} className="flex flex-col items-center">
                      <div className="mb-1 flex items-end relative group h-40">
                        {/* eslint-disable-next-line */}
                        <div
                          className="rounded-t-xs transition-all duration-300"
                          style={{
                            width: "24px",
                            height: `${val === 0 ? 2 : height}px`,
                            backgroundColor: "#372B84",
                          }}
                        />
                        {/* Tooltip on hover */}
                        <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-zinc-700 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                          {formatFull(val)} follows
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* X-axis */}
        <div className="mt-0 pl-10 pr-2">
          <div className="w-full h-px bg-zinc-800/30 mb-1" />
          <div className="flex justify-between px-2">
            {followsDataLimited.map((d: any) => (
              <span
                key={`x-${d.date}`}
                className="text-[10px] text-muted-foreground"
              >
                {formatXAxisDate(d.date)}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 text-center">
          <div className="text-xs text-muted-foreground">
            {rawValues.length === 0
              ? "No follow data available"
              : (() => {
                  const peakVal = Math.max(...rawValues);
                  const peakDay = followsDataLimited.find(
                    (d: any) => Number(d.value) === peakVal
                  )?.date;
                  const lastVal = rawValues[rawValues.length - 1] || 0;
                  const prevVal =
                    rawValues.length > 1 ? rawValues[rawValues.length - 2] : 0;
                  const diff = lastVal - prevVal;
                  const diffStr = `${diff >= 0 ? "+" : ""}${formatCompact(
                    diff
                  )}`;
                  return `Peak: ${formatCompact(peakVal)} on ${
                    peakDay || "N/A"
                  } · Last change: ${diffStr}`;
                })()}
          </div>
        </div>
      </div>

      {/* Posts & Replies */}
      <div className="p-5 rounded-lg border border-zinc-800/80 bg-zinc-900/30">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-[#4B3CB2] rounded-sm"></div>
              <span className="text-xs ">Posts</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-2.5 h-2.5 bg-[#AFA6F0] rounded-sm"></div>
              <span className="text-xs text-white">Replies</span>
            </div>
          </div>
          <HelpCircle className="h-3.5 w-3.5 text-muted-foreground" />
        </div>

        <div className="h-48 flex">
          {/* Y-axis labels */}
          <div className="flex flex-col justify-between text-right pr-2 pt-2 pb-0 h-40">
            <span className="text-[9px] text-muted-foreground">{maxPosts}</span>
            <span className="text-[9px] text-muted-foreground">
              {Math.round(maxPosts * 0.75)}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {Math.round(maxPosts * 0.5)}
            </span>
            <span className="text-[9px] text-muted-foreground">
              {Math.round(maxPosts * 0.25)}
            </span>
            <span className="text-[9px] text-muted-foreground">0</span>
          </div>

          {/* Chart area with grid lines */}
          <div className="flex-1 relative">
            {/* Horizontal grid lines */}
            <div className="absolute inset-0 flex flex-col justify-between h-40">
              {[0, 1, 2, 3, 4].map((line) => (
                <div key={line} className="w-full h-px bg-zinc-800/30" />
              ))}
            </div>

            {/* Bars */}
            {postsRepliesDataLimited.length === 0 ? (
              <div className="flex items-center justify-center w-full text-xs text-muted-foreground">
                No posts/replies data available
              </div>
            ) : (
              <div className="flex items-end justify-between px-2 relative z-10 h-40">
                {postsRepliesDataLimited.map((d: any) => (
                  <div key={d.date} className="flex flex-col items-center">
                    <div className="mb-1 flex items-end gap-0.5 relative group h-40">
                      {/* eslint-disable-next-line */}
                      <div
                        className="bg-[#372B84] rounded-t-xs transition-all duration-300"
                        style={{
                          width: "11px",
                          height: `${
                            d.posts === 0
                              ? 2
                              : Math.max((d.posts / maxPosts) * 160, 4)
                          }px`,
                        }}
                      />
                      {/* eslint-disable-next-line */}
                      <div
                        className="bg-[#7E6FDB] rounded-t-xs transition-all duration-300"
                        style={{
                          width: "11px",
                          height: `${
                            d.replies === 0
                              ? 2
                              : Math.max((d.replies / maxPosts) * 160, 4)
                          }px`,
                        }}
                      />
                      {/* Tooltip on hover */}
                      <div className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-zinc-700 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap">
                        {d.posts}p / {d.replies}r
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* X-axis */}
        <div className="mt-0 pl-10 pr-2">
          <div className="w-full h-px bg-zinc-800/30 mb-1" />
          <div className="flex justify-between px-2">
            {postsRepliesDataLimited.map((d: any) => (
              <span
                key={`px-${d.date}`}
                className="text-[10px] text-muted-foreground"
              >
                {formatXAxisDate(d.date)}
              </span>
            ))}
          </div>
        </div>

        <div className="mt-4 text-center">
          <div className="text-xs text-muted-foreground">
            {maxPosts === 1
              ? "No posts/replies data available"
              : `Peak: ${maxPosts} posts on ${
                  postsRepliesDataLimited.find(
                    (d: any) => Math.max(d.posts, d.replies) === maxPosts
                  )?.date || "N/A"
                }`}
          </div>
        </div>
      </div>
    </div>
  );
};
