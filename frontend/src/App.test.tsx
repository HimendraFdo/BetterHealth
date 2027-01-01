import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { App } from "./App";

// Answers /auth/logout with the given status code, and everything else with
// a 500: these tests only need the top bar, not the charts.
function fakeBackend(logoutStatus: number) {
  vi.stubGlobal("fetch", async (url: string) => {
    const status = url === "/auth/logout" ? logoutStatus : 500;
    return new Response("{}", { status });
  });
}

afterEach(() => vi.unstubAllGlobals());

it("calls onLogout once the server has cleared the cookie", async () => {
  fakeBackend(200);
  const onLogout = vi.fn();
  render(<App onLogout={onLogout} />);
  await userEvent.click(screen.getByRole("button", { name: "Log out" }));
  await vi.waitFor(() => expect(onLogout).toHaveBeenCalledOnce());
});

it("stays on the dashboard and says so when logging out fails", async () => {
  fakeBackend(500);
  const onLogout = vi.fn();
  render(<App onLogout={onLogout} />);
  await userEvent.click(screen.getByRole("button", { name: "Log out" }));
  expect(await screen.findByText("Couldn't log out")).toBeInTheDocument();
  expect(onLogout).not.toHaveBeenCalled();
});