import type { Tone } from "./cardState";
import { amber } from "./theme";

/** Host tokens follow light and dark; the host has no amber token, so amber marks with a bar and keeps strong text. */
export const TONE_TEXT: Record<Tone | "neutral", string> = {
  neutral: "text-muted",
  green: "text-ok",
  amber: "text-text-strong",
  red: "text-danger",
};

export const CELL_CLASS = { clean: "bg-ok", finding: "bg-danger", empty: "bg-muted/30" } as const;
export const INCOMPLETE_STYLE = { background: amber } as const;
