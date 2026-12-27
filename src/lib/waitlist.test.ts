import { describe, expect, it } from "vitest";

import {
  isWaitlistService,
  parseWaitlistSignup,
  waitlistCopy,
  waitlistPathFor,
  waitlistPaths,
  waitlistServiceForPath,
  waitlistServiceIds,
} from "./waitlist";

describe("waitlist routes", () => {
  it("gives the three upcoming services a page and leaves YouTube off", () => {
    expect(waitlistServiceIds).toEqual(["apple-music", "soundcloud", "lastfm"]);
    expect(waitlistPathFor("apple-music")).toBe("/waitlist/apple-music");
    expect(waitlistPathFor("soundcloud")).toBe("/waitlist/soundcloud");
    expect(waitlistPathFor("lastfm")).toBe("/waitlist/lastfm");
    expect(waitlistPathFor("youtube-music")).toBeNull();
    expect(waitlistPathFor("spotify")).toBeNull();
  });

  it("resolves a waitlist path whatever its case or trailing slash", () => {
    expect(waitlistServiceForPath("/waitlist/apple-music")).toBe("apple-music");
    expect(waitlistServiceForPath("/Waitlist/SoundCloud/")).toBe("soundcloud");
    expect(waitlistServiceForPath("/waitlist/lastfm")).toBe("lastfm");
    expect(waitlistServiceForPath("/waitlist/youtube-music")).toBeNull();
    expect(waitlistServiceForPath("/waitlist")).toBeNull();
  });

  it("documents who funds and who tests each service", () => {
    for (const id of waitlistServiceIds) {
      const copy = waitlistCopy[id];

      expect(waitlistPaths[id]).toContain(id);
      expect(copy.name.length).toBeGreaterThan(0);
      expect(copy.summary.length).toBeGreaterThan(20);
      expect(copy.developerAccount.length).toBeGreaterThan(20);
      expect(copy.tester.length).toBeGreaterThan(20);
    }
  });

  it("only accepts a known waitlisted service", () => {
    expect(isWaitlistService("apple-music")).toBe(true);
    expect(isWaitlistService("youtube-music")).toBe(false);
    expect(isWaitlistService("toString")).toBe(false);
  });
});

describe("parseWaitlistSignup", () => {
  it("normalises the email and defaults the test offer to false", () => {
    expect(
      parseWaitlistSignup({
        service: "apple-music",
        email: "  Ada@Example.Test  ",
      }),
    ).toEqual({
      service: "apple-music",
      email: "ada@example.test",
      canTest: false,
    });
  });

  it("keeps an offer to test only when it is the boolean true", () => {
    expect(
      parseWaitlistSignup({
        service: "lastfm",
        email: "ada@example.test",
        canTest: true,
      }),
    ).toEqual({
      service: "lastfm",
      email: "ada@example.test",
      canTest: true,
    });

    expect(
      parseWaitlistSignup({
        service: "lastfm",
        email: "ada@example.test",
        canTest: "yes",
      })?.canTest,
    ).toBe(false);
  });

  it("refuses unknown services, missing emails and malformed bodies", () => {
    expect(parseWaitlistSignup(null)).toBeNull();
    expect(parseWaitlistSignup({ service: "spotify", email: "a@b.c" })).toBeNull();
    expect(
      parseWaitlistSignup({ service: "youtube-music", email: "a@b.c" }),
    ).toBeNull();
    expect(parseWaitlistSignup({ service: "soundcloud", email: "" })).toBeNull();
    expect(
      parseWaitlistSignup({ service: "soundcloud", email: "not an email" }),
    ).toBeNull();
    expect(parseWaitlistSignup({ service: "soundcloud" })).toBeNull();
  });
});
