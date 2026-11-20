// Types for the runtime-provided host module; the build marks it external.
declare module "@kirocrew/app-sdk" {
  export function useAppApi(): { get(path: string): Promise<unknown> };
  export function useNavBadge(): (count: number) => void;
  export function useChatLauncher(): (agent: string, ...rest: unknown[]) => void;
}

declare module "*.png" {
  const src: string;
  export default src;
}
