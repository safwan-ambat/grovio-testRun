import { useState } from "react";
import BaseModal from "./BaseModal";
import { TrendingUp, Users, MessageSquare, Activity } from "lucide-react";
import Image from "next/image";

interface ChannelPerformanceModalProps {
  onClose: () => void;
}

const ChannelPerformanceModal = ({ onClose }: ChannelPerformanceModalProps) => {
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = ["Overview", "Discord", "Telegram", "X (Twitter)", "Farcaster"];

  const stats = [
    { value: "6,127", label: "Total Members", icon: <Users className="w-4 h-4" />, color: "text-foreground" },
    { value: "+47", label: "Today's Growth", icon: <TrendingUp className="w-4 h-4" />, color: "text-ggreen" },
    { value: "89.2%", label: "Avg Engagement", icon: <Activity className="w-4 h-4" />, color: "text-foreground" },
    { value: "234", label: "Messages Today", icon: <MessageSquare className="w-4 h-4" />, color: "text-foreground" },
  ];

  const engagement = [
    { iconSrc: "/images/socials/discord.svg", iconAlt: "Discord", name: "Discord", percentage: 92.3 },
    { iconSrc: "/images/socials/telegram.svg", iconAlt: "Telegram", name: "Telegram", percentage: 87.1 },
    { iconSrc: "/images/socials/farcaster.svg", iconAlt: "Farcaster", name: "Farcaster", percentage: 82.6 },
    { iconSrc: "/images/socials/x.svg", iconAlt: "X", name: "X (Twitter)", percentage: 78.4 },
  ];

  const peakTimes = [
    { iconSrc: "/images/socials/discord.svg", iconAlt: "Discord", name: "Discord", time: "6-8 PM EST" },
    { iconSrc: "/images/socials/telegram.svg", iconAlt: "Telegram", name: "Telegram", time: "7-9 PM EST" },
    { iconSrc: "/images/socials/x.svg", iconAlt: "X", name: "X (Twitter)", time: "12-2 PM EST" },
    { iconSrc: "/images/socials/farcaster.svg", iconAlt: "Farcaster", name: "Farcaster", time: "9-11 AM EST" },
  ];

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
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2.5 rounded-lg text-[13px] font-medium transition-all border border-transparent
              ${activeTab === tab.toLowerCase().replace(" ", "-")
                ? "bg-card text-foreground !border-border shadow-sm"
                : "text-muted-foreground hover:text-foreground hover:bg-accent/50"
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Stats Grid */}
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

      {/* Growth Chart Section */}
      <div className="bg-card border border-border rounded-xl p-6 mb-6">
        <h4 className="font-bold text-base mb-4">Growth Comparison</h4>
        <p className="text-sm text-muted-foreground mb-4">Last 7 Days</p>
        <div className="h-[220px] bg-accent/20 border border-border/50 rounded-xl flex items-center justify-center">
          <div className="text-center">
            <span className="text-3xl mb-2 block">📊</span>
            <span className="text-sm text-muted-foreground">Multi-channel Growth Chart</span>
          </div>
        </div>
      </div>

      {/* Engagement and Peak Times */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Engagement by Channel */}
        <div className="bg-card border border-border rounded-xl p-5">
          <h4 className="font-bold text-base mb-4">Engagement by Channel</h4>
          <div className="space-y-4">
            {engagement.map((channel, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-6 h-6 relative">
                      <Image 
                        src={channel.iconSrc}
                        alt={channel.iconAlt}
                        width={24}
                        height={24}
                        className="object-contain"
                      />
                    </div>
                    <span className="font-medium text-sm">{channel.name}</span>
                  </div>
                  <span className="font-bold text-sm text-foreground">
                    {channel.percentage}%
                  </span>
                </div>
                <div className="h-1.5 bg-accent/30 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gvio/50 transition-all duration-500"
                    style={{ width: `${channel.percentage}%` }}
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
            {peakTimes.map((channel, idx) => (
              <div 
                key={idx} 
                className="flex items-center justify-between p-3.5 bg-accent/30 rounded-xl hover:bg-accent/50 transition-all border border-transparent hover:border-border"
              >
                <div className="flex items-center gap-2.5">
                  <div className="w-6 h-6 relative">
                    <Image 
                      src={channel.iconSrc}
                      alt={channel.iconAlt}
                      width={24}
                      height={24}
                      className="object-contain"
                    />
                  </div>
                  <span className="font-medium text-sm">{channel.name}</span>
                </div>
                <span className="text-sm font-medium text-foreground">{channel.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

export default ChannelPerformanceModal;