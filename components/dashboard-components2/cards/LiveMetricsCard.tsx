"use client";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
  CartesianGrid, // ✅ Add this
} from "recharts";

import { Users, ArrowRight, TrendingUp } from "lucide-react";

interface LiveMetricsCardProps {
  onOpenModal: () => void;
}

const LiveMetricsCard = ({ onOpenModal }: LiveMetricsCardProps) => {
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
    <div className="col-span-5 bg-card border border-border rounded-2xl p-5 shadow-sm hover:shadow-lg hover:scale-[1.01] transition-all duration-300">
      {/* Header */}
      <div className="flex items-start justify-between mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-primary" />
          </div>
          <div>
            <h3 className="text-lg font-semibold text-foreground">Live Metrics</h3>
            <p className="text-xs text-muted-foreground">Member Growth Trend</p>
          </div>
        </div>

        <button
          onClick={onOpenModal}
          className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
        >
          Details <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Content Layout */}
      <div className="flex flex-col lg:flex-row gap-5 items-end">
        {/* Chart Section */}
        <div className="flex-1">
          <div className="text-sm font-medium text-muted-foreground mb-3">
            Last 7 Days
          </div>

          <div className="h-80 rounded-xl transition-colors flex items-end">
  <ResponsiveContainer width="100%" height="100%">
    <AreaChart
      data={data}
      margin={{ top: 0, right: 0, left: 0, bottom: 0 }}
    >
      <defs>
        <linearGradient id="colorMembers" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#4B32C6" stopOpacity={0.3} />
          <stop offset="100%" stopColor="#4B32C6" stopOpacity={0} />
        </linearGradient>
      </defs>

      {/* ✅ Add subtle grid */}
      <CartesianGrid stroke="#2d2f2f" strokeDasharray="3 3" vertical={false} />

      <YAxis
        axisLine={false}
        tickLine={false}
        tick={{ fontSize: 10, fill: "#9ca3af" }}
        width={30}
        domain={[0, 'dataMax + 10']}
      />

      <XAxis
        dataKey="day"
        tick={{ fontSize: 10, fill: "#9ca3af" }}
        axisLine={false}
        tickLine={false}
      />

      <Tooltip
        contentStyle={{
          backgroundColor: "#1f1f1f",
          borderRadius: "8px",
          border: "1px solid #2d2f2f",
          padding: "6px 8px",
        }}
        labelStyle={{ color: "#a1a1aa" }}
        cursor={{ stroke: "#4B32C6", strokeDasharray: 3 }}
      />

      <Area
        type="monotone"
        dataKey="members"
        stroke="#4B32C6"
        strokeWidth={2}
        fillOpacity={1}
        fill="url(#colorMembers)"
      />
    </AreaChart>
  </ResponsiveContainer>
</div>


        </div>

        {/* Stats Panel */}
        <div className="w-full lg:w-40 flex flex-col gap-3">
          {/* New Members */}
          <div className="p-4 bg-accent/40 rounded-xl border border-border hover:border-primary/40 transition-colors shadow-sm hover:shadow-md">
            <div className="mb-3">
              <Users className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-3xl font-bold text-foreground mb-1">+47</div>
            <div className="text-xs text-muted-foreground mb-2">
              New Members
            </div>
            <div className="flex items-center gap-1 text-xs text-ggreen font-medium">
              <TrendingUp className="w-3 h-3" />
              <span>+12%</span>
            </div>
          </div>

          {/* Daily Average */}
          <div className="p-4 bg-accent/40 rounded-xl border border-border hover:border-primary/40 transition-colors shadow-sm hover:shadow-md">
            <div className="mb-3">
              <TrendingUp className="w-4 h-4 text-muted-foreground" />
            </div>
            <div className="text-3xl font-bold text-foreground mb-1">39</div>
            <div className="text-xs text-muted-foreground mb-2">
              Avg per Day
            </div>
            <div className="text-[10px] text-muted-foreground">
              7-day average
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LiveMetricsCard;
