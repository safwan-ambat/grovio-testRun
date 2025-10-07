import { useState } from "react";
import { Badge } from "@/components/ui/badge";
import {
  Heart,
  MessageCircle,
  Repeat2,
  BarChart3,
  ChevronDown,
  ChevronUp,
} from "lucide-react";

interface TopPerformingContentProps {
  data: any;
  dateRange: string;
}

const getTypeColor = (type: string) => {
  switch (type) {
    case "text":
      return "bg-muted";
    case "thread":
      return "bg-muted";
    case "image":
      return "bg-muted";
    default:
      return "bg-muted";
  }
};

export const TopPerformingContent: React.FC<TopPerformingContentProps> = ({
  data,
  dateRange,
}) => {
  const [isExpanded, setIsExpanded] = useState(false);

  const contentToUse = Array.isArray(data?.topContent) ? data.topContent : [];

  if (contentToUse.length === 0) {
    return null;
  }

  const displayedContent = isExpanded ? contentToUse : contentToUse.slice(0, 3);

  return (
    <div className="analytics-card ">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <h4 className="">Top Performing Content</h4>
        <span className="text-xs text-muted-foreground">
          {`${contentToUse.length} tweets analyzed (${dateRange})`}
        </span>
      </div>

      {/* Cards */}
      <div className="space-y-4">
        {displayedContent.map((item, index) => (
          <a
            key={item.id}
            href={item.tweetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`group flex items-start gap-3 p-4 rounded-xl border border-border/50 
              hover:border-primary/20 hover:shadow-md transition-all duration-200 
              bg-card hover:bg-accent/5`}
          >
            {/* Rank number */}
            <div
              className={`w-7 h-7 rounded-full ${getTypeColor(item.type)} 
                flex items-center justify-center text-foreground text-xs bg-gblack`}
            >
              {index + 1}
            </div>

            {/* Content */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-2">
                <Badge variant="outline" className="text-xs capitalize">
                  {item.type}
                </Badge>
                <span className="text-xs text-muted-foreground">
                  {item.date}
                </span>
              </div>

              <p
                className="text-sm font-medium text-foreground mb-3 line-clamp-3 
                 transition-colors"
              >
                {item.content}
              </p>

              {/* Engagement */}
              <div className="flex items-center gap-4 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Heart className="w-3.5 h-3.5" />
                  <span>{item.likes}</span>
                </div>
                <div className="flex items-center gap-1">
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>{item.comments}</span>
                </div>
                <div className="flex items-center gap-1">
                  <Repeat2 className="w-3.5 h-3.5" />
                  <span>{item.shares}</span>
                </div>
                <div className="flex items-center gap-1">
                  <BarChart3 className="w-3.5 h-3.5" />
                  <span>{item.views}</span>
                </div>
              </div>
            </div>

            {/* Engagement % with progress */}
            <div className="text-right w-16">
              <div className="text-sm font-semibold text-foreground">
                {item.engagement}
              </div>
              <div className="text-[11px] text-muted-foreground">
                Engagement
              </div>
              <div className="mt-1 w-full h-1 bg-white/20 rounded-full overflow-hidden">
                <div
                  className="h-1 bg-white/60"
                  style={{ width: item.engagement }}
                />
              </div>
            </div>
          </a>
        ))}

        {/* Show more/less */}
        {contentToUse.length > 3 && (
          <button
            onClick={() => setIsExpanded(!isExpanded)}
            className="w-full mt-4 p-2 text-sm text-muted-foreground hover:text-foreground 
              transition-colors duration-200 flex items-center justify-center gap-2 
              border border-border/50 rounded-lg hover:border-border bg-card hover:bg-accent/5"
          >
            {isExpanded ? (
              <>
                <span>Show less</span>
                <ChevronUp className="w-4 h-4" />
              </>
            ) : (
              <>
                <span>Show {contentToUse.length - 3} more</span>
                <ChevronDown className="w-4 h-4" />
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
};
