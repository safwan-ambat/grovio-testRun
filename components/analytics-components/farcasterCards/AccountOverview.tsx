// import { Calendar, Download } from "lucide-react";
// import { Button } from "@/components/ui/button";
// import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
// import { useState, useEffect } from "react";

// const timeFilters = [
//   { label: "1D", value: "1d" },
//   { label: "7D", value: "7d" },
//   { label: "30D", value: "30d" },
//   { label: "90D", value: "90d" },
// ];

// interface AccountOverviewProps {
//   data?: any;
//   dateRange?: string;
// }

// export function AccountOverview({ data, dateRange }: AccountOverviewProps) {
//   const [activeFilter, setActiveFilter] = useState("7d");

//   // Sync with external dateRange prop
//   useEffect(() => {
//     if (dateRange) {
//       setActiveFilter(dateRange);
//     }
//   }, [dateRange]);

//   return (
//     <div className="">
//       <div className="flex flex-row items-center justify-between">
//         <h2 className="text-2xl font-semibold">
//           Account Overview
//         </h2>
//         <div className="flex items-center gap-3">
//           {/* ToggleGroup for filters */}
//           {/* <ToggleGroup
//             type="single"
//             value={activeFilter}
//             onValueChange={(val) => val && setActiveFilter(val)}
//             className="border rounded-lg"
//           >
//             {timeFilters.map((filter) => (
//               <ToggleGroupItem
//                 key={filter.value}
//                 value={filter.value}
//                 className="px-3 py-1 text-sm"
//               >
//                 {filter.label}
//               </ToggleGroupItem>
//             ))}
//           </ToggleGroup> */}

//           {/* Action buttons */}
//           {/* <Button variant="outline" size="icon">
//             <Calendar className="h-4 w-4" />
//           </Button>
//           <Button variant="outline" size="icon">
//             <Download className="h-4 w-4" />
//           </Button> */}
//         </div>
//       </div>

//       <div className="">
//         {/* You can later drop key metrics/summary here */}
//         {/* <div className="text-sm text-muted-foreground">
//           Showing insights for <span className="font-medium">{activeFilter}</span>
//         </div> */}
//       </div>
//     </div>
//   );
// }