"use client";

import BaseModal from "./BaseModal";
import { TrendingUp, Users, Activity, MessageSquare } from "lucide-react";
import Image from "next/image";
import { LiveMetric } from "@/app/(auth)/dashboard2/types";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from "recharts";

interface LiveMetricsModalProps {
  data: LiveMetric[];
  onClose: () => void;
}

const LiveMetricsModal = ({ data, onClose }: LiveMetricsModalProps) => {
  // Extract specific metrics
  const activeUsersMetric = data.find(m => m.name === 'Active Users');
  const messagesTodayMetric = data.find(m => m.name === 'Messages Today');
  const responseTimeMetric = data.find(m => m.name === 'Response Time');
  const automationRateMetric = data.find(m => m.name === 'Automation Rate');

  const stats = [
    { 
      value: `+${activeUsersMetric?.value || 0}`, 
      label: "New Members Today", 
      icon: <TrendingUp className="w-4 h-4" />, 
      color: activeUsersMetric && activeUsersMetric.change >= 0 ? "text-ggreen" : "text-gred"
    },
    { 
      value: (activeUsersMetric?.value || 0).toLocaleString(), 
      label: "Total Active Members", 
      icon: <Users className="w-4 h-4" />, 
      color: "text-foreground" 
    },
    { 
      value: `${automationRateMetric?.value || 0}%`, 
      label: "Engagement Rate", 
      icon: <Activity className="w-4 h-4" />, 
      color: "text-foreground" 
    },
    { 
      value: (messagesTodayMetric?.value || 0).toLocaleString(), 
      label: "Messages Today", 
      icon: <MessageSquare className="w-4 h-4" />, 
      color: "text-foreground" 
    },
  ];

  // Generate 24-hour chart data
  const generateHourlyData = () => {
    const hours = Array.from({ length: 24 }, (_, i) => i);
    const baseValue = activeUsersMetric?.value || 47;
    
    return hours.map(hour => {
      // Simulate realistic daily pattern (lower at night, peaks in evening)
      let activityFactor = 1;
      if (hour >= 0 && hour < 6) activityFactor = 0.3; // Night
      else if (hour >= 6 && hour < 12) activityFactor = 0.6; // Morning
      else if (hour >= 12 && hour < 18) activityFactor = 0.8; // Afternoon
      else activityFactor = 1.0; // Evening (peak)
      
      return {
        hour: hour.toString().padStart(2, '0') + ':00',
        members: Math.round((baseValue / 24) * activityFactor * (1 + Math.random() * 0.3)),
      };
    });
  };

  const hourlyData = generateHourlyData();

  // Static channel engagement (icons and names)
  const channelEngagement = [
    { 
      iconSrc: "/images/socials/discord.svg", 
      iconAlt: "Discord", 
      name: "Discord", 
      messages: `${messagesTodayMetric ? Math.round(messagesTodayMetric.value * 0.4) : 156} messages`,
      engagement: "92.3%" 
    },
    { 
      iconSrc: "/images/socials/telegram.svg", 
      iconAlt: "Telegram", 
      name: "Telegram", 
      messages: `${messagesTodayMetric ? Math.round(messagesTodayMetric.value * 0.25) : 89} messages`,
      engagement: "87.1%" 
    },
    { 
      iconSrc: "/images/socials/x.svg", 
      iconAlt: "X", 
      name: "X (Twitter)", 
      messages: `${messagesTodayMetric ? Math.round(messagesTodayMetric.value * 0.2) : 45} interactions`,
      engagement: "78.4%" 
    },
    { 
      iconSrc: "/images/socials/farcaster.svg", 
      iconAlt: "Farcaster", 
      name: "Farcaster", 
      messages: `${messagesTodayMetric ? Math.round(messagesTodayMetric.value * 0.15) : 23} casts`,
      engagement: "82.6%" 
    },
  ];

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Live Metrics Dashboard"
      subtitle="Today's Activity"
    >
      {/* Stats Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-card border border-border p-5 rounded-xl text-center">
            <div className="flex items-center justify-center gap-2 mb-2">
              <div className={stat.color}>
                {stat.icon}
              </div>
            </div>
            <div className="text-2xl font-bold mb-1">{stat.value}</div>
            <div className="text-xs text-muted-foreground font-medium">{stat.label}</div>
          </div>
        ))}
      </div>

      {/* Growth Chart Section */}
      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h4 className="font-bold text-base mb-4">Member Growth</h4>
        <p className="text-sm text-muted-foreground mb-4">Last 24 Hours</p>
        <div className="h-[220px]">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={hourlyData} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
              <CartesianGrid stroke="#2d2f2f" strokeDasharray="3 3" vertical={false} />
              
              <XAxis
                dataKey="hour"
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                interval={2}
              />
              
              <YAxis
                tick={{ fontSize: 10, fill: "#9ca3af" }}
                axisLine={false}
                tickLine={false}
                width={30}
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
                dataKey="members"
                stroke="#4B32C6"
                strokeWidth={2}
                dot={false}
                activeDot={{ r: 4 }}
                name="New Members"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Engagement by Channel */}
      <div className="bg-card border border-border rounded-xl p-5">
        <h4 className="font-bold text-base mb-5">Engagement by Channel</h4>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {channelEngagement.map((channel, idx) => (
            <div key={idx} className="text-center p-4 bg-accent/30 rounded-xl border border-border">
              <div className="w-8 h-8 relative mx-auto mb-3">
                <Image 
                  src={channel.iconSrc}
                  alt={channel.iconAlt}
                  width={40}
                  height={40}
                  className="object-contain"
                />
              </div>
              <div className="font-bold text-sm mb-2">{channel.name}</div>
              <div className="text-xs text-muted-foreground mb-2">{channel.messages}</div>
              <div className="text-xs font-bold text-foreground">{channel.engagement}</div>
            </div>
          ))}
        </div>
      </div>
    </BaseModal>
  );
};

export default LiveMetricsModal;