import { Effect } from "effect";
import { HttpApiBuilder } from "effect/http-api";

import { Api } from "~/api";

import { ServiceAvailability, type AvailabilitySource } from "../availability";

/**
 * `GET /api/config`: the services this build offers and their capabilities.
 * The answer is the same for every request; the source only lets a local run
 * or a test override a service without changing the constant.
 */
export const ConfigGroupLive = (source: AvailabilitySource) =>
  HttpApiBuilder.group(Api, "config", (handlers) =>
    handlers.handle("config", () =>
      Effect.gen(function* () {
        const availability = yield* ServiceAvailability;

        return yield* availability.snapshot;
      }).pipe(Effect.provide(ServiceAvailability.layer(source))),
    ),
  );
