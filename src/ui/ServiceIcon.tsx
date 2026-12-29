import type { ServiceId } from "~/api";

import { serviceLabel } from "./services";

const sizes = {
  xs: "size-4",
  sm: "size-6",
  md: "size-10",
} as const;

const glyphSizes = {
  xs: "size-2.5",
  sm: "size-3.5",
  md: "size-5",
} as const;

/**
 * The remaining services' single-colour marks (Simple Icons, CC0). The glyph
 * takes the surrounding tone's colour, so it sits in the same quiet circle as
 * before and inverts on a dark card.
 *
 * Spotify and YouTube Music are drawn separately below from their official
 * brand marks: Spotify's icon has a 21px minimum and colour rules tied to its
 * background, while YouTube Music prefers its two-colour app mark.
 */
const glyphs: Record<Exclude<ServiceId, "spotify" | "youtube-music">, string> = {
  "apple-music":
    "M23.994 6.124a9.23 9.23 0 00-.24-2.19c-.317-1.31-1.062-2.31-2.18-3.043a5.022 5.022 0 00-1.877-.726 10.496 10.496 0 00-1.564-.15c-.04-.003-.083-.01-.124-.013H5.986c-.152.01-.303.017-.455.026-.747.043-1.49.123-2.193.4-1.336.53-2.3 1.452-2.865 2.78-.192.448-.292.925-.363 1.408-.056.392-.088.785-.1 1.18 0 .032-.007.062-.01.093v12.223c.01.14.017.283.027.424.05.815.154 1.624.497 2.373.65 1.42 1.738 2.353 3.234 2.801.42.127.856.187 1.293.228.555.053 1.11.06 1.667.06h11.03a12.5 12.5 0 001.57-.1c.822-.106 1.596-.35 2.295-.81a5.046 5.046 0 001.88-2.207c.186-.42.293-.87.37-1.324.113-.675.138-1.358.137-2.04-.002-3.8 0-7.595-.003-11.393zm-6.423 3.99v5.712c0 .417-.058.827-.244 1.206-.29.59-.76.962-1.388 1.14-.35.1-.706.157-1.07.173-.95.045-1.773-.6-1.943-1.536a1.88 1.88 0 011.038-2.022c.323-.16.67-.25 1.018-.324.378-.082.758-.153 1.134-.24.274-.063.457-.23.51-.516a.904.904 0 00.02-.193c0-1.815 0-3.63-.002-5.443a.725.725 0 00-.026-.185c-.04-.15-.15-.243-.304-.234-.16.01-.318.035-.475.066-.76.15-1.52.303-2.28.456l-2.325.47-1.374.278c-.016.003-.032.01-.048.013-.277.077-.377.203-.39.49-.002.042 0 .086 0 .13-.002 2.602 0 5.204-.003 7.805 0 .42-.047.836-.215 1.227-.278.64-.77 1.04-1.434 1.233-.35.1-.71.16-1.075.172-.96.036-1.755-.6-1.92-1.544-.14-.812.23-1.685 1.154-2.075.357-.15.73-.232 1.108-.31.287-.06.575-.116.86-.177.383-.083.583-.323.6-.714v-.15c0-2.96 0-5.922.002-8.882 0-.123.013-.25.042-.37.07-.285.273-.448.546-.518.255-.066.515-.112.774-.165.733-.15 1.466-.296 2.2-.444l2.27-.46c.67-.134 1.34-.27 2.01-.403.22-.043.442-.088.663-.106.31-.025.523.17.554.482.008.073.012.148.012.223.002 1.91.002 3.822 0 5.732z",
  lastfm:
    "M10.584 17.21l-.88-2.392s-1.43 1.594-3.573 1.594c-1.897 0-3.244-1.649-3.244-4.288 0-3.382 1.704-4.591 3.381-4.591 2.42 0 3.189 1.567 3.849 3.574l.88 2.749c.88 2.666 2.529 4.81 7.285 4.81 3.409 0 5.718-1.044 5.718-3.793 0-2.227-1.265-3.381-3.63-3.931l-1.758-.385c-1.21-.275-1.567-.77-1.567-1.595 0-.934.742-1.484 1.952-1.484 1.32 0 2.034.495 2.144 1.677l2.749-.33c-.22-2.474-1.924-3.492-4.729-3.492-2.474 0-4.893.935-4.893 3.932 0 1.87.907 3.051 3.189 3.601l1.87.44c1.402.33 1.869.907 1.869 1.704 0 1.017-.99 1.43-2.86 1.43-2.776 0-3.93-1.457-4.59-3.464l-.907-2.75c-1.155-3.573-2.997-4.893-6.653-4.893C2.144 5.333 0 7.89 0 12.233c0 4.18 2.144 6.434 5.993 6.434 3.106 0 4.591-1.457 4.591-1.457z",
  soundcloud:
    "M23.999 14.165c-.052 1.796-1.612 3.169-3.4 3.169h-8.18a.68.68 0 0 1-.675-.683V7.862a.747.747 0 0 1 .452-.724s.75-.513 2.333-.513a5.364 5.364 0 0 1 2.763.755 5.433 5.433 0 0 1 2.57 3.54c.282-.08.574-.121.868-.12.884 0 1.73.358 2.347.992s.948 1.49.922 2.373ZM10.721 8.421c.247 2.98.427 5.697 0 8.672a.264.264 0 0 1-.53 0c-.395-2.946-.22-5.718 0-8.672a.264.264 0 0 1 .53 0ZM9.072 9.448c.285 2.659.37 4.986-.006 7.655a.277.277 0 0 1-.55 0c-.331-2.63-.256-5.02 0-7.655a.277.277 0 0 1 .556 0Zm-1.663-.257c.27 2.726.39 5.171 0 7.904a.266.266 0 0 1-.532 0c-.38-2.69-.257-5.21 0-7.904a.266.266 0 0 1 .532 0Zm-1.647.77a26.108 26.108 0 0 1-.008 7.147.272.272 0 0 1-.542 0 27.955 27.955 0 0 1 0-7.147.275.275 0 0 1 .55 0Zm-1.67 1.769c.421 1.865.228 3.5-.029 5.388a.257.257 0 0 1-.514 0c-.21-1.858-.398-3.549 0-5.389a.272.272 0 0 1 .543 0Zm-1.655-.273c.388 1.897.26 3.508-.01 5.412-.026.28-.514.283-.54 0-.244-1.878-.347-3.54-.01-5.412a.283.283 0 0 1 .56 0Zm-1.668.911c.4 1.268.257 2.292-.026 3.572a.257.257 0 0 1-.514 0c-.241-1.262-.354-2.312-.023-3.572a.283.283 0 0 1 .563 0Z",
};

