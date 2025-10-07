import BaseModal from "./BaseModal";

interface LiveMetricsModalProps {
  onClose: () => void;
}

const LiveMetricsModal = ({ onClose }: LiveMetricsModalProps) => {
  const stats = [
    { value: "+47", label: "New Members Today" },
    { value: "1,247", label: "Total Active Members" },
    { value: "89.2%", label: "Engagement Rate" },
    { value: "234", label: "Messages Today" },
  ];

  const channelEngagement = [
    { emoji: "📱", name: "Discord", messages: "156 messages", engagement: "92.3%" },
    { emoji: "✈️", name: "Telegram", messages: "89 messages", engagement: "87.1%" },
    { emoji: "🐦", name: "X (Twitter)", messages: "45 interactions", engagement: "78.4%" },
    { emoji: "🎭", name: "Farcaster", messages: "23 casts", engagement: "82.6%" },
  ];

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Live Metrics Dashboard"
      subtitle="Today's Activity"
    >
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-hover-bg p-4 rounded-lg text-center">
            <div className="text-2xl font-semibold text-success mb-1">{stat.value}</div>
            <div className="text-xs text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-hover-bg rounded-lg p-5 mb-6">
        <h4 className="font-semibold text-sm mb-4">Member Growth - Today (Last 24 Hours)</h4>
        <div className="h-[200px] bg-gradient-to-br from-elevated to-muted rounded-lg flex flex-col items-center justify-center">
          <span className="text-xs text-muted-foreground mb-2">📊 Hourly Breakdown</span>
          <span className="text-xs text-muted-foreground">6AM: +3 | 12PM: +8 | 6PM: +15 | 12AM: +21</span>
        </div>
      </div>

      <h4 className="font-semibold text-sm mb-4">Engagement by Channel</h4>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {channelEngagement.map((channel, idx) => (
          <div key={idx} className="text-center p-4 bg-hover-bg rounded-lg">
            <div className="text-3xl mb-2">{channel.emoji}</div>
            <div className="font-semibold text-sm mb-1">{channel.name}</div>
            <div className="text-xs text-muted-foreground mb-1">{channel.messages}</div>
            <div className="text-xs text-success">{channel.engagement} engagement</div>
          </div>
        ))}
      </div>
    </BaseModal>
  );
};

export default LiveMetricsModal;
