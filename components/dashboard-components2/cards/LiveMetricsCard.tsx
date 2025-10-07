import { LineChart, Line, XAxis,YAxis, Tooltip, ResponsiveContainer, Area, AreaChart } from "recharts";
import { Users, ArrowRight, TrendingUp } from "lucide-react";

const LiveMetricsCard = ({ onOpenModal }: { onOpenModal: () => void }) => {
  const data = [
    { day: "Mon", members: 32 },
    { day: "Tue", members: 38 },
    { day: "Wed", members: 35 },
    { day: "Thu", members: 42 },
    { day: "Fri", members: 39 },
    { day: "Sat", members: 45 },
    { day: "Sun", members: 47 },
  ];

  return (
    <div className="bg-card border border-border rounded-xl p-6 shadow-sm hover:shadow-md transition-all">
      <div className="flex items-start justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-accent">
            <TrendingUp className="w-5 h-5 text-foreground" />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Live Metrics</h3>
            <p className="text-xs text-muted-foreground">Member Growth Trend</p>
          </div>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs text-primary flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-accent transition"
        >
          Details <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      <div className="flex gap-4">
        <div className="flex-1 space-y-3">
          <div className="text-sm font-medium text-muted-foreground">
            Last 7 Days
          </div>

          <div className="h-72 bg-accent rounded-lg border border-border p-4">
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart data={data}>
      <defs>
        <linearGradient id="colorMembers" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#3b82f6" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#3b82f6" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* ✅ Add YAxis here */}
      <YAxis
        axisLine={false}
        tickLine={false}
        tick={{ fontSize: 10, fill: "#9ca3af" }}
        width={30}
      />

      <XAxis
        dataKey="day"
        tick={{ fontSize: 10, fill: "#9ca3af" }}
        axisLine={false}
        tickLine={false}
      />

      <Tooltip
        contentStyle={{
          backgroundColor: "#18181b",
          borderRadius: "8px",
          border: "none",
        }}
        labelStyle={{ color: "#a1a1aa" }}
      />

      <Area
        type="monotone"
        dataKey="members"
        stroke="#3b82f6"
        strokeWidth={2}
        fillOpacity={1}
        fill="url(#colorMembers)"
      />
    </AreaChart>
  </ResponsiveContainer>
</div>
        </div>

        {/* Stats */}
        <div className="w-36 flex flex-col gap-3">
          <div className="p-4 bg-accent rounded-lg border border-border hover:border-primary/50 transition">
            <div className="mb-3">
              <Users className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-3xl font-bold mb-1">+47</div>
            <div className="text-xs text-muted-foreground mb-2">New Members</div>
            <div className="flex items-center gap-1 text-xs text-primary font-medium">
              <TrendingUp className="w-3 h-3" />
              <span>+12%</span>
            </div>
          </div>
          <div className="p-4 bg-accent rounded-lg border border-border">
            <div className="mb-3">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-3xl font-bold mb-1">39</div>
            <div className="text-xs text-muted-foreground mb-2">Avg per Day</div>
            <div className="text-[10px] text-muted-foreground">7-day average</div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMetricsCard;
