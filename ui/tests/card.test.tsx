// @vitest-environment jsdom
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { api, badge, launch } from "./support/app-sdk";
import { cleanResult, findingResult, statusBody } from "./support/fixtures";
import { loadPage } from "./support/load";

beforeEach(() => {
  api.get.mockReset();
  badge.mockReset();
  launch.mockReset();
});
afterEach(cleanup);

async function mount() {
  const StatusPage = await loadPage();
  return render(<StatusPage />);
}

function serve(results: ReturnType<typeof cleanResult>[]) {
  api.get.mockResolvedValue(statusBody(results));
}

describe("status page cards", () => {
  // proves C6.1
  it("shows one card per ledger", async () => {
    serve([cleanResult("acme"), cleanResult("agent-actions"), findingResult("beta", 3)]);
    await mount();
    expect(await screen.findAllByTestId("ledger-card")).toHaveLength(3);
  });

  // proves C6.2
  it("clean_ledger_card_is_green", async () => {
    serve([cleanResult("acme", "2026-10-31T02:07:00Z")]);
    await mount();
    const card = await screen.findByTestId("ledger-card");
    expect(card.getAttribute("data-tone")).toBe("green");
    expect(card.textContent).toContain("Intact, checked 02:07");
  });

  // proves C6.3
  it("finding_card_shows_seq", async () => {
    serve([findingResult("acme", 42)]);
    await mount();
    const card = await screen.findByTestId("ledger-card");
    expect(card.getAttribute("data-tone")).toBe("red");
    expect(card.textContent).toContain("Changed without a record: seq 42");
  });

  // proves C6.5
  it("shows the latest incident note", async () => {
    serve([findingResult("acme", 42, "acme seq 42 revision_hash_mismatch, anchor pending")]);
    await mount();
    const note = await screen.findByTestId("incident-note");
    expect(note.textContent).toContain("acme seq 42 revision_hash_mismatch, anchor pending");
  });

  // proves C6.10
  it("makes no claim of prevention", async () => {
    serve([cleanResult("acme"), findingResult("beta", 1)]);
    const { container } = await mount();
    await screen.findAllByTestId("ledger-card");
    expect(container.textContent ?? "").not.toMatch(/prevent|immutab|tamper-proof|unhackable/i);
  });

  it("keeps the incident note folded until asked", async () => {
    serve([findingResult("beta", 1, "seq 1 changed")]);
    await mount();
    const note = await screen.findByTestId("incident-note");
    const fold = note.closest("details");
    expect(fold).not.toBeNull();
    expect(fold?.open).toBe(false);
    expect(fold?.querySelector("summary")?.textContent).toBe("Show details");
  });
});
