import type { ListeningInsights, ServiceId } from "~/api";

/**
 * Landing-page rules that are worth testing on their own.
 *
 * The page renders marketing copy around real product components, so the parts
 * that decide what a visitor is offered (which services are live, which label
 * the primary action takes, where sign-in starts) live here instead of in JSX.
 */

/**
 * The landing page's display order: Spotify first, then YouTube Music, then
 * the rest in contract order.
 */
export const landingServiceOrder: readonly ServiceId[] = [
  "spotify",
  "youtube-music",
  "apple-music",
  "lastfm",
  "soundcloud",
];

/** What each service can actually do, from ARCHITECTURE §6.3. */
export const serviceDescriptions: Record<ServiceId, string> = {
  spotify: "History, playlists and liked songs",
  "apple-music": "Playlists and your library",
  "youtube-music": "Playlists, likes and Takeout history",
  lastfm: "Scrobbles, no playlists",
  soundcloud: "Likes and playlists, no history",
};

export const serviceNames: Record<ServiceId, string> = {
  spotify: "Spotify",
  "apple-music": "Apple Music",
  "youtube-music": "YouTube Music",
  lastfm: "Last.fm",
  soundcloud: "SoundCloud",
};

export interface LandingService {
  readonly id: ServiceId;
  readonly name: string;
  readonly description: string;
  readonly enabled: boolean;
}

/** Every service, in display order, marked with whether the flag is on. */
export function landingServices(
  enabled: readonly ServiceId[],
): readonly LandingService[] {
  const live = new Set(enabled);

  return landingServiceOrder.map((id) => ({
    id,
    name: serviceNames[id],
    description: serviceDescriptions[id],
    enabled: live.has(id),
  }));
}

/**
 * The services a visitor can actually choose, in display order.
 *
 * The landing dialog offers this list, so a disabled service is absent rather
 * than a button that fails.
 */
export function signInChoices(
  enabled: readonly ServiceId[],
): readonly LandingService[] {
  return landingServices(enabled).filter((service) => service.enabled);
}

/** The shape `GET /api/config` returns for services; the page needs only this. */
export interface LandingConfigSource {
  readonly services: Record<ServiceId, { readonly enabled: boolean }>;
}

/** The flags that are on, in display order. */
export function enabledServices(config: LandingConfigSource): readonly ServiceId[] {
  return landingServiceOrder.filter((id) => config.services[id]?.enabled === true);
}

/** The documented fallback when a render has no availability snapshot. */
export const fallbackEnabledServices: readonly ServiceId[] = ["spotify"];

/**
 * The services a page may offer on its first render.
 *
 * Production embeds the server's availability snapshot in the document, so
 * both the server HTML and the hydrated page get the same answer. The fallback
 * only covers a render without middleware, such as a component test.
 */
export function initialEnabledServices(
  config: LandingConfigSource | null,
): readonly ServiceId[] {
  return config === null ? fallbackEnabledServices : enabledServices(config);
}

/**
 * What the primary call to action says.
 *
 * One live service is named directly ("Connect Spotify"). More than one needs a
 * choice, so it becomes "Get started" and the page opens a picker. A service
 * other than Spotify is also "Get started": the Spotify wording would be wrong.
 */
export function ctaLabel(enabled: readonly ServiceId[]): string {
  return enabled.length === 1 && enabled[0] === "spotify"
    ? "Connect Spotify"
    : "Get started";
}

/** Whether the primary action needs a service picker rather than a direct link. */
export function needsServicePicker(enabled: readonly ServiceId[]): boolean {
  return enabled.length > 1;
}

/**
 * The service a landing sign-in entry point can start without a dialog.
 *
 * Exactly one live service needs no choice, so its buttons can link straight
 * into OAuth. Zero keeps the dialog's no-services state and more than one
 * keeps the picker.
 */
export function directSignInService(
  enabled: readonly ServiceId[],
): ServiceId | null {
  const choices = signInChoices(enabled);

  if (choices.length !== 1) return null;

  return choices[0]?.id ?? null;
}

/**
 * Where an OAuth sign-in begins, including the browser's timezone so the new
 * account's days and hours are local from its first sync (ARCHITECTURE §3).
 */
export function authStartPath(
  service: ServiceId,
  timezone: string,
  returnTo = "/overview",
): string {
  const query = new URLSearchParams({
    intent: "signin",
    access: "read",
    return: returnTo,
    tz: timezone,
  });

  return `/api/auth/${service}/start?${query.toString()}`;
}

/** The sentence under "Supported services". */
export function servicesSummary(enabled: readonly ServiceId[]): string {
  if (enabled.length === 1 && enabled[0] === "spotify") {
    return "Spotify works now. More services are planned.";
  }

  if (enabled.length === 0) {
    return "No services are available right now.";
  }

  return `${enabled.length} services work now. More are planned.`;
}

/** A grouped integer, as every card and tile writes it. */
export function formatCount(value: number): string {
  return new Intl.NumberFormat("en-US").format(Math.max(0, Math.round(value)));
}

/** Hours with one decimal, matching the tiles (`83.9h`). */
export function formatHours(listeningMs: number): string {
  return `${(Math.max(0, listeningMs) / 3_600_000).toFixed(1)}h`;
}

export interface Change {
  readonly value: string;
  readonly direction: "up" | "down" | "flat";
}

/**
 * A period-over-period change for a Delta chip.
 *
 * A missing previous period is flat rather than infinite, and the minus sign is
 * the typographic one the reference uses.
 */
export function percentChange(current: number, previous: number): Change {
  if (previous <= 0) return { value: "—", direction: "flat" };

  const percent = ((current - previous) / previous) * 100;
  const rounded = Math.round(percent * 10) / 10;

  if (rounded === 0) return { value: "0.0%", direction: "flat" };

  return {
    value: `${rounded > 0 ? "+" : "−"}${Math.abs(rounded).toFixed(1)}%`,
    direction: rounded > 0 ? "up" : "down",
  };
}

/** The read-only sample overview's one-line summary. */
export function sampleHeadline(insights: ListeningInsights): string {
  return `${formatCount(insights.totals.listens)} plays, ${formatCount(insights.totals.artists)} artists, one year of listening.`;
}

/** `1:12` from a millisecond position; the now-playing card's progress label. */
export function formatPlaybackTime(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;

  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}
