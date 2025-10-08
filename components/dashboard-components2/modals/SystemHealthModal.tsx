// import BaseModal from "./BaseModal";

// interface SystemHealthModalProps {
//   onClose: () => void;
// }

// const SystemHealthModal = ({ onClose }: SystemHealthModalProps) => {
//   const stats = [
//     { value: "99.8%", label: "Uptime (24h)" },
//     { value: "234ms", label: "Avg Response Time" },
//     { value: "847/1000", label: "API Requests (hourly)" },
//     { value: "12.3MB", label: "Memory Usage" },
//   ];

//   const apiUsage = [
//     { name: "Discord API", used: 432, total: 1000, percentage: 43.2 },
//     { name: "Twitter API", used: 278, total: 300, percentage: 92.6 },
//     { name: "Telegram API", used: 89, total: 1000, percentage: 8.9 },
//     { name: "Farcaster API", used: 48, total: 500, percentage: 9.6 },
//   ];

//   const events = [
//     { time: "18:27", message: "⚠️ Twitter API rate limit warning (92% usage)", type: "warning" },
//     { time: "18:25", message: "✅ System backup completed successfully", type: "success" },
//     { time: "18:20", message: "🔄 Database optimization completed", type: "info" },
//     { time: "18:15", message: "✅ All health checks passed", type: "success" },
//   ];

//   const getProgressColor = (percentage: number) => {
//     if (percentage < 70) return "bg-success";
//     if (percentage < 90) return "bg-warning";
//     return "bg-destructive";
//   };

//   return (
//     <BaseModal
//       isOpen={true}
//       onClose={onClose}
//       title="System Health & Performance"
//       subtitle="Real-time Status"
//     >
//       <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
//         {stats.map((stat, idx) => (
//           <div key={idx} className="bg-hover-bg p-4 rounded-lg text-center">
//             <div className="text-2xl font-semibold text-success mb-1">{stat.value}</div>
//             <div className="text-xs text-muted-foreground">{stat.label}</div>
//           </div>
//         ))}
//       </div>

//       <div className="bg-hover-bg rounded-lg p-5 mb-6">
//         <h4 className="font-semibold text-sm mb-4">System Performance (Last 24 Hours)</h4>
//         <div className="h-[150px] bg-gradient-to-br from-elevated to-muted rounded-lg flex items-center justify-center">
//           <span className="text-xs text-muted-foreground">📊 Response Time & Uptime Chart</span>
//         </div>
//       </div>

//       <h4 className="font-semibold text-sm mb-4">API Usage by Platform</h4>
//       <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
//         {apiUsage.map((api, idx) => (
//           <div key={idx}>
//             <div className="flex items-center justify-between mb-2 text-sm">
//               <span>{api.name}</span>
//               <span className={api.percentage > 90 ? "text-destructive" : "text-muted-foreground"}>
//                 {api.used}/{api.total} ({api.percentage}%)
//               </span>
//             </div>
//             <div className="h-2 bg-muted rounded-full overflow-hidden">
//               <div
//                 className={`h-full ${getProgressColor(api.percentage)} transition-all`}
//                 style={{ width: `${api.percentage}%` }}
//               />
//             </div>
//           </div>
//         ))}
//       </div>

//       <h4 className="font-semibold text-sm mb-4">Recent System Events</h4>
//       <div className="space-y-2 max-h-[300px] overflow-y-auto">
//         {events.map((event, idx) => (
//           <div key={idx} className="flex gap-3 py-2 border-b border-border/50 last:border-0">
//             <span className="text-[11px] text-muted-foreground w-12 flex-shrink-0">{event.time}</span>
//             <div className={`flex-1 text-xs ${event.type === "warning" ? "text-destructive" : event.type === "success" ? "text-success" : ""}`}>
//               {event.message}
//             </div>
//           </div>
//         ))}
//       </div>
//     </BaseModal>
//   );
// };

// export default SystemHealthModal;
