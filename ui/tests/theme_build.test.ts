import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { loadTheme } from "./support/load";

const uiDir = fileURLToPath(new URL("..", import.meta.url));

describe("theme", () => {
  // proves C6.8
  it("uses limestone, ink, amber and scar red", async () => {
    const { amber, ink, limestone, scarRed } = await loadTheme();
    expect(limestone).toBe("#e4e5e3");
    expect(ink).toBe("#14161c");
    expect(amber).toMatch(/^#[0-9a-f]{6}$/i);
    expect(scarRed).toMatch(/^#[0-9a-f]{6}$/i);
    expect(amber).not.toBe(scarRed);
  });
});

describe("build", () => {
  // proves C6.9
  it("marks the five host modules external and writes ui/dist/index.mjs", async () => {
    const mod = await import(/* @vite-ignore */ `${uiDir}build.mjs`);
    expect([...mod.externals].sort()).toEqual(
      ["@kirocrew/app-sdk", "lucide-react", "react", "react-dom", "react/jsx-runtime"].sort(),
    );
    expect(mod.outfile.replaceAll("\\", "/")).toMatch(/ui\/dist\/index\.mjs$|^dist\/index\.mjs$/);
  });

  // proves C6.9
  it("exposes a build script in package.json that runs build.mjs", () => {
    const pkg = JSON.parse(readFileSync(`${uiDir}package.json`, "utf8"));
    expect(pkg.scripts?.build ?? "").toContain("build.mjs");
  });
});
