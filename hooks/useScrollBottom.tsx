// hooks/useScrollToBottom.ts - Updated for virtualizer

import { useRef, useEffect, useState, useCallback } from 'react';
import { Message } from '@/app/(auth)/vio-mode/apiService';
import { Virtualizer } from '@tanstack/react-virtual';

interface UseScrollToBottomReturn {
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
  messagesContainerRef: React.RefObject<HTMLDivElement | null>;
  isUserAtBottom: boolean;
  handleScroll: () => void;
  scrollToBottom: (force?: boolean) => void;
}

export const useScrollToBottom = (
  messages: Message[],
  isLoading: boolean,
  rowVirtualizer: Virtualizer<HTMLDivElement, Element> | null,
  messagesContainerRef: React.RefObject<HTMLDivElement | null>
): UseScrollToBottomReturn => {
  const [isUserAtBottom, setIsUserAtBottom] = useState(true);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Check if user is at bottom of chat
  const checkIfUserAtBottom = () => {
    if (!messagesContainerRef.current) return true;

    const container = messagesContainerRef.current;
    const threshold = 100; // pixels from bottom
    const isAtBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      threshold;

    setIsUserAtBottom(isAtBottom);
    return isAtBottom;
  };

  // Handle scroll events to track user position
  const handleScroll = () => {
    checkIfUserAtBottom();
  };

  // Scroll to bottom logic adapted for virtualizer
  const scrollToBottom = useCallback((force = false) => {

    if (rowVirtualizer && (force || isUserAtBottom)) {
      setTimeout(() => {
        rowVirtualizer.scrollToIndex(messages.length + 1, { align: 'end'});
      }, 50)
      
    }
  }
  , [rowVirtualizer, messages.length, isUserAtBottom]);

  // Smart scrolling - only scroll to bottom for new user messages when not loading.
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];

    // Only scroll to bottom for new user messages (not during streaming)
    if (lastMessage && lastMessage.sender === "user" && !isLoading) {
      setTimeout(() => scrollToBottom(true), 100); // Small delay to ensure proper rendering
    }
    // Don't auto-scroll during streaming - let user control their viewing position
  }, [messages, isLoading]);

  // Use this for initial render to scroll to bottom
  useEffect(() => {
    const container = messagesContainerRef.current;
    if (container) {
      // Set initial scroll position
      checkIfUserAtBottom();
    }
  }, []);

  return {
    messagesEndRef,
    messagesContainerRef,
    isUserAtBottom,
    handleScroll,
    scrollToBottom,
  };
};