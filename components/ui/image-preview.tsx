"use client";

import React from "react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";

type ImagePreviewProps = {
  src: string;
  alt?: string;
  className?: string;
  children?: React.ReactNode;
  prompt?: string;
};

const ImagePreview: React.FC<ImagePreviewProps> = ({
  src,
  alt = "Image",
  className = "",
  children,
  prompt,
}) => {
  const [open, setOpen] = React.useState(false);

  return (
    <span className="relative inline-block">
      <img
        src={src}
        alt={alt}
        className={`cursor-zoom-in ${className}`}
        onClick={() => setOpen(true)}
        loading="lazy"
      />
      {children}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[98vw] md:max-w-[95vw] lg:max-w-[90vw] p-0 bg-transparent border-0 shadow-none">
          <DialogTitle className="sr-only">
            {alt || "Image preview"}
          </DialogTitle>
          <div className="w-full h-full flex items-center justify-center">
            <img
              src={src}
              alt={alt}
              className="block mx-auto max-w-[96vw] max-h-[92vh] object-contain"
              loading="lazy"
            />
          </div>
          {prompt ? (
            <div className="mt-3 px-4 text-center text-sm text-white/90">
              {prompt}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>
    </span>
  );
};

export default ImagePreview;
