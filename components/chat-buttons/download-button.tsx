import React from 'react';
import { Download } from 'lucide-react';

interface DownloadButtonProps {
  url: string | Blob;
  filename: string;
}

const DownloadButton: React.FC<DownloadButtonProps> = ({ url, filename }) => {
  const handleDownload = async () => {
    let downloadUrl: string;

    try {
      if (url instanceof Blob) {
        // If the URL is already a Blob, create a Blob URL directly
        downloadUrl = URL.createObjectURL(url);
      } else {
        // Fetch the data and create a Blob URL from the response
        const response = await fetch(url);
        const blob = await response.blob();
        downloadUrl = URL.createObjectURL(blob);
      }

      const a = document.createElement('a');
      a.target = '_blank';
      a.href = downloadUrl;
      a.download = filename;
      document.body.appendChild(a);

      // Programmatically click the anchor to start the download
      a.click();

      // Clean up the temporary elements and the Blob URL
      document.body.removeChild(a);

      // Important: Wait a moment before revoking the URL
      // This gives the browser time to process the download click
      setTimeout(() => {
        URL.revokeObjectURL(downloadUrl);
      }, 100);

    } catch (error) {
      console.error('Download failed:', error);
      // Fallback: If the fetch fails, try to use the original URL
      const a = document.createElement('a');
      a.href = typeof url === 'string' ? url : '';
      a.target = '_blank';
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
    }
  };

  return (
    <button
      onClick={handleDownload}
      className="p-1 text-gray-400 hover:text-white bg-gray-900 rounded-md transition-colors duration-200"
      aria-label="Download image"
      title="Download image"
    >
      <Download size={16} />
    </button>
  );
};

export default DownloadButton;