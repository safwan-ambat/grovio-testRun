import React from "react";
import ZeroDepMarkdownRenderer from "@/components/vio-chat-components/markdown";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Copy, ThumbsUp, ThumbsDown, RotateCcw } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { ChatMessageProps } from "./type";

const ChatMessage: React.FC<ChatMessageProps> = React.memo(
  ({
    message,
    isUser,
    isLast,
    models,
    selectedModel,
    isLoading,
    isThinking,
    copiedMessageId,
    regeneratingMessageId,
    handleCopyMessage,
    handleThumbsUp,
    handleThumbsDown,
    handleRegenerate,
  }) => {
    if (isUser) {
      return (
        <div className="flex justify-end w-full">
          <div className="max-w-[80%] min-w-0">
            <div className="bg-[#202222] text-white p-2 rounded-xl w-full min-w-0 overflow-hidden">
              <div className="text-white flex items-center leading-relaxed min-w-0 w-full">
                <ZeroDepMarkdownRenderer
                  content={message.content}
                  className="user-message-markdown"
                />
              </div>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="flex items-start gap-4 pb-6 w-full min-w-0">
        <Avatar className="h-8 w-8 flex-shrink-0">
          <div className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-600">
            <img
              src="/images/vio-icon.svg" // update path if needed
              className="h-5 w-5"
              alt="Vio Icon"
            />
          </div>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-900 dark:text-gray-100 mb-2">
            {models[selectedModel]}
          </div>
          {isLast && isLoading && !message.content.trim() ? (
            <div className="flex items-center gap-2 text-gray-500">
              <div className="flex gap-1">
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "0ms" }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "150ms" }} />
                <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: "300ms" }} />
              </div>
              <span className="text-sm">{isThinking ? "Thinking..." : "Generating response..."}</span>
            </div>
          ) : (
            <>
              <div className="mb-4 w-full min-w-0 overflow-hidden">
                <ZeroDepMarkdownRenderer content={message.content} />
              </div>
              {message.content.trim() && (
                <div className="flex items-center gap-2">
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleCopyMessage(message.content, message.id)}
                      >
                        {copiedMessageId === message.id ? (
                          <span className="text-green-600 text-xs">✓</span>
                        ) : (
                          <Copy className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>{copiedMessageId === message.id ? "Copied!" : "Copy"}</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-green-600"
                        onClick={() => handleThumbsUp(message.id)}
                      >
                        <ThumbsUp className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Good response</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0 hover:text-red-600"
                        onClick={() => handleThumbsDown(message.id)}
                      >
                        <ThumbsDown className="h-4 w-4" />
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Poor response</TooltipContent>
                  </Tooltip>

                  <Tooltip>
                    <TooltipTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                        onClick={() => handleRegenerate(message.id)}
                        disabled={regeneratingMessageId === message.id}
                      >
                        {regeneratingMessageId === message.id ? (
                          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
                        ) : (
                          <RotateCcw className="h-4 w-4" />
                        )}
                      </Button>
                    </TooltipTrigger>
                    <TooltipContent>Regenerate</TooltipContent>
                  </Tooltip>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    );
  }
);

export default ChatMessage;

