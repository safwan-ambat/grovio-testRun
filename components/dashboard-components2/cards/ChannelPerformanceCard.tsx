import { ArrowRight, TrendingUp, BarChart3, Sparkles } from "lucide-react";
import Image from "next/image";
import { ChannelPerformance } from "@/app/(auth)/dashboard2/types";

interface ChannelPerformanceCardProps {
  data: ChannelPerformance[];
  onOpenModal: () => void;
}

const ChannelPerformanceCard = ({ data, onOpenModal }: ChannelPerformanceCardProps) => {
  // Show only first 4 channels for the card preview
  const displayChannels = data.slice(0, 4);

  const getChannelColor = (channelType: ChannelPerformance['channelType']) => {
    switch (channelType) {
      case 'discord':
        return '#5865F2';
      case 'slack':
        return '#4A154B';
      case 'telegram':
        return '#0088CC';
      default:
        return '#1DA1F2';
    }
  };

  const getChannelIcon = (channelType: ChannelPerformance['channelType']) => {
    switch (channelType) {
      case 'discord':
        return '/images/socials/discord.svg';
      case 'slack':
        return '/images/socials/slack.svg';
      case 'telegram':
        return '/images/socials/telegram.svg';
      default:
        return '/images/socials/x.svg';
    }
  };




  const formatNumber = (num: number) => {
    if (num >= 1000) {
      return (num / 1000).toFixed(1).replace(/\.0$/, '') + 'k';
    }
    return num.toString();
  };

  const formatPercentage = (num: number) => {
    const sign = num >= 0 ? '+' : '';
    return `${sign}${num.toFixed(2)}%`;
  };

  // Check if all channels are performing well (positive trends)
  const allPerformingWell = displayChannels.every(
    channel => channel.trend.activeUsers >= 0 && channel.trend.engagement >= 0
  );

  return (
    <div className="bg-card border border-border rounded-2xl p-5 hover:border-accent/60 transition-all duration-300 shadow-lg hover:shadow-xl">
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
          className="text-xs font-medium text-primary flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20 transition-colors"
        >
          View Details 
          <ArrowRight className="w-4 h-4 group-hover:translate-x-0.5 transition-transform" />
        </button>
      </div>

      {/* Channels Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          { name: "Discord", iconSrc: "/images/socials/discord.svg", color: "#5865F2", data: displayChannels[0] },
          { name: "Telegram", iconSrc: "/images/socials/telegram.svg", color: "#0088CC", data: displayChannels[1] },
          { name: "X (Twitter)", iconSrc: "/images/socials/x.svg", color: "#1DA1F2", data: displayChannels[2] },
          { name: "Farcaster", iconSrc: "/images/socials/farcaster.svg", color: "#855DCD", data: displayChannels[3] },
        ].map((channel, idx) => {
          if (!channel.data) return null;
          
          return (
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
                      alt={`${channel.name} icon`}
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
                    <span className="text-2xl font-bold">{formatNumber(channel.data.metrics.activeUsers)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between pt-3 border-t border-border/50">
                    <div className="flex items-center gap-1.5">
                      <div className={`p-1 ${channel.data.trend.activeUsers >= 0 ? 'bg-ggreen/10' : 'bg-gred/10'} rounded`}>
                        <TrendingUp className={`w-3 h-3 ${channel.data.trend.activeUsers >= 0 ? 'text-ggreen' : 'text-gred'} ${channel.data.trend.activeUsers < 0 ? 'rotate-180' : ''}`} />
                      </div>
                      <span className="text-xs font-medium text-muted-foreground">Today</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className={`text-base font-bold ${channel.data.trend.activeUsers >= 0 ? 'text-ggreen' : 'text-gred'}`}>
                        {channel.data.trend.activeUsers >= 0 ? '+' : ''}{Math.abs(Math.round(channel.data.metrics.activeUsers * channel.data.trend.activeUsers / 100))}
                      </span>
                      <span className="text-xs text-gmid font-medium">
                        {formatPercentage(channel.data.trend.activeUsers)}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Performance Indicator */}
      <div className="mt-8 pt-5 border-t border-border/50 flex items-center justify-center gap-2">
        <div className="flex items-center gap-2 px-4 py-2  rounded-full ">
          <div className="relative">
            <div className="w-2 h-2 rounded-full " />
            <div className={`absolute inset-0 w-2 h-2 rounded-full ${allPerformingWell ? 'bg-ggreen' : 'bg-[#F59E0B]'}`} />
          </div>
          <span className="text-sm font-medium ">
            {allPerformingWell ? 'All channels performing well' : 'Some channels need attention'}
          </span>
        </div>
      </div>
    </div>
  );
};

export default ChannelPerformanceCard;