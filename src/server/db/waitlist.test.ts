import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { createTestDatabase, type TestDatabase, withService } from "./testDatabase";
import { Waitlist } from "./waitlist";

let test: TestDatabase;

beforeEach(() => {
  test = createTestDatabase();
});

afterEach(() => test.close());

const withWaitlist = withService(Waitlist, Waitlist.layer);

describe("Waitlist", () => {
  it("stores a signup with the offer to test", async () => {
    const signup = await withWaitlist(test, (waitlist) =>
      waitlist.join(
        { service: "apple-music", email: "ada@example.test", canTest: true },
        1_000,
      ),
    );

    expect(signup).toMatchObject({
      service: "apple-music",
      email: "ada@example.test",
      canTest: true,
      createdAt: 1_000,
    });
    expect(signup.id.length).toBeGreaterThan(0);
  });

  it("is idempotent per service and keeps an earlier test offer", async () => {
    await withWaitlist(test, (waitlist) =>
      waitlist.join(
        { service: "soundcloud", email: "ada@example.test", canTest: true },
        1_000,
      ),
    );

    const again = await withWaitlist(test, (waitlist) =>
      waitlist.join(
        { service: "soundcloud", email: "ada@example.test", canTest: false },
        2_000,
      ),
    );

    expect(again.canTest).toBe(true);
    expect(again.createdAt).toBe(1_000);

    const rows = await withWaitlist(test, (waitlist) => waitlist.list);

    expect(rows).toHaveLength(1);
  });

  it("lets the same address join more than one service", async () => {
    await withWaitlist(test, (waitlist) =>
      waitlist.join(
        { service: "soundcloud", email: "ada@example.test", canTest: false },
        1_000,
      ),
    );
    await withWaitlist(test, (waitlist) =>
      waitlist.join(
        { service: "lastfm", email: "ada@example.test", canTest: true },
        2_000,
      ),
    );

    const rows = await withWaitlist(test, (waitlist) => waitlist.list);

    expect(rows.map((row) => [row.service, row.canTest])).toEqual([
      ["soundcloud", false],
      ["lastfm", true],
    ]);
  });
});
