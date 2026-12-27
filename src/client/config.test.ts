import { describe, expect, it } from "vitest";

import type { Config } from "~/api";

import { serializeConfig } from "./config";

const capabilities = {
  signIn: true,
  history: { api: "exact", backfill: false, fileImport: true },
  nowPlaying: true,
  topLists: "full",
  library: {
    playlists: "readwrite",
    likedTracks: "readwrite",
    savedAlbums: "readwrite",
    followedArtists: "readwrite",
  },
  catalog: { isrc: true, search: true },
  writeBatch: "batch",
} as const;

const service = { enabled: true, capabilities } as const;

const snapshot: Config = {
  services: {
    spotify: service,
    "apple-music": service,
    "youtube-music": service,
    lastfm: service,
    soundcloud: service,
  },
};

describe("serializeConfig", () => {
  it("round-trips the snapshot as JSON", () => {
    expect(JSON.parse(serializeConfig(snapshot))).toEqual(snapshot);
  });

  it("writes null when a render had no snapshot", () => {
    expect(serializeConfig(null)).toBe("null");
  });
});
