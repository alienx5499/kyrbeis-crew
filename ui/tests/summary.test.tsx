// @vitest-environment jsdom
// The page summary, short ledger ids and the empty and error states.
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it } from "vitest";
import { api } from "./support/app-sdk";
import { cleanResult, findingResult, statusBody } from "./support/fixtures";
import { loadPage } from "./support/load";

const UUID = "7c7f48f8-1d8f-493d-803c-5ef0516b1f9a";

beforeEach(() => api.get.mockReset());
afterEach(cleanup);

async function mount() {
  const StatusPage = await loadPage();
  return render(<StatusPage />);
}

it("sums up the ledgers watched, the open findings and the last check", async () => {
  api.get.mockResolvedValue(
    statusBody([cleanResult("acme", "2026-10-31T02:07:00Z"), findingResult("beta", 3)]),
  );
  await mount();
  expect((await screen.findByTestId("stat-ledgers")).textContent).toContain("2");
  expect(screen.getByTestId("stat-open").textContent).toContain("1");
  expect(screen.getByTestId("stat-open").getAttribute("data-tone")).toBe("red");
  expect(screen.getByTestId("stat-last").textContent).toContain("03:00");
  expect(screen.getByTestId("verdict").textContent).toBe("1 of 2 ledgers changed without a record");
});

it("shows a long ledger id short, with the full id kept in the title", async () => {
  api.get.mockResolvedValue(statusBody([cleanResult(UUID)]));
  await mount();
  const id = await screen.findByTestId("ledger-id");
  expect(id.textContent).toBe("7c7f48f8");
  expect(id.getAttribute("title")).toBe(UUID);
});

it("says what to do when no ledger has been checked yet", async () => {
  api.get.mockResolvedValue({ ledgers: {} });
  await mount();
  expect(await screen.findByText(/No ledger has been checked yet/)).toBeTruthy();
  expect(screen.getByText(/ledgers/i, { selector: "code" })).toBeTruthy();
});

it("says plainly when the status service does not answer", async () => {
  // A plain function, not vi.fn: vitest's mock tracking reports a handled rejection as unhandled.
  const real = api.get;
  (api as { get: unknown }).get = () => Promise.reject(new Error("down"));
  try {
    const { container } = await mount();
    await waitFor(() => expect(container.querySelector('[role="alert"]')).not.toBeNull());
    expect(container.textContent).toContain("did not answer");
    expect(screen.getByTestId("verdict").textContent).toBe("Status unavailable");
  } finally {
    (api as { get: unknown }).get = real;
  }
});
