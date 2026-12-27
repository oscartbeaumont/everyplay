import { Effect, Layer } from "effect";

import { parseWaitlistSignup } from "~/lib/waitlist";

import { DatabaseLive } from "./db";
import { Waitlist } from "./db/waitlist";
import { createRateLimiter, type RateLimiter } from "./rateLimit";

/**
 * `POST /api/waitlist`: join one service's waitlist.
 *
 * The page is public and has no account, so the only abuse guard is a per-IP
 * limit per isolate (like username lookup). Signups are idempotent: joining a
 * list twice keeps the first row and merges the offer to test.
 */
export const waitlistPath = "/api/waitlist";

export const waitlistRateLimit = { limit: 10, windowMs: 60_000 } as const;

export interface WaitlistHandlerOptions {
  readonly db: D1Database;
  /** Injectable for tests. */
  readonly now?: () => number;
  /** Injectable for tests, so a 429 is reachable without real requests. */
  readonly limiter?: RateLimiter;
}

const json = (body: unknown, status = 200, extra?: HeadersInit) =>
  new Response(JSON.stringify(body), {
    status,
    headers: {
      "content-type": "application/json; charset=utf-8",
      "cache-control": "no-store",
      ...extra,
    },
  });

export const createWaitlistHandler = ({
  db,
  now = Date.now,
  limiter = createRateLimiter(waitlistRateLimit),
}: WaitlistHandlerOptions) =>
  async (request: Request): Promise<Response | null> => {
    const url = new URL(request.url, "http://localhost");

    if (url.pathname !== waitlistPath) return null;

    if (request.method.toUpperCase() !== "POST") {
      return json({ error: "method" }, 405, { allow: "POST" });
    }

    const client = request.headers.get("cf-connecting-ip") ?? "local";
    const decision = limiter.check(client);

    if (!decision.allowed) {
      return json(
        { error: "rate_limited" },
        429,
        { "retry-after": String(Math.max(1, Math.ceil(decision.retryAfterMs / 1000))) },
      );
    }

    let body: unknown;

    try {
      body = await request.json();
    } catch {
      return json({ error: "invalid" }, 400);
    }

    const signup = parseWaitlistSignup(body);

    if (signup === null) return json({ error: "invalid" }, 400);

    const layer = Waitlist.layer.pipe(Layer.provide(DatabaseLive(db)));

    try {
      await Effect.runPromise(
        Effect.flatMap(Waitlist, (waitlist) =>
          waitlist.join(
            {
              service: signup.service,
              email: signup.email,
              canTest: signup.canTest,
            },
            now(),
          ),
        ).pipe(Effect.provide(layer)),
      );
    } catch (cause) {
      console.error("Waitlist signup failed", cause);

      return json({ error: "unavailable" }, 502);
    }

    return json({ ok: true });
  };
