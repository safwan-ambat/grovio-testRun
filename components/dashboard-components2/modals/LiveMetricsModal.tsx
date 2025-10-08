import BaseModal from "./BaseModal";
import { TrendingUp, Users, Activity, MessageSquare } from "lucide-react";
import Image from "next/image";

interface LiveMetricsModalProps {
  onClose: () => void;
}

const LiveMetricsModal = ({ onClose }: LiveMetricsModalProps) => {
  const stats = [
    { value: "+47", label: "New Members Today", icon: <TrendingUp className="w-4 h-4" />, color: "text-ggreen" },
    { value: "1,247", label: "Total Active Members", icon: <Users className="w-4 h-4" />, color: "text-foreground" },
    { value: "89.2%", label: "Engagement Rate", icon: <Activity className="w-4 h-4" />, color: "text-foreground" },
    { value: "234", label: "Messages Today", icon: <MessageSquare className="w-4 h-4" />, color: "text-foreground" },
  ];

  const channelEngagement = [
    { iconSrc: "/images/socials/discord.svg", iconAlt: "Discord", name: "Discord", messages: "156 messages", engagement: "92.3%" },
    { iconSrc: "/images/socials/telegram.svg", iconAlt: "Telegram", name: "Telegram", messages: "89 messages", engagement: "87.1%" },
    { iconSrc: "/images/socials/x.svg", iconAlt: "X", name: "X (Twitter)", messages: "45 interactions", engagement: "78.4%" },
    { iconSrc: "/images/socials/farcaster.svg", iconAlt: "Farcaster", name: "Farcaster", messages: "23 casts", engagement: "82.6%" },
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
        <div className="h-[220px] bg-accent/20 border border-border/50 rounded-xl flex flex-col items-center justify-center">
          <span className="text-3xl mb-3">📊</span>
          <div className="text-center space-y-2">
            <div className="text-sm font-medium text-muted-foreground">Hourly Breakdown</div>
            <div className="text-sm text-foreground/80">6AM: +3 | 12PM: +8 | 6PM: +15 | 12AM: +21</div>
          </div>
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