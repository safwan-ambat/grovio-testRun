"use client";

import { useState } from "react";
import BaseModal from "./BaseModal";
import { TrendingUp, Users, MessageSquare, Activity } from "lucide-react";
import Image from "next/image";
import { ChannelPerformance } from "@/app/(auth)/dashboard2/types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
  Legend,
  BarChart,
  Bar,
} from "recharts";

interface ChannelPerformanceModalProps {
  data: ChannelPerformance[];
  onClose: () => void;
}

const ChannelPerformanceModal = ({ data, onClose }: ChannelPerformanceModalProps) => {
  const [activeTab, setActiveTab] = useState("overview");

  // Map data to static channel display (same as card)
  const channelMapping = [
    { id: "discord", name: "Discord", iconSrc: "/images/socials/discord.svg", data: data[0] },
    { id: "telegram", name: "Telegram", iconSrc: "/images/socials/telegram.svg", data: data[1] },
    { id: "twitter", name: "X (Twitter)", iconSrc: "/images/socials/x.svg", data: data[2] },
    { id: "farcaster", name: "Farcaster", iconSrc: "/images/socials/farcaster.svg", data: data[3] },
  ];

  const tabs = [
    { id: "overview", label: "Overview" },
    ...channelMapping.map(ch => ({ id: ch.id, label: ch.name })),
  ];

  // Get filtered channels based on active tab
  const getFilteredChannels = () => {
    if (activeTab === "overview") return channelMapping;
    return channelMapping.filter(ch => ch.id === activeTab);
  };

  const filteredChannels = getFilteredChannels();

  // Calculate overview stats from all 4 channels
  const validChannels = channelMapping.filter(ch => ch.data);
  const totalMembers = validChannels.reduce((sum, ch) => sum + ch.data.metrics.activeUsers, 0);
  const todaysGrowth = validChannels.reduce((sum, ch) => {
    const growth = Math.round((ch.data.metrics.activeUsers * ch.data.trend.activeUsers) / 100);
    return sum + growth;
  }, 0);
  const avgEngagement = validChannels.reduce((sum, ch) => sum + ch.data.metrics.engagement, 0) / validChannels.length;
  const totalMessages = validChannels.reduce((sum, ch) => sum + ch.data.metrics.messages, 0);

  const stats = [
    { value: totalMembers.toLocaleString(), label: "Total Members", icon: <Users className="w-4 h-4" />, color: "text-foreground" },
    { value: `+${todaysGrowth}`, label: "Today's Growth", icon: <TrendingUp className="w-4 h-4" />, color: "text-ggreen" },
    { value: `${avgEngagement.toFixed(1)}%`, label: "Avg Engagement", icon: <Activity className="w-4 h-4" />, color: "text-foreground" },
    { value: totalMessages.toLocaleString(), label: "Messages Today", icon: <MessageSquare className="w-4 h-4" />, color: "text-foreground" },
  ];

  // Mock peak times (static for now)
  const getPeakTime = (channelId: string) => {
    const times: Record<string, string> = {
      discord: "6-8 PM EST",
      telegram: "7-9 PM EST",
      twitter: "12-2 PM EST",
      farcaster: "9-11 AM EST",
    };
    return times[channelId] || "N/A";
  };

  // Sort by engagement for display
  const sortedByEngagement = [...channelMapping]
    .filter(ch => ch.data)
    .sort((a, b) => b.data.metrics.engagement - a.data.metrics.engagement);

  // Generate 7-day chart data for growth visualization
  const generateChartData = () => {
    const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    
    if (activeTab === "overview") {
      // Multi-line chart showing actual user growth over 7 days
      return days.map((day, index) => {
        const dataPoint: any = { day };
        channelMapping.filter(ch => ch.data).forEach(channel => {
          // Calculate progressive growth based on trend
          const baseValue = channel.data.metrics.activeUsers;
          const weeklyGrowthRate = channel.data.trend.activeUsers / 100;
          const dailyGrowth = weeklyGrowthRate / 7;
          const previousDaysGrowth = index * dailyGrowth;
          dataPoint[channel.name] = Math.round(baseValue * (1 + previousDaysGrowth));
        });
        return dataPoint;
      });
    } else {
      // Single line chart for selected channel showing user growth
      const selectedChannel = filteredChannels[0];
      if (!selectedChannel?.data) return [];
      
      return days.map((day, index) => {
        const baseValue = selectedChannel.data.metrics.activeUsers;
        const weeklyGrowthRate = selectedChannel.data.trend.activeUsers / 100;
        const dailyGrowth = weeklyGrowthRate / 7;
        const previousDaysGrowth = index * dailyGrowth;
        return {
          day,
          users: Math.round(baseValue * (1 + previousDaysGrowth)),
        };
      });
    }
  };

  // Generate comparison data for overview (bar chart)
  const generateComparisonData = () => {
    return channelMapping.filter(ch => ch.data).map(channel => ({
      name: channel.name,
      'Messages': channel.data.metrics.messages,
      'Engagement %': channel.data.metrics.engagement,
      'Growth %': Math.abs(channel.data.trend.activeUsers), // Use absolute value for visual comparison
    }));
  };

  const chartData = generateChartData();
  const comparisonData = generateComparisonData();

  // Chart colors for each channel
  const channelColors: Record<string, string> = {
    'Discord': '#4B32C6',
    'Telegram': '#4B32C6',
    'X (Twitter)': '#4B32C6',
    'Farcaster': '#4B32C6',
  };

  // Bar chart colors - 3 specific purple variations with 80% opacity
  const barColors = {
    messages: '#ACA2DDCC',      // Light purple (80% opacity)
    engagement: '#4B32C6CC',    // Medium purple/gvio (80% opacity)
    growth: '#281E5BCC',        // Dark purple (80% opacity)
  };

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Channel Performance Details"
      subtitle="This Week's Growth"
    >
      {/* Tabs */}
      <div className="flex gap-1 bg-accent/30 p-1 border border-border rounded-xl mb-6">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`
              flex-1 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all border border-transparent
              ${activeTab === tab.id
                ? "bg-card text-foreground !border-border shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }
            `}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Stats Grid - Only show on overview */}
      {activeTab === "overview" && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          {stats.map((stat, idx) => (
            <div key={idx} className="bg-card border border-border p-5 rounded-xl text-center hover:border-accent/60 transition-all group">
              <div className="flex items-center justify-center gap-2 mb-2">
                <div className={`${stat.color} group-hover:scale-110 transition-transform`}>
                  {stat.icon}
                </div>
              </div>
              <div className="text-2xl font-bold mb-1">{stat.value}</div>
              <div className="text-xs text-muted-foreground font-medium">{stat.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Individual Channel Stats - Show when specific channel tab is selected */}
      {activeTab !== "overview" && filteredChannels[0]?.data && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-card border border-border p-5 rounded-xl text-center hover:border-accent/60 transition-all group">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Users className="w-4 h-4 text-foreground group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-bold mb-1">{filteredChannels[0].data.metrics.activeUsers.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground font-medium">Active Users</div>
          </div>
          <div className="bg-card border border-border p-5 rounded-xl text-center hover:border-accent/60 transition-all group">
            <div className="flex items-center justify-center gap-2 mb-2">
              <TrendingUp className="w-4 h-4 text-ggreen group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-bold mb-1">{filteredChannels[0].data.trend.activeUsers >= 0 ? '+' : ''}{filteredChannels[0].data.trend.activeUsers.toFixed(1)}%</div>
            <div className="text-xs text-muted-foreground font-medium">Growth Rate</div>
          </div>
          <div className="bg-card border border-border p-5 rounded-xl text-center hover:border-accent/60 transition-all group">
            <div className="flex items-center justify-center gap-2 mb-2">
              <Activity className="w-4 h-4 text-foreground group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-bold mb-1">{filteredChannels[0].data.metrics.engagement}%</div>
            <div className="text-xs text-muted-foreground font-medium">Engagement</div>
          </div>
          <div className="bg-card border border-border p-5 rounded-xl text-center hover:border-accent/60 transition-all group">
            <div className="flex items-center justify-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-foreground group-hover:scale-110 transition-transform" />
            </div>
            <div className="text-2xl font-bold mb-1">{filteredChannels[0].data.metrics.messages.toLocaleString()}</div>
            <div className="text-xs text-muted-foreground font-medium">Messages</div>
          </div>
        </div>
      )}

      {/* Growth Chart Section */}
      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h4 className="font-bold text-base mb-4">
          {activeTab === "overview" ? "Channel Comparison" : `${tabs.find(t => t.id === activeTab)?.label} Growth Trend`}
        </h4>
        <p className="text-sm text-muted-foreground mb-4">
          {activeTab === "overview" ? (
            <span className="flex flex-wrap items-center gap-3">
              Compare metrics across all channels
              <span className="flex items-center gap-1 text-xs">
                <span className="w-3 h-3 rounded bg-[#ACA2DD]"></span>
                Messages
              </span>
              <span className="flex items-center gap-1 text-xs">
                <span className="w-3 h-3 rounded bg-[#4B32C6]"></span>
                Engagement %
              </span>
              <span className="flex items-center gap-1 text-xs">
                <span className="w-3 h-3 rounded bg-[#281E5B]"></span>
                Growth %
              </span>
            </span>
          ) : (
            "User growth over last 7 days"
          )}
        </p>
        <div className="h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            {activeTab === "overview" ? (
              // Bar chart for channel comparison
              <BarChart data={comparisonData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#2d2f2f" strokeDasharray="3 3" vertical={false} />
                
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                />
                
                <YAxis
                  yAxisId="left"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                  label={{ value: 'Messages', angle: -90, position: 'insideLeft', fill: "#9ca3af", fontSize: 11 }}
                />
                
                <YAxis
                  yAxisId="right"
                  orientation="right"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  width={50}
                  label={{ value: 'Percentage', angle: 90, position: 'insideRight', fill: "#9ca3af", fontSize: 11 }}
                />
                
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f1f1f",
                    borderRadius: "8px",
                    border: "1px solid #2d2f2f",
                    padding: "8px 12px",
                  }}
                  labelStyle={{ color: "#a1a1aa", marginBottom: "4px" }}
                />
                
                <Bar yAxisId="left" dataKey="Messages" fill={barColors.messages} radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="Engagement %" fill={barColors.engagement} radius={[4, 4, 0, 0]} />
                <Bar yAxisId="right" dataKey="Growth %" fill={barColors.growth} radius={[4, 4, 0, 0]} />
              </BarChart>
            ) : (
              // Line chart for individual channel
              <LineChart data={chartData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                <CartesianGrid stroke="#2d2f2f" strokeDasharray="3 3" vertical={false} />
                
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                />
                
                <YAxis
                  tick={{ fontSize: 11, fill: "#9ca3af" }}
                  axisLine={false}
                  tickLine={false}
                  width={40}
                />
                
                <Tooltip
                  contentStyle={{
                    backgroundColor: "#1f1f1f",
                    borderRadius: "8px",
                    border: "1px solid #2d2f2f",
                    padding: "8px 12px",
                  }}
                  labelStyle={{ color: "#a1a1aa", marginBottom: "4px" }}
                />
                
                <Line
                  type="monotone"
                  dataKey="users"
                  stroke={channelColors[filteredChannels[0]?.name] || "#5865F2"}
                  strokeWidth={3}
                  dot={{ fill: channelColors[filteredChannels[0]?.name] || "#5865F2", r: 4 }}
                  activeDot={{ r: 6 }}
                  name="Active Users"
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      </div>

      {/* Engagement and Peak Times */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engagement by Channel */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h4 className="font-bold text-base mb-4">Engagement by Channel</h4>
          <div className="space-y-4">
            {(activeTab === "overview" ? sortedByEngagement : filteredChannels.filter(ch => ch.data)).map((channel) => (
              <div key={channel.id}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 relative">
                      <Image 
                        src={channel.iconSrc}
                        alt={channel.name}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                    <span className="font-medium text-sm">{channel.name}</span>
                  </div>
                  <span className="font-bold text-sm text-foreground">
                    {channel.data.metrics.engagement}%
                  </span>
                </div>
                <div className="h-1.5 bg-accent/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gvio/50 transition-all duration-500"
                    style={{ width: `${channel.data.metrics.engagement}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Peak Activity Times */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h4 className="font-bold text-base mb-2">Peak Activity Times</h4>
          <p className="text-sm text-muted-foreground mb-4">Optimal posting windows by channel</p>
          <div className="space-y-3">
            {(activeTab === "overview" ? channelMapping : filteredChannels).filter(ch => ch.data).map((channel) => (
              <div 
                key={channel.id} 
                className="flex items-center justify-between p-3.5 bg-accent/30 rounded-xl hover:bg-accent/50 transition-all border border-transparent hover:border-border"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 relative">
                    <Image 
                      src={channel.iconSrc}
                      alt={channel.name}
                      width={24}
                      height={24}
                      className="object-contain"
                    />
                  </div>
                  <span className="font-medium text-sm">{channel.name}</span>
                </div>
                <span className="text-sm font-medium text-foreground">{getPeakTime(channel.id)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

export default ChannelPerformanceModal;