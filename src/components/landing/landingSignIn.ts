import type { ServiceId } from "~/api";
import { captureImmediately } from "~/client/analytics";
import { authStartPath } from "~/lib/landing";
import { beginLoginAttempt, rememberLastUsedService } from "~/lib/signin";

/** Keeps the no-JS href safe before the click knows the browser's zone. */
export const fallbackTimezone = "UTC";

/** The browser's IANA zone; the account's days and hours are local to it. */
export function browserTimezone(): string {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallbackTimezone;
  } catch {
    return fallbackTimezone;
  }
}

/** Leaves the page for a service's OAuth flow, carrying the browser zone. */
export function beginLandingSignIn(service: ServiceId): void {
  rememberLastUsedService(window.localStorage, service);
  beginLoginAttempt(window.sessionStorage);
  captureImmediately("login_started", { source: "landing", service });
  window.location.assign(authStartPath(service, browserTimezone()));
}

/** The anchor's href before a click can fill in the browser's own zone. */
export function directSignInHref(service: ServiceId): string {
  return authStartPath(service, fallbackTimezone);
}

/**
 * Starts the one-service sign-in on a plain primary click. Modified clicks
 * keep the browser's default so the link still opens in a new tab or window.
 */
export function directSignInClick(event: MouseEvent, service: ServiceId): void {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }

  event.preventDefault();
  beginLandingSignIn(service);
}
