// "use client";

// import {
//   CheckCircle,
//   Zap,
//   ArrowRight,
//   Activity,
//   Server,
// } from "lucide-react";

// interface SystemHealthCardProps {
//   onOpenModal: () => void;
// }

// const SystemHealthCard = ({ onOpenModal }: SystemHealthCardProps) => {
//   return (
//     <div className="col-span-3 bg-card border border-border rounded-2xl p-5 hover:border-accent transition-all duration-300 shadow-sm hover:shadow-lg hover:scale-[1.01]">
//       {/* Header */}
//       <div className="flex items-start justify-between mb-6">
//         <div className="flex items-center gap-3">
//           <div className="p-3 rounded-xl bg-gradient-to-br from-accent/70 to-accent flex items-center justify-center">
//             <Activity className="w-5 h-5 text-primary" />
//           </div>
//           <div>
//             <h3 className="text-lg font-semibold text-foreground">
//               System Health
//             </h3>
//             <p className="text-xs text-muted-foreground">
//               Real-time monitoring
//             </p>
//           </div>
//         </div>

//         <button
//           onClick={onOpenModal}
//           className="text-xs font-medium text-primary hover:text-primary/80 transition-colors flex items-center gap-1 px-3 py-1.5 rounded-md border border-transparent hover:border-accent/60 hover:bg-accent/20"
//         >
//           Monitor <ArrowRight className="w-3 h-3" />
//         </button>
//       </div>

//       {/* Uptime Card */}
//       <div className="bg-accent/40 rounded-xl border border-border p-5 mb-4 hover:border-primary/40 transition-colors">
//         <div className="flex items-center justify-between">
//           <div className="flex items-center gap-3">
//             <div className="w-11 h-11 rounded-lg bg-background border border-border flex items-center justify-center">
//               <CheckCircle className="w-5 h-5 text-ggray" />
//             </div>
//             <div>
//               <div className="text-3xl font-bold text-foreground">99.8%</div>
//               <div className="text-xs text-muted-foreground">
//                 Uptime (24h)
//               </div>
//             </div>
//           </div>
//           <div className="flex items-center gap-1">
//             <div className="w-2 h-2 rounded-full bg-ggray animate-pulse" />
//             <span className="text-[10px] text-muted-foreground">Live</span>
//           </div>
//         </div>
//       </div>

//       {/* Response Time */}
//       <div className="bg-accent/40 rounded-xl border border-border p-5 mb-4 hover:border-primary/40 transition-colors">
//         <div className="flex items-center gap-3">
//           <div className="w-11 h-11 rounded-lg bg-background border border-border flex items-center justify-center">
//             <Zap className="w-5 h-5 text-ggray" />
//           </div>
//           <div className="flex-1">
//             <div className="text-3xl font-bold text-foreground mb-1">
//               234ms
//             </div>
//             <div className="text-xs text-muted-foreground mb-3">
//               Avg Response Time
//             </div>
//             <div className="w-full h-1.5 bg-background rounded-full overflow-hidden">
//               <div className="h-full w-[23%] bg-gvio rounded-full" />
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* System Status */}
//       <div className="bg-accent/40 rounded-xl border border-border p-4 hover:border-primary/40 transition-colors">
//         <div className="flex items-center justify-between text-xs">
//           <div className="flex items-center gap-2">
//             <Server className="w-4 h-4 text-muted-foreground" />
//             <span className="text-muted-foreground">
//               All Systems Operational
//             </span>
//           </div>
//           <div className="flex items-center gap-1">
//             <div className="w-2.5 h-2.5 rounded-full bg-ggreen" />
//             <span className="text-ggreen font-medium">Healthy</span>
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// };

// export default SystemHealthCard;
