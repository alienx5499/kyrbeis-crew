import { vi } from "vitest";

/** Stand-in for the runtime-provided `@kirocrew/app-sdk`. Tests set `api.get` and read the spies. */
export const api = { get: vi.fn() };
export const badge = vi.fn();
export const launch = vi.fn();

export const useAppApi = () => api;
export const useNavBadge = () => badge;
export const useChatLauncher = () => launch;