/**
 * Spotify's official icon, with the wave lines cut out so the surface shows
 * through. Green is only valid on a black or white background; otherwise the
 * mark is monochrome, inheriting the surrounding text colour.
 */
const spotifyPath =
  "m122.37,3.31C61.99.91,11.1,47.91,8.71,108.29c-2.4,60.38,44.61,111.26,104.98,113.66,60.38,2.4,111.26-44.6,113.66-104.98C229.74,56.59,182.74,5.7,122.37,3.31Zm46.18,160.28c-1.36,2.4-4.01,3.6-6.59,3.24-.79-.11-1.58-.37-2.32-.79-14.46-8.23-30.22-13.59-46.84-15.93-16.62-2.34-33.25-1.53-49.42,2.4-3.51.85-7.04-1.3-7.89-4.81-.85-3.51,1.3-7.04,4.81-7.89,17.78-4.32,36.06-5.21,54.32-2.64,18.26,2.57,35.58,8.46,51.49,17.51,3.13,1.79,4.23,5.77,2.45,8.91Zm14.38-28.72c-2.23,4.12-7.39,5.66-11.51,3.43-16.92-9.15-35.24-15.16-54.45-17.86-19.21-2.7-38.47-1.97-57.26,2.16-1.02.22-2.03.26-3.01.12-3.41-.48-6.33-3.02-7.11-6.59-1.01-4.58,1.89-9.11,6.47-10.12,20.77-4.57,42.06-5.38,63.28-2.4,21.21,2.98,41.46,9.62,60.16,19.74,4.13,2.23,5.66,7.38,3.43,11.51Zm15.94-32.38c-2.1,4.04-6.47,6.13-10.73,5.53-1.15-.16-2.28-.52-3.37-1.08-19.7-10.25-40.92-17.02-63.07-20.13-22.15-3.11-44.42-2.45-66.18,1.97-5.66,1.15-11.17-2.51-12.32-8.16-1.15-5.66,2.51-11.17,8.16-12.32,24.1-4.89,48.74-5.62,73.25-2.18,24.51,3.44,47.99,10.94,69.81,22.29,5.12,2.66,7.11,8.97,4.45,14.09Z";

