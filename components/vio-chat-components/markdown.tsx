// src/components/RobustMarkdownRenderer.tsx
import React from "react";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { oneDark } from "react-syntax-highlighter/dist/cjs/styles/prism";
import ShareButton from "../chat-buttons/share-button";
import CopyButton from "../chat-buttons/copy-button";
import DownloadButton from "../chat-buttons/download-button";
import ExportToSheetButton from "../chat-buttons/export-to-sheet";
import { Roboto } from "next/font/google";
import ImagePreview from "@/components/ui/image-preview";

const roboto = Roboto({
  weight: ["400", "700"],
  subsets: ["latin"],
  display: "swap",
});

interface RobustMarkdownRendererProps {
  content: string;
  className?: string;
}
const getNodeText = (node: any): string => {
  if (node.type === "text") {
    return node.value;
  }
  if (node.children) {
    return node.children.map(getNodeText).join("");
  }
  return "";
};

const SummaryCard: React.FC<{ content: string }> = React.memo(({ content }) => {
  return (
    <div className="bg-gray-800 rounded-lg p-4 border border-gray-500 mb-4">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h3: ({ node, ...props }) => (
            <h3
              className="!font-roboto text-xl font-semibold mb-2"
              {...props}
            />
          ),
          p: ({ node, ...props }) => (
            <p className="leading-normal text-sm" {...props} />
          ),
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
});

// Type guard to check if a node is an Element
const isElement = (
  node: any
): node is {
  type: "element";
  tagName: string;
  properties?: any;
  children: any[];
} => {
  return node && node.type === "element";
};

const RobustMarkdownRenderer: React.FC<RobustMarkdownRendererProps> = ({
  content,
  className = "",
}) => {
  return (
    <div
      style={{
        fontFamily: `system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto,
          'Helvetica Neue', Arial, 'Noto Sans', sans-serif,
          'Apple Color Emoji', 'Segoe UI Emoji', 'Segoe UI Symbol', 'Noto Color Emoji'`,
      }}
      className={`markdown-renderer text-[#E8E8E6] max-w-none ${roboto.className} ${className}`}
    >
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          h1: ({ node, ...props }) => (
            <h1
              className="!font-roboto text-[22px] font-bold mt-7 mb-4 leading-tight"
              {...props}
            />
          ),
          h2: ({ node, ...props }) => (
            <>
              <hr className="!font-roboto my-4 border-t border-gray-500" />
              <h2
                className="text-xl font-bold mt-7 mb-4 leading-tight"
                {...props}
              />
            </>
          ),
          h3: ({ node, ...props }) => (
            <>
              <hr className="!font-roboto my-3 border-t border-gray-500" />
              <h3
                className="!font-roboto text-lg font-bold mt-7 mb-4 leading-tight"
                {...props}
              />
            </>
          ),
          h4: ({ node, ...props }) => (
            <>
              <hr className="!font-roboto my-3 border-t border-gray-500" />
              <h4
                className="!font-roboto text-base font-bold mt-7 mb-4 leading-tight"
                {...props}
              />
            </>
          ),
          h5: ({ node, ...props }) => (
            <>
              <hr className="!font-roboto my-3 border-t border-gray-500" />
              <h5
                className="!font-roboto text-base font-bold mt-7 mb-4 leading-tight"
                {...props}
              />
            </>
          ),
          h6: ({ node, ...props }) => (
            <>
              <hr className="!font-roboto my-3 border-t border-gray-500" />
              <h6
                className="!font-roboto text-base font-bold mt-7 mb-4 leading-tight"
                {...props}
              />
            </>
          ),

          code({ node, className, children, ...props }: any) {
            const inline = (props as any).inline;
            const match = /language-(\w+)/.exec(className || "");
            const language = match ? match[1] : "text";

            if (inline) {
              return (
                <code
                  className="bg-gray-800 !font-google-code px-2 py-0.5 rounded text-sm border border-gray-700"
                  {...props}
                >
                  {children}
                </code>
              );
            }

            const codeString = String(children).replace(/\n$/, "");

            if (language === "summary") {
              return <SummaryCard content={codeString} />;
            }

            if (language === "json") {
              return (
                <div className="relative my-4 rounded-md border border-gray-500 bg-[#121212] p-4 text-sm overflow-x-auto">
                  <div className="absolute top-2 right-2 flex space-x-2">
                    {/* <ShareButton text={codeString} /> */}
                    <CopyButton content={codeString} />
                  </div>
                  <code className="!font-google-code">{codeString}</code>
                  <p className="mt-2 text-xs text-gray-400 italic">
                    This is a JSON object.
                  </p>
                </div>
              );
            }
            return (
              <div className="relative my-6">
                <div className="bg-gray-800 px-4 py-2 text-sm font-medium rounded-t-md border-b border-gray-500 text-white">
                  {language}
                  <div className="absolute top-2 right-2 flex space-x-2">
                    {/* <ShareButton text={codeString} /> */}
                    <CopyButton content={codeString} />
                  </div>
                </div>
                <SyntaxHighlighter
                  style={oneDark as any}
                  language={language}
                  showLineNumbers
                  PreTag="div"
                  {...props}
                  className="!m-0 !font-google-code rounded-b-md border border-gray-500"
                >
                  {codeString}
                </SyntaxHighlighter>
              </div>
            );
          },

          p: ({ node, ...props }) => {
            const firstChild = node?.children[0];
            const isCodeBlock =
              isElement(firstChild) &&
              ["code", "table", "img", "blockquote"].includes(
                firstChild.tagName
              );

            // Check for the inline property correctly on the node's properties
            if (
              node?.children.length === 1 &&
              isCodeBlock &&
              !firstChild.properties?.inline
            ) {
              return <React.Fragment>{props.children}</React.Fragment>;
            }
            return <p className=" mb-4 text-base leading-7" {...props} />;
          },

          // Tables
          table: ({ node, ...props }) => {
            const rows: string[][] = [];

            // Helper to recursively extract <tr> rows from any node
            const extractRows = (node: any) => {
              if (!node?.children) return;

              node.children.forEach((child: any) => {
                if (child.tagName === "tr") {
                  const cells = child.children
                    .map((cell: any) => {
                      const text = getNodeText(cell).trim();
                      return text
                        ? cell.tagName === "th"
                          ? `**${text}**`
                          : text
                        : null;
                    })
                    .filter((cell: string | null) => cell !== null); // Remove empty cells
                  rows.push(cells);
                } else {
                  extractRows(child); // Recurse into tbody, thead, etc.
                }
              });
            };

            extractRows(node);

            if (rows.length === 0 || !Array.isArray(rows[0])) {
              return (
                <div className="relative overflow-x-auto my-4 w-full border border-gray-700 rounded-md">
                  <table className="min-w-full table-auto" {...props} />
                </div>
              );
            }

            const columnCount = rows[0].length;
            const alignmentRow = Array(columnCount).fill(":------:");

            const markdownTableContent = [
              `| ${rows[0].join(" | ")} |`, // Header row
              `| ${alignmentRow.join(" | ")} |`, // Alignment row
              ...rows.slice(1).map((row) => `| ${row.join(" | ")} |`), // Data rows
            ].join("\n");

            return (
              <div className="relative overflow-x-auto my-4 w-full border border-gray-700 rounded-md">
                <div className="absolute top-2 right-2 flex space-x-2">
                  <CopyButton content={markdownTableContent} />
                </div>
                <table className="min-w-full table-auto" {...props} />
                <div className="p-2 text-right border-t border-gray-700">
                  <ExportToSheetButton tableContent={markdownTableContent} />
                </div>
              </div>
            );
          },
          thead: ({ node, ...props }) => (
            <thead className="bg-[#202222] font-bold" {...props} />
          ),
          th: ({ node, ...props }) => (
            <th
              className="px-3 py-3 text-left align-top font-semibold border-b border-gray-700 text-sm"
              {...props}
            />
          ),
          td: ({ node, ...props }) => (
            <td
              className="px-3 py-2 border-b border-gray-700 align-top text-sm"
              {...props}
            />
          ),
          tr: ({ node, ...props }) => (
            <tr
              className="[&>td]:last:border-b-0 [&>th]:last:border-b-0"
              {...props}
            />
          ),

          // Lists
          ul: ({ node, ...props }) => (
            <ul
              className="list-disc leading-7 mt-2 mb-4 space-y-1 pl-6"
              {...props}
            />
          ),
          li: ({ node, ...props }) => {
            const firstChild = node?.children[0];
            const classNameProp = isElement(firstChild)
              ? firstChild.properties?.className
              : null;

            const hasCheckbox =
              (typeof classNameProp === "string" &&
                classNameProp.includes("task-list-item-checkbox")) ||
              (Array.isArray(classNameProp) &&
                classNameProp.includes("task-list-item-checkbox"));

            if (isElement(firstChild) && hasCheckbox) {
              const checked = firstChild.properties?.checked;
              return (
                <li
                  className="flex items-start my-2 list-none text-sm"
                  {...props}
                >
                  <div className="mt-1">
                    <div
                      className={`w-4 h-4 border-2 rounded ${
                        checked
                          ? "bg-blue-500 border-blue-500"
                          : "border-gray-600"
                      } flex items-center justify-center`}
                    >
                      {checked && (
                        <svg
                          className="w-2.5 h-2.5 text-white"
                          viewBox="0 0 20 20"
                          fill="currentColor"
                        >
                          <path
                            fillRule="evenodd"
                            d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span
                    className={`${checked ? "line-through opacity-60" : ""}`}
                  >
                    {React.Children.toArray(props.children).slice(1)}
                  </span>
                </li>
              );
            }
            return <li className="my-2" {...props} />;
          },
          ol: ({ node, ...props }) => (
            <ol
              className="list-decimal leading-7 mt-2 mb-4 space-y-2 pl-5"
              {...props}
            />
          ),

          // Links
          a: ({ node, ...props }) => (
            <a
              className="underline underline-offset-2 hover:text-blue-400"
              target="_blank"
              rel="noopener noreferrer"
              {...props}
            />
          ),

          // Horizontal Rule
          hr: ({ node, ...props }) => (
            <hr className="my-8 border-t border-gray-500" {...props} />
          ),

          // Blockquotes
          blockquote: ({ node, ...props }) => {
            const pNode = node?.children[0];
            let blockquoteContent = "";

            if (
              isElement(pNode) &&
              pNode.children.length > 0 &&
              pNode.children[0].type === "text"
            ) {
              blockquoteContent = pNode.children[0].value;
            }

            return (
              <div className="relative">
                <blockquote
                  className="border-l-4 border-gray-500 pl-6 py-1 my-6 italic"
                  {...props}
                />
                <div className="absolute top-[-10px] right-2 flex space-x-2">
                  {/* <ShareButton text={blockquoteContent} /> */}
                  <CopyButton content={blockquoteContent} />
                </div>
              </div>
            );
          },

          // Images
          img: ({ node, ...props }) => {
            const { src = "", alt = "" } = props;

            let filename = "download.jpg";

            if (typeof src === "string") {
              filename = src.split("/").pop() || "download.jpg";
            }

            return (
              <ImagePreview src={String(src)} alt={String(alt)}>
                <span className="absolute top-2 right-2">
                  <DownloadButton url={String(src)} filename={filename} />
                </span>
              </ImagePreview>
            );
          },
        }}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
};

export default React.memo(RobustMarkdownRenderer);
