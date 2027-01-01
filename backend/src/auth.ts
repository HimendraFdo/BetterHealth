import cookie from "@fastify/cookie";
import type { FastifyInstance, FastifyRequest } from "fastify";
import type { AuthConfig } from "./config.js";
import { verifyPassword } from "./password.js";

const SESSION_COOKIE = "session";
const SESSION_DAYS = 30;

// The only routes that work without logging in. Everything else is locked,
// including any route added later.
const PUBLIC_ROUTES = new Set(["/health", "/auth/login", "/auth/logout", "/auth/session"]);

// Adds the login routes and locks every route not in PUBLIC_ROUTES.
// buildApp can lock the other routes with it (step 4).
export function registerAuth(app: FastifyInstance, auth: AuthConfig | undefined) {
  // Reads the Cookie header into request.cookies, and adds reply.setCookie.
  // The secret is what it signs cookies with.
  app.register(cookie, { secret: auth?.sessionSecret });

  function isLoggedIn(request: FastifyRequest): boolean {
    if (!auth) return false; // not configured: nobody is logged in
    const raw = request.cookies[SESSION_COOKIE];
    if (!raw) return false;
    const { valid, value } = request.unsignCookie(raw);
    return valid && value !== null && Number(value) > Date.now();
  }

  // Runs before every route's handler. Sending a reply here ends the
  // request, so the handler never runs.
  app.addHook("onRequest", async (request, reply) => {
    const route = request.routeOptions.url;
    if (route && PUBLIC_ROUTES.has(route)) return;
    if (!isLoggedIn(request)) return reply.code(401).send({ error: "Not logged in" });
  });

  app.post<{ Body: { password: string } }>(
    "/auth/login",
    {
      // Fastify checks the body against this before the handler runs, and
      // answers 400 by itself if password is missing or not a string.
      schema: {
        body: {
          type: "object",
          required: ["password"],
          properties: { password: { type: "string" } },
        },
      },
    },
    async (request, reply) => {
      if (!auth) return reply.code(503).send({ error: "Login is not configured" });
      if (!(await verifyPassword(request.body.password, auth.passwordHash))) {
        return reply.code(401).send({ error: "Wrong password" });
      }
      const maxAge = SESSION_DAYS * 24 * 60 * 60; // seconds
      const expiresAt = Date.now() + maxAge * 1000; // milliseconds
      reply.setCookie(SESSION_COOKIE, String(expiresAt), {
        signed: true,
        httpOnly: true,
        secure: true,
        sameSite: "lax",
        path: "/",
        maxAge,
      });
      return { loggedIn: true };
    },
  );

  app.post("/auth/logout", async (_request, reply) => {
    reply.clearCookie(SESSION_COOKIE, { path: "/" });
    return { loggedIn: false };
  });

  // The dashboard asks this on load to decide: show the charts or the login page.
  app.get("/auth/session", async (request) => ({ loggedIn: isLoggedIn(request) }));
}