import { getRequestEvent } from "@solidjs/web";
import { Option, Schema } from "effect";

import { Config } from "~/api";

/**
 * The service availability snapshot a page was rendered with.
 *
 * The server resolves the snapshot before the page render, embeds it in the
 * document, and the browser hydrates from the same value. The landing page
 * and the sign-in screen can therefore draw the live services on the first
 * paint instead of fetching `/api/config` after hydration and shifting the
 * layout when it answers.
 */

export const configElementId = "ss-config";

const decode = Schema.decodeUnknownOption(Config);

/** Reads the SSR snapshot from the request event (server) or the document (browser). */
export function readConfigSnapshot(): Config | null {
  if (typeof window === "undefined") {
    try {
      const value: unknown = getRequestEvent()?.locals["config"];

      if (value === undefined || value === null) return null;

      return Option.getOrNull(decode(value));
    } catch {
      return null;
    }
  }

  const element = document.getElementById(configElementId);

  if (element === null) return null;

  try {
    return Option.getOrNull(decode(JSON.parse(element.textContent ?? "null")));
  } catch {
    // A truncated or edited script must not break hydration; the landing
    // defaults keep the page usable and the next API call can recover.
    return null;
  }
}

/** The two Unicode line breaks JSON accepts but HTML parsers may not. */
const templateSeparator = "\u2028";
const paragraphSeparator = "\u2029";

/**
 * Serializes a snapshot for the document.
 *
 * `<` is escaped so a value containing `</script>` cannot close the element,
 * and the two Unicode line separators are escaped because JSON.parse accepts
 * them but HTML parsers may not.
 */
export function serializeConfig(snapshot: Config | null): string {
  return JSON.stringify(snapshot)
    .replaceAll("<", String.raw`\u003c`)
    .replaceAll(templateSeparator, String.raw`\u2028`)
    .replaceAll(paragraphSeparator, String.raw`\u2029`);
}
