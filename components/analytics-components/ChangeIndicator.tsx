"use client";

import { ArrowUp, ArrowDown, Minus } from "lucide-react";

interface ChangeIndicatorProps {
  value?: string | number | null;
  className?: string;
  inverse?: boolean; // When true, negative is good (still show down arrow, but color green)
}

const parseNumericChange = (raw: string | number | null | undefined) => {
  if (raw === null || raw === undefined) return { num: 0, hasValue: false };
  if (typeof raw === "number") return { num: raw, hasValue: true };
  const trimmed = String(raw).trim();
  if (
    !trimmed ||
    trimmed.toLowerCase() === "n/a" ||
    trimmed.toLowerCase() === "no data"
  ) {
    return { num: 0, hasValue: false };
  }
  const isNegative = /^-/.test(trimmed);
  const numeric = parseFloat(trimmed.replace(/[%+,]/g, ""));
  if (isNaN(numeric)) return { num: 0, hasValue: false };
  return {
    num: isNegative ? -Math.abs(numeric) : Math.abs(numeric),
    hasValue: true,
  };
};

export const ChangeIndicator = ({
  value,
  className = "text-xs",
  inverse = false,
}: ChangeIndicatorProps) => {
  const { num, hasValue } = parseNumericChange(value);

  let trend: "up" | "down" | "neutral" = "neutral";
  if (num > 0) trend = "up";
  else if (num < 0) trend = "down";

  const positiveIsGood = !inverse;
  const isGood =
    trend === "neutral" ? null : trend === (positiveIsGood ? "up" : "down");

  const bubbleClass =
    trend === "neutral"
      ? "bg-gray-100 dark:bg-gray-900/20"
      : isGood
      ? "bg-green-100 dark:bg-green-900/20"
      : "bg-red-100 dark:bg-red-900/20";

  const iconColor =
    trend === "neutral"
      ? "text-gray-600 dark:text-gray-400"
      : isGood
      ? "text-green-600 dark:text-green-400"
      : "text-red-600 dark:text-red-400";

  // Text color reflects good/bad considering inverse metrics
  const textColor =
    trend === "neutral"
      ? "text-gray-600 dark:text-gray-400"
      : isGood
      ? "text-green-600 dark:text-green-400"
      : "text-red-600 dark:text-red-400";

  // Preserve/format original string if provided; otherwise format from number
  const formatted = (() => {
    // Always format from parsed numeric value so we can enforce leading + for positives
    if (!hasValue) return "0%";
    const sign = num > 0 ? "+" : num < 0 ? "-" : "";
    return `${sign}${Math.abs(num).toFixed(1)}%`;
  })();

  return (
    <div className={`flex items-center justify-center gap-1 ${className}`}>
      <div
        className={`flex items-center justify-center w-5 h-5 rounded-full ${bubbleClass}`}
      >
        {trend === "up" ? (
          <ArrowUp className={`h-3 w-3 ${iconColor}`} />
        ) : trend === "down" ? (
          <ArrowDown className={`h-3 w-3 ${iconColor}`} />
        ) : (
          <Minus className={`h-3 w-3 ${iconColor}`} />
        )}
      </div>
      <span className={`${textColor}`}>{formatted}</span>
    </div>
  );
};

export default ChangeIndicator;
