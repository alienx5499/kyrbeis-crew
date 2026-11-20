// @vitest-environment jsdom
// The page asks its backend through the Crew proxy; the app SDK only sends paths under permissions.api.
import { cleanup, render, waitFor } from "@testing-library/react";
import { afterEach, expect, it } from "vitest";
import StatusPage from "../src/StatusPage.js";
import { api } from "./support/app-sdk.js";

afterEach(cleanup);

it("loads the status through the app backend proxy, a path the manifest grants", async () => {
  api.get.mockReset();
  api.get.mockResolvedValue({ ledgers: {} });
  render(<StatusPage />);
  await waitFor(() => expect(api.get).toHaveBeenCalled());
  expect(api.get).toHaveBeenCalledWith("/apps/kyrbeis-crew/api/status");
});
