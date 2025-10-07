// src/components/CopyButton.tsx
import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react'; // Import Lucide icons

interface CopyButtonProps {
  content: string;
}

const CopyButton: React.FC<CopyButtonProps> = ({ content }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(content).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000); // Reset button state after 2 seconds
    });
  };

  return (
    <button
      onClick={handleCopy}
      className="p-1 text-sm text-gray-400 hover:text-white bg-gray-900 rounded-md transition-colors duration-200"
      aria-label="Copy to clipboard"
      title="Copy to clipboard"
    >
      {copied ? (
        <Check size={16} className="text-green-500" />
      ) : (
        <Copy size={16} />
      )}
    </button>
  );
};

export default CopyButton;