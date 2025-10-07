"use client"

import React from "react"

const Sparkline = ({
  data,
  trend,
  width = 80,
  height = 32,
}: {
  data: number[]
  trend: "up" | "down"
  width?: number
  height?: number
}) => {
  const max = Math.max(...data)
  const min = Math.min(...data)
  const range = max - min || 1

  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * width
      const y = height - ((value - min) / range) * height
      return `${x},${y}`
    })
    .join(" ")

  return (
    <div className="relative">
      <svg width={width} height={height} className="block" viewBox={`0 0 ${width} ${height}`}>
        <defs>
          <linearGradient id={`gradient-${trend}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={trend === "up" ? "#10b981" : "#ef4444"} stopOpacity="0.3" />
            <stop offset="100%" stopColor={trend === "up" ? "#10b981" : "#ef4444"} stopOpacity="0.1" />
          </linearGradient>
        </defs>

        {/* Fill area under the line */}
        <polygon fill={`url(#gradient-${trend})`} points={`0,${height} ${points} ${width},${height}`} />

        {/* Main trend line */}
        <polyline
          fill="none"
          stroke={trend === "up" ? "#10b981" : "#ef4444"}
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={points}
          className="drop-shadow-sm"
        />

        {/* Data points */}
        {data.map((value, index) => {
          const x = (index / (data.length - 1)) * width
          const y = height - ((value - min) / range) * height
          return (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="2"
              fill={trend === "up" ? "#10b981" : "#ef4444"}
              className="opacity-80"
            />
          )
        })}
      </svg>
    </div>
  )
}

export default Sparkline