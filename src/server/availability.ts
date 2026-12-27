import { Context, Effect, Layer } from "effect";

import { type Config, ServiceId } from "~/api";

import { capabilitiesOf } from "./services/capabilities";

/**
 * Which music services this build makes available.
 *
 * There is no remote flag service: a service is switched on by changing this
 * constant and deploying. Spotify and YouTube Music are live; Apple Music,
 * Last.fm and SoundCloud stay off while they sit on the waitlist.
 */
export const SERVICE_ENABLED = {
  spotify: true,
  "youtube-music": true,
  "apple-music": false,
  lastfm: false,
  soundcloud: false,
} as const satisfies Record<ServiceId, boolean>;

/** Every music service, in the order the contract lists them. */
export const SERVICE_IDS = ServiceId.literals;

/**
 * Development and test source. Production has no override binding, so every
 * request sees `SERVICE_ENABLED`; a local run or a test can switch any service
 * on or off without editing the constant.
 */
export interface AvailabilitySource {
  /** Development only: JSON `{ "service-<id>": boolean }` overrides. */
  readonly SERVICE_OVERRIDE?: string;
}

export interface AvailabilityService {
  /** Whether a service may be used. */
  readonly isServiceEnabled: (id: ServiceId) => Effect.Effect<boolean>;
  /** Every service and its capabilities, for `GET /api/config`. */
  readonly snapshot: Effect.Effect<Config>;
}

/**
 * A value `JSON.parse` can produce. Naming it keeps the override reader free
 * of `unknown` dictionaries, so each entry is narrowed before it is trusted.
 */
type JsonValue =
  | string
  | number
  | boolean
  | null
  | readonly JsonValue[]
  | { readonly [key: string]: JsonValue };

const isJsonObject = (
  value: unknown,
): value is { readonly [key: string]: JsonValue } =>
  typeof value === "object" && value !== null && !Array.isArray(value);

const overrideKey = (service: ServiceId): `service-${ServiceId}` =>
  `service-${service}`;

/**
 * Reads the development override. Entries that are not booleans are ignored
 * rather than treated as `false`, so a typo in the override cannot silently
 * switch a working service off. Invalid JSON ignores the whole override.
 */
const readOverride = (
  raw: string | undefined,
): ReadonlyMap<ServiceId, boolean> => {
  if (!raw) return new Map();

  let parsed: unknown;

  try {
    parsed = JSON.parse(raw);
  } catch {
    return new Map();
  }

  if (!isJsonObject(parsed)) return new Map();

  return new Map(
    SERVICE_IDS.flatMap((service) => {
      const value = parsed[overrideKey(service)];

      return typeof value === "boolean"
        ? [[service, value] as const]
        : [];
    }),
  );
};

const make = (source: AvailabilitySource): Effect.Effect<AvailabilityService> =>
  Effect.sync(() => {
    const overrides = readOverride(source.SERVICE_OVERRIDE);

    const isServiceEnabled = (id: ServiceId): Effect.Effect<boolean> =>
      Effect.succeed(overrides.get(id) ?? SERVICE_ENABLED[id]);

    // A disabled service still carries its capabilities: the landing page says
    // what is planned and the UI explains a disabled transfer target.
    const services = SERVICE_IDS.map((id) => [
      id,
      {
        enabled: overrides.get(id) ?? SERVICE_ENABLED[id],
        capabilities: capabilitiesOf(id),
      },
    ] as const);

    // `Object.fromEntries` loses the literal keys; the list above is built
    // from exactly the contract's list, so the shape is the contract's.
    const snapshot = Effect.succeed({
      services: Object.fromEntries(services) as Config["services"],
    });

    return { isServiceEnabled, snapshot } satisfies AvailabilityService;
  });

export class ServiceAvailability extends Context.Service<
  ServiceAvailability,
  AvailabilityService
>()("everyplay/ServiceAvailability") {
  static readonly make = make;

  static readonly layer = (source: AvailabilitySource = {}) =>
    Layer.effect(this, this.make(source));
}
