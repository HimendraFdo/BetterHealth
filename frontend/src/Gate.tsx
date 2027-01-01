import { useEffect, useState } from "react";
import { App } from "./App";
import { LOGGED_OUT, getSession } from "./api";
import { LoginPage } from "./components/LoginPage";

// Decides what to show: the login page or the dashboard.
export function Gate() {
  const [session, setSession] = useState<"checking" | "in" | "out">("checking");

  // Once, on load: does this browser already have a valid cookie?
  useEffect(() => {
    getSession().then(
      ({ loggedIn }) => setSession(loggedIn ? "in" : "out"),
      // Server unreachable: show the dashboard, which has its own
      // "Can't load" message and Try again button.
      () => setSession("in"),
    );
  }, []);

  // Any later request that gets a 401 brings the login page back.
  useEffect(() => {
    const onLoggedOut = () => setSession("out");
    window.addEventListener(LOGGED_OUT, onLoggedOut);
    return () => window.removeEventListener(LOGGED_OUT, onLoggedOut);
  }, []);

  if (session === "checking") return null;
  if (session === "out") return <LoginPage onLogin={() => setSession("in")} />;
    return <App onLogout={() => setSession("out")} />;
}