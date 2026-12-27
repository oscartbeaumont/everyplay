import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type TestDatabase } from "./db/testDatabase";
import { createRateLimiter } from "./rateLimit";
import { SqliteD1 } from "./sqliteD1";
import { createWaitlistHandler, waitlistPath } from "./waitlist";

let test: TestDatabase;

beforeEach(() => {
  test = createTestDatabase();
});

afterEach(() => test.close());

const handlerFor = (limiter = createRateLimiter({ limit: 10, windowMs: 60_000 })) =>
  createWaitlistHandler({
    db: new SqliteD1(test.database),
    now: () => 1_000,
    limiter,
  });

const post = (handler: ReturnType<typeof handlerFor>, body: unknown, ip = "1.2.3.4") =>
  handler(
    new Request(`http://everyplay.test${waitlistPath}`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        "cf-connecting-ip": ip,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );

const rows = () =>
  test.database
    .prepare(
      "SELECT service, email, can_test AS canTest FROM waitlist_signups ORDER BY service",
    )
    .all();

describe("createWaitlistHandler", () => {
  it("ignores every other path and refuses other methods", async () => {
    const handler = handlerFor();

    expect(
      await handler(new Request("http://everyplay.test/api/config")),
    ).toBeNull();

    const method = await handler(
      new Request(`http://everyplay.test${waitlistPath}`, { method: "GET" }),
    );

    expect(method?.status).toBe(405);
    expect(method?.headers.get("allow")).toBe("POST");
  });

  it("stores a valid signup", async () => {
    const response = await post(handlerFor(), {
      service: "apple-music",
      email: "  Ada@Example.Test ",
      canTest: true,
    });

    expect(response?.status).toBe(200);
    expect(await response?.json()).toEqual({ ok: true });
    expect(rows()).toEqual([
      { service: "apple-music", email: "ada@example.test", canTest: 1 },
    ]);
  });

  it("accepts a duplicate signup without adding a second row", async () => {
    const handler = handlerFor();

    await post(handler, { service: "lastfm", email: "ada@example.test" });
    const again = await post(handler, {
      service: "lastfm",
      email: "ADA@example.test",
      canTest: true,
    });

    expect(again?.status).toBe(200);
    expect(rows()).toEqual([
      { service: "lastfm", email: "ada@example.test", canTest: 1 },
    ]);
  });

  it("rejects malformed bodies and unknown services", async () => {
    const handler = handlerFor();

    expect((await post(handler, "not json"))?.status).toBe(400);
    expect(
      (await post(handler, { service: "youtube-music", email: "a@b.test" }))
        ?.status,
    ).toBe(400);
    expect(
      (await post(handler, { service: "soundcloud", email: "nope" }))?.status,
    ).toBe(400);
    expect(rows()).toEqual([]);
  });

  it("rate limits one address without affecting another", async () => {
    const handler = handlerFor(
      createRateLimiter({ limit: 1, windowMs: 60_000, now: () => 0 }),
    );

    expect(
      (await post(handler, { service: "lastfm", email: "a@b.test" }, "1.1.1.1"))
        ?.status,
    ).toBe(200);

    const limited = await post(
      handler,
      { service: "lastfm", email: "c@d.test" },
      "1.1.1.1",
    );

    expect(limited?.status).toBe(429);
    expect(limited?.headers.get("retry-after")).toBe("60");
    expect(
      (await post(handler, { service: "lastfm", email: "c@d.test" }, "2.2.2.2"))
        ?.status,
    ).toBe(200);
  });
});
