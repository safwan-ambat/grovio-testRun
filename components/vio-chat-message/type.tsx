// types.ts
export interface Message {
  id: string;
  content: string;
  sender: "user" | "ai";
  // Add timestamp if it's part of your message structure, though not used directly in ChatMessageProps
  timestamp?: Date;
}

export interface ChatMessageProps {
  message: Message;
  isUser: boolean;
  isLast: boolean;
  models: Record<string, string>;
  selectedModel: string;
  isLoading: boolean;
  isThinking: boolean;
  copiedMessageId: string | null;
  regeneratingMessageId: string | null;
  handleCopyMessage: (content: string, id: string) => void;
  handleThumbsUp: (id: string) => void;
  handleThumbsDown: (id: string) => void;
  handleRegenerate: (id: string) => void;
}
