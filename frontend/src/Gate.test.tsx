import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";
import { getStatus } from "./api";
import { Gate } from "./Gate";

// The real dashboard isn't what's being tested here, so use a stand-in.
vi.mock("./App", () => ({ App: () => <p>Dashboard</p> }));

// Answers each URL with [status code, body].
function fakeBackend(routes: Record<string, [number, unknown]>) {
  vi.stubGlobal("fetch", async (url: string) => {
    const [status, body] = routes[url]!;
    return new Response(JSON.stringify(body), { status });
  });
}

afterEach(() => vi.unstubAllGlobals());

it("skips the login page when the cookie is still valid", async () => {
  fakeBackend({ "/auth/session": [200, { loggedIn: true }] });
  render(<Gate />);
  expect(await screen.findByText("Dashboard")).toBeInTheDocument();
});

it("shows the error for a wrong password, then lets the right one in", async () => {
  const user = userEvent.setup();
  fakeBackend({
    "/auth/session": [200, { loggedIn: false }],
    "/auth/login": [401, { error: "Wrong password" }],
  });
  render(<Gate />);
  await user.type(await screen.findByLabelText("Password"), "guess");
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("Wrong password");

  fakeBackend({ "/auth/login": [200, { loggedIn: true }] });
  await user.click(screen.getByRole("button", { name: "Log in" }));
  expect(await screen.findByText("Dashboard")).toBeInTheDocument();
});

it("returns to the login page when a request gets a 401", async () => {
  fakeBackend({
    "/auth/session": [200, { loggedIn: true }],
    "/api/status": [401, { error: "Not logged in" }],
  });
  render(<Gate />);
  await screen.findByText("Dashboard");
  await expect(getStatus()).rejects.toThrow("Not logged in");
  expect(await screen.findByLabelText("Password")).toBeInTheDocument();
});