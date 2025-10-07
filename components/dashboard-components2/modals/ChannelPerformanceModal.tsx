import { useState } from "react";
import BaseModal from "./BaseModal";

interface ChannelPerformanceModalProps {
  onClose: () => void;
}

const ChannelPerformanceModal = ({ onClose }: ChannelPerformanceModalProps) => {
  const [activeTab, setActiveTab] = useState("overview");

  const tabs = ["Overview", "Discord", "Telegram", "X (Twitter)", "Farcaster"];

  const stats = [
    { value: "6,127", label: "Total Members" },
    { value: "+47", label: "Today's Growth" },
    { value: "89.2%", label: "Avg Engagement" },
    { value: "234", label: "Messages Today" },
  ];

  const engagement = [
    { emoji: "📱", name: "Discord", percentage: 92.3 },
    { emoji: "✈️", name: "Telegram", percentage: 87.1 },
    { emoji: "🎭", name: "Farcaster", percentage: 82.6 },
    { emoji: "🐦", name: "X (Twitter)", percentage: 78.4 },
  ];

  const peakTimes = [
    { emoji: "📱", name: "Discord", time: "6-8 PM EST" },
    { emoji: "✈️", name: "Telegram", time: "7-9 PM EST" },
    { emoji: "🐦", name: "X (Twitter)", time: "12-2 PM EST" },
    { emoji: "🎭", name: "Farcaster", time: "9-11 AM EST" },
  ];

  return (
    <BaseModal
      isOpen={true}
      onClose={onClose}
      title="Channel Performance Details"
      subtitle="This Week's Growth"
    >
      <div className="flex gap-1 bg-elevated p-1.5 border border-border rounded-xl mb-5">
        {tabs.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab.toLowerCase().replace(" ", "-"))}
            className={`
              flex-1 px-4 py-2 rounded-lg text-[13px] font-medium transition-all
              ${activeTab === tab.toLowerCase().replace(" ", "-")
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted/50"
              }
            `}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        {stats.map((stat, idx) => (
          <div key={idx} className="bg-hover-bg p-4 rounded-lg text-center">
            <div className="text-2xl font-semibold text-success mb-1">{stat.value}</div>
            <div className="text-xs text-muted-foreground">{stat.label}</div>
          </div>
        ))}
      </div>

      <div className="bg-hover-bg rounded-lg p-5 mb-6">
        <h4 className="font-semibold text-sm mb-4">Growth Comparison - This Week (Last 7 Days)</h4>
        <div className="h-[200px] bg-gradient-to-br from-elevated to-muted rounded-lg flex items-center justify-center">
          <span className="text-xs text-muted-foreground">📊 Multi-channel Growth Chart</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div>
          <h4 className="font-semibold text-sm mb-4">Engagement by Channel</h4>
          <div className="space-y-3">
            {engagement.map((channel, idx) => (
              <div key={idx}>
                <div className="flex items-center justify-between mb-2 text-sm">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{channel.emoji}</span>
                    <span>{channel.name}</span>
                  </div>
                  <span className="text-success font-medium">{channel.percentage}%</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`h-full ${channel.percentage > 80 ? "bg-success" : "bg-warning"} transition-all`}
                    style={{ width: `${channel.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-sm mb-2">Peak Activity Times</h4>
          <p className="text-xs text-muted-foreground mb-4">Optimal posting windows by channel</p>
          <div className="space-y-3">
            {peakTimes.map((channel, idx) => (
              <div key={idx} className="flex items-center justify-between p-3 bg-hover-bg rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="text-lg">{channel.emoji}</span>
                  <span className="text-sm">{channel.name}</span>
                </div>
                <span className="text-sm text-success font-medium">{channel.time}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </BaseModal>
  );
};

export default ChannelPerformanceModal;
