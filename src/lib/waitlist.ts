import type { ServiceId } from "~/api";

import { routeKey } from "./routes";
import { normaliseContactEmail } from "./settings";

/**
 * The services that have a waitlist page.
 *
 * YouTube Music is absent because it is live; the remaining waitlist entries
 * are the services still waiting on a developer account or API access.
 */
export const waitlistServiceIds = [
  "apple-music",
  "soundcloud",
  "lastfm",
] as const;

export type WaitlistService = (typeof waitlistServiceIds)[number];

export const waitlistPaths: Record<WaitlistService, string> = {
  "apple-music": "/waitlist/apple-music",
  soundcloud: "/waitlist/soundcloud",
  lastfm: "/waitlist/lastfm",
};

const waitlistByPath = new Map<string, WaitlistService>(
  waitlistServiceIds.map((service) => [routeKey(waitlistPaths[service]), service]),
);

const waitlistServiceSet = new Set<string>(waitlistServiceIds);

/** The waitlist address for a service, or null when it has no waitlist. */
export function waitlistPathFor(service: ServiceId): string | null {
  return isWaitlistService(service) ? waitlistPaths[service] : null;
}

/** The service a waitlist URL names, whatever its case or trailing slash. */
export function waitlistServiceForPath(path: string): WaitlistService | null {
  return waitlistByPath.get(routeKey(path)) ?? null;
}

export function isWaitlistService(value: string): value is WaitlistService {
  return waitlistServiceSet.has(value);
}

/** Where someone can help pay for a developer account and API access. */
export const supportLinks = {
  paypal: "https://paypal.me/oscartbeaumont",
  githubSponsors: "https://github.com/sponsors/oscartbeaumont",
} as const;

/** Oscar's public contact address, for tester volunteers. */
export const waitlistContactEmail = "oscar@otbeaumont.me";

export interface WaitlistServiceCopy {
  readonly id: WaitlistService;
  readonly name: string;
  /** What the service will add once it is supported. */
  readonly summary: string;
  /** Why a developer account is needed, and what it pays for. */
  readonly developerAccount: string;
  /** What a tester who actually uses the service would try. */
  readonly tester: string;
}

export const waitlistCopy: Record<WaitlistService, WaitlistServiceCopy> = {
  "apple-music": {
    id: "apple-music",
    name: "Apple Music",
    summary:
      "Playlists, your library and recent plays, with library backup, restore and transfers between services.",
    developerAccount:
      "Apple Music needs a paid Apple Developer Program membership for a MusicKit key and Sign in with Apple.",
    tester:
      "Someone with an active Apple Music subscription to test MusicKit sign-in, library access and transfers.",
  },
  soundcloud: {
    id: "soundcloud",
    name: "SoundCloud",
    summary:
      "Likes, playlists and followed artists, with backups, restores and transfers. SoundCloud has no listening-history API.",
    developerAccount:
      "SoundCloud needs an approved developer app and API access before anyone can connect.",
    tester:
      "Someone who uses SoundCloud to test sign-in, reading likes and playlists, and restoring or transferring them.",
  },
  lastfm: {
    id: "lastfm",
    name: "Last.fm",
    summary:
      "Your full scrobble history, loved tracks and top lists, imported and kept up to date. Last.fm has no playlists.",
    developerAccount:
      "Last.fm needs an API account and agreement to its terms before history imports can run for everyone.",
    tester:
      "Someone who scrobbles to Last.fm to test sign-in, the full history import and keeping new scrobbles up to date.",
  },
};

export interface WaitlistSignup {
  readonly service: WaitlistService;
  readonly email: string;
  readonly canTest: boolean;
}

/** Validates the public signup payload; emails are stored lowercased. */
export function parseWaitlistSignup(value: unknown): WaitlistSignup | null {
  if (typeof value !== "object" || value === null) return null;
  if (!("service" in value) || typeof value.service !== "string") return null;
  if (!isWaitlistService(value.service)) return null;
  if (!("email" in value) || typeof value.email !== "string") return null;

  const normalised = normaliseContactEmail(value.email);

  if (!normalised.ok || normalised.email === null) return null;

  return {
    service: value.service,
    email: normalised.email.toLowerCase(),
    canTest: "canTest" in value && value.canTest === true,
  };
}
