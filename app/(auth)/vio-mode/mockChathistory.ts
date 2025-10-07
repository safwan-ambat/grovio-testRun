import { ChatHistory } from "@/components/vio-chat-components/chatHistory";

// Mock chat history data - replace with actual data from your backend
export const mockChatHistory: ChatHistory[] = [
  {
    id: "1",
    title: "Marketing Strategy Discussion",
    lastMessage: "",
    timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 minutes ago
    messages: [],
    mode: "chat",
    model: "gpt-4o",
  },
  {
    id: "2",
    title: "Community Management Tips",
    lastMessage: "",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 2), // 2 hours ago
    messages: [],
    mode: "agent",
    model: "grovio-core",
  },
  {
    id: "3",
    title: "Data Analysis Request",
    lastMessage: "",
    timestamp: new Date(Date.now() - 1000 * 60 * 60 * 24), // 1 day ago
    messages: [],
    mode: "chat",
    model: "grovio-core",
  },
];
