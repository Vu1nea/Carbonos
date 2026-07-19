import type { BudgetStatus } from "./types";

/**
 * Heat colour for a value on a 0→max scale: green when low, amber→red as it
 * approaches/exceeds max. Presentation helper only (no data).
 */
export function heatFor(value: number, max: number): string {
  const t = Math.max(0, Math.min(1, max > 0 ? value / max : 0));
  const hue = 145 - t * 115; // 145 (green) → 30 (red)
  return `oklch(0.68 0.15 ${hue.toFixed(0)})`;
}

/** Tailwind classes for a budget status badge. */
export function statusColor(status: BudgetStatus): string {
  switch (status) {
    case "green":
      return "bg-sage/30 text-bark";
    case "yellow":
      return "bg-clay/20 text-clay";
    case "red":
      return "bg-danger/15 text-danger";
  }
}

/** Initials from a full name, e.g. "Alice Chen" → "AC". */
export function initials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

/** Whole days remaining in the current calendar month (inclusive of today). */
export function daysLeftInMonth(now: Date = new Date()): number {
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return end.getDate() - now.getDate() + 1;
}

/** Shared donut / series colour palette. */
export const chartColors = [
  "oklch(0.771 0.104 122)",
  "oklch(0.622 0.062 55)",
  "oklch(0.415 0.028 55)",
  "oklch(0.908 0.058 118)",
  "oklch(0.75 0.14 75)",
  "oklch(0.62 0.14 145)",
  "oklch(0.58 0.19 30)",
];

/** Turn a developer name/id into a URL-safe slug and back. */
export function toDevSlug(name: string): string {
  return encodeURIComponent(name);
}
export function fromDevSlug(slug: string): string {
  return decodeURIComponent(slug);
}
