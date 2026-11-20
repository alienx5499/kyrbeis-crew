import { resolve } from "node:path";
import type { ComponentType } from "react";
import type { CheckResult } from "./fixtures";

export type Card = { tone: "green" | "red"; text: string };
export type Cell = { kind: "clean" | "finding" | "empty"; checked_at?: string };

// Loaded at run time so a missing module fails the one test that needs it, not the whole file.
// vitest runs with the ui folder as the working directory (`pnpm test` in this package).
const srcDir = `${resolve(process.cwd(), "src")}/`;
const open = (name: string) => import(/* @vite-ignore */ `${srcDir}${name}`);

export const loadPage = async (): Promise<ComponentType> => (await open("StatusPage")).default;
export const loadCardState = async (): Promise<(r: CheckResult) => Card> =>
  (await open("cardState")).cardState;
export const loadStripCells = async (): Promise<(rs: CheckResult[]) => Cell[]> =>
  (await open("stripCells")).stripCells;
export const loadTheme = async (): Promise<Record<string, string>> => open("theme");
