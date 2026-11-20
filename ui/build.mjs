import { fileURLToPath } from "node:url";
import { build } from "esbuild";

export const externals = [
  "react",
  "react-dom",
  "react/jsx-runtime",
  "lucide-react",
  "@kirocrew/app-sdk",
];
export const outfile = "dist/index.mjs";

const root = fileURLToPath(new URL(".", import.meta.url));

export async function run() {
  await build({
    absWorkingDir: root,
    entryPoints: ["src/StatusPage.tsx"],
    outfile,
    bundle: true,
    format: "esm",
    platform: "browser",
    jsx: "automatic",
    external: externals,
    // The logo ships inside the bundle: the host serves only dist/index.mjs.
    loader: { ".png": "dataurl" },
  });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await run();
