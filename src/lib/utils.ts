import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merge Tailwind CSS classes with intelligent conflict resolution.
 * Combines clsx's conditional class joining with tailwind-merge's
 * duplicate / conflicting utility resolution.
 */
export function cn(...inputs: ClassValue[]): string {
  return twMerge(clsx(inputs));
}

/* ============================================================================
   Date & Time Formatters
   ============================================================================ */

const DATE_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

const DATE_TIME_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/**
 * Format a Date (or ISO string) into a human-readable string.
 * Example: "Jun 25, 2026"
 */
export function formatDate(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return DATE_FORMATTER.format(d);
}

/**
 * Format a Date (or ISO string) into a human-readable date-time string.
 * Example: "Jun 25, 2026, 2:43 AM"
 */
export function formatDateTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Invalid date";
  return DATE_TIME_FORMATTER.format(d);
}

const RELATIVE_UNITS: Array<[number, Intl.RelativeTimeFormatUnit]> = [
  [60, "second"],
  [3600, "minute"],
  [86400, "hour"],
  [604800, "day"],
  [2592000, "week"],
  [31536000, "month"],
  [Infinity, "year"],
];

const RELATIVE_FORMATTER = new Intl.RelativeTimeFormat("en", {
  numeric: "auto",
  style: "long",
});

/**
 * Format a Date (or ISO string) as a relative time string.
 * Examples: "just now", "5 minutes ago", "3 days ago", "last month"
 */
export function formatRelativeTime(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (Number.isNaN(d.getTime())) return "Invalid date";

  const elapsed = (d.getTime() - Date.now()) / 1000; // seconds (negative = past)
  const absElapsed = Math.abs(elapsed);

  // Less than 10 seconds → "just now"
  if (absElapsed < 10) return "just now";

  for (const [threshold, unit] of RELATIVE_UNITS) {
    if (absElapsed < threshold) {
      const divisor =
        unit === "second"
          ? 1
          : unit === "minute"
            ? 60
            : unit === "hour"
              ? 3600
              : unit === "day"
                ? 86400
                : unit === "week"
                  ? 604800
                  : unit === "month"
                    ? 2592000
                    : 31536000;
      const value = Math.round(elapsed / divisor);
      return RELATIVE_FORMATTER.format(value, unit);
    }
  }

  return formatDate(d);
}

/* ============================================================================
   String Utilities
   ============================================================================ */

/**
 * Truncate a string to `length` characters, appending "…" if truncated.
 */
export function truncate(str: string, length: number): string {
  if (length <= 0) return "";
  if (str.length <= length) return str;
  return str.slice(0, length).trimEnd() + "…";
}

/* ============================================================================
   Number / Currency Formatters
   ============================================================================ */

const CURRENCY_FORMATTER = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Format a number as USD currency.
 * Example: formatCurrency(1234.5) → "$1,234.50"
 */
export function formatCurrency(amount: number): string {
  return CURRENCY_FORMATTER.format(amount);
}

const COMPACT_FORMATTER = new Intl.NumberFormat("en-US", {
  notation: "compact",
  compactDisplay: "short",
  maximumFractionDigits: 1,
});

/**
 * Format a number with compact notation.
 * Examples: 1200 → "1.2K", 1500000 → "1.5M"
 */
export function formatNumber(num: number): string {
  if (Math.abs(num) < 1000) {
    return num.toLocaleString("en-US");
  }
  return COMPACT_FORMATTER.format(num);
}

/**
 * Format a token count with appropriate suffix.
 * Examples: 500 → "500", 1500 → "1.5K", 1200000 → "1.2M"
 */
export function formatTokenCount(count: number): string {
  if (count < 0) return "0";
  if (count < 1000) return count.toString();
  if (count < 1_000_000) {
    const k = count / 1000;
    return `${Number.isInteger(k) ? k.toFixed(0) : k.toFixed(1)}K`;
  }
  const m = count / 1_000_000;
  return `${Number.isInteger(m) ? m.toFixed(0) : m.toFixed(1)}M`;
}

/**
 * Format latency in milliseconds to a human-readable string.
 * Examples: 45 → "45ms", 1200 → "1.2s", 65000 → "1m 5s"
 */
export function formatLatency(ms: number): string {
  if (ms < 0) return "0ms";
  if (ms < 1000) return `${Math.round(ms)}ms`;
  if (ms < 60_000) {
    const seconds = ms / 1000;
    return `${seconds % 1 === 0 ? seconds.toFixed(0) : seconds.toFixed(1)}s`;
  }
  const minutes = Math.floor(ms / 60_000);
  const seconds = Math.round((ms % 60_000) / 1000);
  return seconds > 0 ? `${minutes}m ${seconds}s` : `${minutes}m`;
}

/* ============================================================================
   ID Generation
   ============================================================================ */

/**
 * Generate a globally unique identifier.
 * Uses `crypto.randomUUID()` which is available in all modern runtimes
 * (Node 19+, Edge Runtime, all modern browsers).
 */
export function generateId(): string {
  return crypto.randomUUID();
}

/* ============================================================================
   Async Helpers
   ============================================================================ */

/**
 * Returns a promise that resolves after `ms` milliseconds.
 */
export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/* ============================================================================
   Type Guards & Assertions
   ============================================================================ */

/**
 * Exhaustive check helper for switch/if-else chains.
 * TypeScript will error if a case is unhandled.
 */
export function exhaustive(_value: never): never {
  throw new Error(`Unhandled discriminated union member: ${JSON.stringify(_value)}`);
}