function SpotifyMark(props: { fill: string; class?: string }) {
  return (
    <svg
      viewBox="0 0 236.05 225.25"
      aria-hidden="true"
      class={props.class ?? "size-full"}
    >
      <path d={spotifyPath} fill={props.fill} />
    </svg>
  );
}

/**
 * The current YouTube Music app mark: red disc with a white ring and play
 * triangle. Drawn at the official proportions rather than through the
 * single-colour glyph table, because the brand guidelines prefer this
 * two-colour treatment wherever the background allows it.
 */
function YouTubeMusicMark(props: { class?: string }) {
  return (
    <svg viewBox="0 0 140 140" aria-hidden="true" class={props.class}>
      <circle cx="70" cy="70" r="70" fill="#FF0033" />
      <circle
        cx="70"
        cy="70"
        r="40.32"
        fill="none"
        stroke="#FFFFFF"
        stroke-width="5.38"
      />
      <path d="M95.58 70 55.19 47.12v45.76z" fill="#FFFFFF" />
    </svg>
  );
}

/**
 * A service's mark in a circle, optionally bare. The service name always
 * appears as text beside it; the icon only reinforces it for a sighted reader
 * and labels the source for a screen reader.
 */
export function ServiceIcon(props: {
  service: ServiceId;
  size?: keyof typeof sizes;
  /**
   * `ink` inverts on a dark card, `bare` drops the circle entirely, and
   * `solid` is the filled black circle the landing page uses to mark a live
   * service.
   */
  tone?: "quiet" | "ink" | "bare" | "solid";
  class?: string;
}) {
  const size = () => props.size ?? "md";
  const service = props.service;

  if (service === "spotify") {
    return (
      <span
        role="img"
        aria-label={serviceLabel(service)}
        class={`inline-flex shrink-0 items-center justify-center rounded-pill ${
          size() === "xs" ? "size-6" : sizes[size()]
        } ${
          props.tone === "ink"
            ? "text-white"
            : props.tone === "bare"
              ? "text-current"
              : "text-ink"
        } ${props.class ?? ""}`}
      >
        <SpotifyMark
          fill={props.tone === "solid" ? "#1ED760" : "currentColor"}
        />
      </span>
    );
  }

  if (service === "youtube-music") {
    return (
      <span
        role="img"
        aria-label={serviceLabel(service)}
        class={`inline-flex shrink-0 items-center justify-center rounded-pill ${
          sizes[size()]
        } ${props.class ?? ""}`}
      >
        <YouTubeMusicMark
          class={
            props.tone === "bare" ? glyphSizes[size()] : "size-full"
          }
        />
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={serviceLabel(props.service)}
      class={`inline-flex shrink-0 items-center justify-center rounded-pill ${
        sizes[size()]
      } ${
        props.tone === "ink"
          ? "bg-white/10 text-white"
          : props.tone === "bare"
            ? "text-current"
            : props.tone === "solid"
              ? "bg-ink text-white"
            : "bg-prev text-ink"
      } ${props.class ?? ""}`}
    >
      <svg
        class={glyphSizes[size()]}
        viewBox="0 0 24 24"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d={glyphs[service]} />
      </svg>
    </span>
  );
}
