// src/components/ShareButton.tsx
import React from 'react';
import { Share2 } from 'lucide-react';

interface ShareButtonProps {
  text: string;
}

const ShareButton: React.FC<ShareButtonProps> = ({ text }) => {
  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        text: text,
      }).catch(error => console.error('Error sharing:', error));
    } else {
      alert('Web Share API is not supported on this browser.');
    }
  };

  return (
    <button
      onClick={handleShare}
      className="p-1 text-gray-400 hover:text-white bg-gray-900 rounded-md transition-colors duration-200"
      aria-label="Share content"
      title="Share content"
    >
      <Share2 size={16} />
    </button>
  );
};

export default ShareButton;