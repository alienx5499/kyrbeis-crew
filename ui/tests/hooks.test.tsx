// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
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

describe("status page hooks", () => {
  // proves C6.7
  it("badge count is the number of ledgers with an open incident", async () => {
    api.get.mockResolvedValue(
      statusBody([cleanResult("a"), findingResult("b", 1), findingResult("c", 2)]),
    );
    await mount();
    await screen.findAllByTestId("ledger-card");
    await waitFor(() => expect(badge).toHaveBeenLastCalledWith(2));
  });

  // proves C6.7
  it("badge count is zero when every ledger is clean", async () => {
    api.get.mockResolvedValue(statusBody([cleanResult("a"), cleanResult("b")]));
    await mount();
    await screen.findAllByTestId("ledger-card");
    await waitFor(() => expect(badge).toHaveBeenLastCalledWith(0));
  });

  // proves C6.6
  it("Ask the auditor opens a chat with kyrbeis-auditor through useChatLauncher", async () => {
    api.get.mockResolvedValue(statusBody([cleanResult("a")]));
    await mount();
    await screen.findAllByTestId("ledger-card");
    fireEvent.click(screen.getByRole("button", { name: "Ask the auditor" }));
    expect(launch).toHaveBeenCalledTimes(1);
    expect(launch.mock.calls[0]?.[0]).toBe("kyrbeis-auditor");
  });
});
