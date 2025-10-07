import React, { useCallback, useMemo } from "react";
import { X, Trash2, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Message, Mode, Model } from "@/app/(auth)/vio-mode/apiService";

// Interfaces
export interface ChatHistory {
  id: string;
  title: string;
  lastMessage: string;
  timestamp: Date;
  messages: Message[];
  mode: Mode;
  model: Model;
}

interface ChatHistorySidebarProps {
  isOpen: boolean;
  onClose: () => void;
  chatHistory: ChatHistory[];
  currentChatId: string | null;
  models: Record<Model, string>;
  onLoadChat: (chatId: string) => void;
  onDeleteChat: (chatId: string) => void;
  onClearAllHistory: () => void;
}

// Utility function: Memoize externally so it's not recreated in component
const formatTimestamp = (timestamp: Date): string => {
  const now = new Date();
  const diff = now.getTime() - timestamp.getTime();
  const minutes = Math.floor(diff / (1000 * 60));
  const hours = Math.floor(diff / (1000 * 60 * 60));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));

  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return timestamp.toLocaleDateString();
};

// Extracted ChatItem into a memoized component
const ChatItem = React.memo(
  ({
    chat,
    isActive,
    onLoadChat,
    onDeleteChat,
  }: {
    chat: ChatHistory;
    isActive: boolean;
    onLoadChat: (id: string) => void;
    onDeleteChat: (id: string, e: React.MouseEvent) => void;
  }) => {
    return (
      <div
        className={`group relative p-3 rounded-lg cursor-pointer transition-colors duration-200 ${
          isActive ? "bg-[#191A1A]" : "bg-none hover:bg-[#191A1A]"
        }`}
        onClick={() => onLoadChat(chat.id)}
      >
        <h3 className="text-white text-sm font-medium mb-1 line-clamp-2 pr-8">
          {chat.title}
        </h3>
        <div className="flex items-center justify-between">
          <span className="text-gray-500 text-xs">{formatTimestamp(chat.timestamp)}</span>
        </div>
        {/* Delete button */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="sm"
              className="absolute top-2 right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity text-gray-400 hover:text-red-400 hover:bg-red-900/20"
              onClick={(e) => onDeleteChat(chat.id, e)}
            >
              <Trash2 className="h-3 w-3" />
            </Button>
          </TooltipTrigger>
          <TooltipContent side="left">Delete chat</TooltipContent>
        </Tooltip>
      </div>
    );
  }
);

const ChatHistorySidebar: React.FC<ChatHistorySidebarProps> = React.memo(
  ({ isOpen, onClose, chatHistory, currentChatId, onLoadChat, onDeleteChat, onClearAllHistory }) => {
    
    const handleDeleteChat = useCallback(
      (chatId: string, e: React.MouseEvent) => {
        e.stopPropagation();
        onDeleteChat(chatId);
      },
      [onDeleteChat]
    );

    const historyContent = useMemo(() => {
      if (chatHistory.length === 0) {
        return (
          <div className="text-center py-8">
            <MessageSquare className="h-12 w-12 text-gray-600 mx-auto mb-3" />
            <p className="text-gray-400 text-sm">No chat history yet</p>
            <p className="text-gray-500 text-xs mt-1">
              Start a conversation to see your history here
            </p>
          </div>
        );
      }
      return chatHistory.map((chat) => (
        <ChatItem
          key={chat.id}
          chat={chat}
          isActive={currentChatId === chat.id}
          onLoadChat={onLoadChat}
          onDeleteChat={handleDeleteChat}
        />
      ));
    }, [chatHistory, currentChatId, onLoadChat, handleDeleteChat]);

    return (
      <>
        {/* Sidebar */}
        <div
          className={`fixed top-0 right-0 h-full w-80 bg-[#202222] shadow-lg transform transition-transform duration-300 ease-in-out z-50 flex flex-col ${
            isOpen ? "translate-x-0" : "translate-x-full"
          }`}
        >
          {/* Header - Fixed */}
          <div className="flex-shrink-0 flex items-center justify-between p-4 border-b border-gray-800">
            <h2 className="text-lg font-semibold text-white">Chat History</h2>
            <Button
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-gray-400 hover:text-white hover:bg-gray-800"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* History List - Scrollable */}
          <div className="flex-1 overflow-y-auto">
            <div className="p-4 space-y-1">
              {historyContent}
            </div>
          </div>

          {/* Footer - Fixed */}
          <div className="flex-shrink-0 p-4 border-t border-gray-800">
            <Button
              variant="outline"
              size="sm"
              className="w-full border-gray-700 text-gray-300 hover:bg-gray-800 hover:text-white"
              onClick={onClearAllHistory}
              disabled={chatHistory.length === 0}
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Clear All History
            </Button>
          </div>
        </div>

        {/* Overlay */}
        {isOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40"
            onClick={onClose}
          />
        )}

        {/* Custom CSS for line clamping */}
        <style jsx>{`
          .line-clamp-2 {
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
        `}</style>
      </>
    );
  }
);

export default ChatHistorySidebar;