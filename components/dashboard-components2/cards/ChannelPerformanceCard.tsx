import { ArrowRight, TrendingUp, BarChart3, Sparkles } from "lucide-react";
import Image from "next/image";

interface ChannelPerformanceCardProps {
  onOpenModal: () => void;
}

const ChannelPerformanceCard = ({ onOpenModal }: ChannelPerformanceCardProps) => {
  const channels = [
    { 
      iconSrc: "/images/socials/discord.svg",
      iconAlt: "Discord icon",
      name: "Discord", 
      members: "1,247", 
      growth: "+12", 
      color: "#5865F2", 
      percentage: "+0.97%" 
    },
    { 
      iconSrc: "/images/socials/telegram.svg",
      iconAlt: "Telegram icon",
      name: "Telegram", 
      members: "892", 
      growth: "+8", 
      color: "#0088CC", 
      percentage: "+0.90%" 
    },
    { 
      iconSrc: "/images/socials/x.svg",
      iconAlt: "Twitter icon",
      name: "X (Twitter)", 
      members: "3,421", 
      growth: "+23", 
      color: "#1DA1F2", 
      percentage: "+0.68%" 
    },
    { 
      iconSrc: "/images/socials/farcaster.svg",
      iconAlt: "Farcaster icon",
      name: "Farcaster", 
      members: "567", 
      growth: "+4", 
      color: "#855DCD", 
      percentage: "+0.71%" 
    },
  ];

  return (
    <div className="bg-card border border-border rounded-2xl p-6 hover:border-accent/60 transition-all duration-300 shadow-lg hover:shadow-xl">
      {/* Header Section */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="relative p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent">
            <BarChart3 className="w-6 h-6 " />
      
          </div>
          <div>
            <h3 className="text-xl font-bold tracking-tight">Channel Performance</h3>
            <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
              <Sparkles className="w-3.5 h-3.5" />
              This Week's Growth Metrics
            </p>
          </div>
        </div>
        <button
          onClick={onOpenModal}
          className="group text-sm font-medium text-foreground/90 hover:text-foreground transition-all flex items-center gap-2 px-4 py-2.5 rounded-xl bg-accent/50 hover:bg-accent border border-border hover:border-gblue/40 self-start sm:self-auto"
        >
          View Details 
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {channels.map((channel, idx) => (
          <div 
            key={idx} 
            className="group relative p-5 bg-gradient-to-br from-accent/40 to-accent/20 rounded-2xl hover:from-accent/60 hover:to-accent/40 transition-all duration-300 cursor-pointer border border-border hover:border-gblue/30 overflow-hidden hover:shadow-lg"
          >
         
            
            {/* Gradient overlay on hover */}
            <div 
              className="absolute inset-0 opacity-0 group-hover:opacity-5 transition-opacity pointer-events-none"
              style={{ 
                background: `radial-gradient(circle at top right, ${channel.color}, transparent 70%)`
              }}
            />
            
            {/* Content */}
            <div className="relative">
              <div className="flex items-center justify-between mb-4">
                <div className="w-10 h-10 relative flex items-center justify-center bg-background/50 rounded-xl p-2 group-hover:scale-110 transition-transform">
                  <Image 
                    src={channel.iconSrc}
                    alt={channel.iconAlt}
                    width={32}
                    height={32}
                    className="object-contain"
                  />
                </div>
              
              </div>
              
              <h4 className="font-bold text-base mb-3  transition-colors">{channel.name}</h4>
              
              <div className="space-y-3">
                <div className="flex items-baseline justify-between">
                  <span className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Members</span>
                  <span className="text-2xl font-bold">{channel.members}</span>
                </div>
                
                <div className="flex items-center justify-between pt-3 border-t border-border/50">
                  <div className="flex items-center gap-1.5">
                    <div className="p-1 bg-ggreen/10 rounded">
                      <TrendingUp className="w-3 h-3 text-ggreen" />
                    </div>
                    <span className="text-xs font-medium text-muted-foreground">Today</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="text-base font-bold text-ggreen">{channel.growth}</span>
                    <span className="text-xs text-gmid font-medium">{channel.percentage}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Performance Indicator */}
      <div className="mt-8 pt-5 border-t border-border/50 flex items-center justify-center gap-2">
        <div className="flex items-center gap-2 px-4 py-2  rounded-full ">
          <div className="relative">
            <div className="w-2 h-2 rounded-full " />
            <div className="absolute inset-0 w-2 h-2 rounded-full bg-ggreen " />
          </div>
          <span className="text-sm font-medium ">All channels performing well</span>
        </div>
      </div>
    </div>
  );
};

export default ChannelPerformanceCard;