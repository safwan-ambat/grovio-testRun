// import type React from "react";

// interface WelcomeScreenProps {
//   selectedModel: string;
//   models: Record<string, string>;
//   onSuggestionClick: (suggestion: string) => void;
// }

// // Agent buttons with custom image paths
// const agentButtons = [
//   {
//     icon: "/images/vioIcons/question.svg", // or .png, .webp, etc.
//     label: "Ask Anything",
//     isNew: false,
//   },
//   {
//     icon: "/images/vioIcons/craft2.svg",
//     label: "Craft Content",
//     isNew: false,
//   },
//   {
//     icon: "/images/vioIcons/community.svg",
//     label: "Manage Community",
//     isNew: false,
//   },
//   {
//     icon: "/images/vioIcons/growth.svg",
//     label: "Plan Growth",
//     isNew: false,
//   },
//   {
//     icon: "/images/vioIcons/analyse.svg",
//     label: "Analyze Data",
//     isNew: false,
//   },
// ];

// export default function WelcomeScreen({
//   selectedModel,
//   models,
//   onSuggestionClick,
// }: WelcomeScreenProps) {
//   return (
//     <div className="flex flex-col items-center justify-center h-full p-8 max-w-4xl mx-auto">
//       <div className="text-center mb-[40px] justify-center mx-auto">
//         <img
//           src="/images/logoIcon.webp"
//           className="h-16 w-max-fit pb-4 mx-auto"
//           alt="Vio Icon"
//         />
//         <h2 className="text-3xl font-medium text-gray-900 dark:text-gray-100 mb-4">
//           Hello! How can I help you today?
//         </h2>
//       </div>
//     </div>
//   );
// }
