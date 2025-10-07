import type React from "react";

interface SparklineProps {
  data: number[];
  trend: "up" | "down";
  width?: number;
  height?: number;
}

export const Sparkline: React.FC<SparklineProps> = ({
  data,
  trend,
  width = 48,
  height = 20,
}) => {
  // Filter out NaN, null, undefined values and ensure we have valid numbers
  const validData = data.filter(
    (value) => typeof value === "number" && !isNaN(value) && isFinite(value)
  );

  // If no valid data, use default values
  if (validData.length === 0) {
    validData.push(0, 1, 0.5); // Default sparkline data
  }

  const max = Math.max(...validData);
  const min = Math.min(...validData);
  const range = max - min || 1;

  const points = validData
    .map((value, index) => {
      const x = (index / (validData.length - 1)) * width;
      const y = height - ((value - min) / range) * height;
      return `${x},${y}`;
    })
    .join(" ");

  return (
    <div className="flex-shrink-0">
      <svg
        width={width}
        height={height}
        className="block"
        viewBox={`0 0 ${width} ${height}`}
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <pattern id="grid" width="8" height="4" patternUnits="userSpaceOnUse">
            <path
              d="M 8 0 L 0 0 0 4"
              fill="none"
              stroke="currentColor"
              strokeWidth="0.2"
              opacity="0.1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#grid)" />
        <polyline
          fill="none"
          stroke={trend === "up" ? "#10b981" : "#ef4444"}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="drop-shadow-sm"
        />
        {validData.map((value, index) => {
          const x = (index / (validData.length - 1)) * width;
          const y = height - ((value - min) / range) * height;
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="1"
              fill={trend === "up" ? "#10b981" : "#ef4444"}
              className="opacity-60"
            />
          );
        })}
      </svg>
    </div>
  );
};
