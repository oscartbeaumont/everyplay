import { Upstream, type LimiterNamespace } from "../limiter/client";
import { createAppleMusicService } from "./apple";
import { lastfmService } from "./lastfm";
import type { MusicService } from "./MusicService";
import { createSoundCloudService } from "./soundcloud";
import { createSpotifyService } from "./spotify";
import { createYouTubeMusicService } from "./youtube";

/**
 * Every music service this build ships.
 *
 * The OAuth routes resolve whatever this list contains, so a service lands by
 * appending its implementation here (T12 to T17). A service that is listed but
 * flagged off is refused by the registry, and an unlisted one is reported as
 * unsupported, so a half-landed service cannot be reached.
 *
 * The list is built from the Worker bindings rather than exported as a
 * constant because each service needs its own credentials and the limiter
 * binding; every service task extends `MusicServiceBindings` and appends its
 * factory. Building it per request assembles layers only; no binding is read at
 * module evaluation.
 */
export interface MusicServiceBindings {
  readonly SPOTIFY_CLIENT_ID: string;
  readonly SPOTIFY_CLIENT_SECRET: string;
  readonly GOOGLE_CLIENT_ID: string;
  readonly GOOGLE_CLIENT_SECRET: string;
  readonly UPSTREAM_LIMITER: LimiterNamespace;
  // Commented out of cloudflare.config.ts until their services launch.
  readonly LASTFM_API_KEY?: string;
  readonly LASTFM_SHARED_SECRET?: string;
  readonly SOUNDCLOUD_CLIENT_ID?: string;
  readonly SOUNDCLOUD_CLIENT_SECRET?: string;
  readonly APPLE_TEAM_ID?: string;
  readonly APPLE_KEY_ID?: string;
  readonly APPLE_PRIVATE_KEY?: string;
  readonly APPLE_CLIENT_ID?: string;
  readonly APPLE_CLIENT_SECRET?: string;
}

export const musicServices = (
  bindings: MusicServiceBindings,
): readonly MusicService[] => [
  createSpotifyService(bindings),
  createAppleMusicService({
    ...bindings,
    APPLE_TEAM_ID: bindings.APPLE_TEAM_ID ?? "",
    APPLE_KEY_ID: bindings.APPLE_KEY_ID ?? "",
    APPLE_PRIVATE_KEY: bindings.APPLE_PRIVATE_KEY ?? "",
    APPLE_CLIENT_ID: bindings.APPLE_CLIENT_ID ?? "",
    APPLE_CLIENT_SECRET: bindings.APPLE_CLIENT_SECRET ?? "",
  }),
  lastfmService({
    apiKey: bindings.LASTFM_API_KEY ?? "",
    sharedSecret: bindings.LASTFM_SHARED_SECRET ?? "",
    upstream: Upstream.make({ UPSTREAM_LIMITER: bindings.UPSTREAM_LIMITER }),
  }),
  createYouTubeMusicService(bindings),
  createSoundCloudService({
    ...bindings,
    SOUNDCLOUD_CLIENT_ID: bindings.SOUNDCLOUD_CLIENT_ID ?? "",
    SOUNDCLOUD_CLIENT_SECRET: bindings.SOUNDCLOUD_CLIENT_SECRET ?? "",
  }),
];
