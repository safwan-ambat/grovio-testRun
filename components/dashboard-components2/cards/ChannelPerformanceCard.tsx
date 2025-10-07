import { ArrowRight, TrendingUp, Users, BarChart3 } from "lucide-react";
import Image from "next/image";

interface ChannelPerformanceCardProps {
  onOpenModal: () => void;
}

const ChannelPerformanceCard = ({ onOpenModal }: ChannelPerformanceCardProps) => {
  const channels = [
    { 
      iconSrc: "/images/socials/discord.svg", // Replace with your icon path
      iconAlt: "Discord icon",
      name: "Discord", 
      members: "1,247", 
      growth: "+12", 
      color: "#5865F2", 
      percentage: "+0.97%" 
    },
    { 
      iconSrc: "/images/socials/telegram.svg", // Replace with your icon path
      iconAlt: "Telegram icon",
      name: "Telegram", 
      members: "892", 
      growth: "+8", 
      color: "#0088CC", 
      percentage: "+0.90%" 
    },
    { 
      iconSrc: "/images/socials/x.svg", // Replace with your icon path
      iconAlt: "Twitter icon",
      name: "X (Twitter)", 
      members: "3,421", 
      growth: "+23", 
      color: "#1DA1F2", 
      percentage: "+0.68%" 
    },
    { 
      iconSrc: "/images/socials/farcaster.svg", // Replace with your icon path
      iconAlt: "Farcaster icon",
      name: "Farcaster", 
      members: "567", 
      growth: "+4", 
      color: "#855DCD", 
      percentage: "+0.71%" 
    },
  ];

  const totalMembers = channels.reduce((sum, ch) => sum + parseInt(ch.members.replace(/,/g, '')), 0);
  const totalGrowth = channels.reduce((sum, ch) => sum + parseInt(ch.growth), 0);

  return (
    <div className="bg-card border border-border rounded-xl p-6 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-md">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-3">
          <div className="p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent">
            <BarChart3 className="w-5 h-5 " />
          </div>
          <div>
            <h3 className="text-lg font-semibold">Channel Performance Overview</h3>
            <p className="text-xs text-muted-foreground">This Week's Growth Metrics</p>
          </div>
        </div>
        <button
          onClick={onOpenModal}
          className="text-xs text-primary hover:text-primary/80 transition-colors flex items-center gap-1 px-3 py-1.5 rounded-lg hover:bg-accent self-start sm:self-auto"
        >
          Detailed View <ArrowRight className="w-3 h-3" />
        </button>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-4 mb-6 p-4 bg-accent rounded-lg">
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <Users className="w-4 h-4 text-gblue" />
            <span className="text-xs text-muted-foreground">Total Members</span>
          </div>
          <div className="text-2xl font-bold">{totalMembers.toLocaleString()}</div>
        </div>
        <div className="text-center">
          <div className="flex items-center justify-center gap-1 mb-1">
            <TrendingUp className="w-4 h-4 text-ggreen" />
            <span className="text-xs text-muted-foreground">Today's Growth</span>
          </div>
          <div className="text-2xl font-bold text-ggreen">+{totalGrowth}</div>
        </div>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {channels.map((channel, idx) => (
          <div 
            key={idx} 
            className="group relative p-5 bg-accent rounded-xl hover:bg-accent/70 transition-all duration-200 cursor-pointer border border-border hover:border-border overflow-hidden"
          >
            {/* Colored top border indicator */}
            {/* <div 
              className="absolute top-0 left-0 right-0 h-1 opacity-50"
              style={{ backgroundColor: channel.color }}
            /> */}
            
            {/* Content */}
            <div className="relative">
              <div className="flex items-center justify-between mb-3">
                <div className="w-8 h-12 relative flex items-center justify-center">
                  <Image 
                    src={channel.iconSrc}
                    alt={channel.iconAlt}
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </div>
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <ArrowRight className="w-4 h-4 text-muted-foreground" />
                </div>
              </div>
              
              <h4 className="font-semibold text-base mb-2">{channel.name}</h4>
              
              <div className="space-y-2">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs text-muted-foreground">Members</span>
                  <span className="text-lg font-bold">{channel.members}</span>
                </div>
                
                <div className="flex items-center justify-between pt-2 border-t border-border">
                  <div className="flex items-center gap-1">
                    <TrendingUp className="w-3 h-3 text-ggreen" />
                    <span className="text-xs text-muted-foreground">Today</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="text-sm font-semibold text-ggreen">{channel.growth}</span>
                    <span className="text-[10px] text-gmid">({channel.percentage})</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Performance Indicator */}
      <div className="mt-6 pt-4 border-t border-border flex items-center justify-center gap-2">
        <div className="flex items-center gap-1 text-xs text-muted-foreground">
          <div className="w-2 h-2 rounded-full bg-ggreen animate-pulse" />
          <span>All channels performing well</span>
        </div>
      </div>
    </div>
  );
};

export default ChannelPerformanceCard;