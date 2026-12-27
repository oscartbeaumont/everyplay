import { Effect, Layer } from "effect";
import { SqlClient } from "effect/sql/SqlClient";
import { HttpRouter, HttpServer } from "effect/http";
import { HttpApiBuilder } from "effect/http-api";
import { describe, expect, it } from "vitest";

import { Api, type Config, type ServiceId } from "~/api";

import { SessionGroupLive, withAccount } from "./api";
import { Accounts } from "./db/accounts";
import { Identities } from "./db/identities";
import {
  SERVICE_ENABLED,
  ServiceAvailability,
  type AvailabilityService,
  type AvailabilitySource,
  SERVICE_IDS,
} from "./availability";
import { CAPABILITIES } from "./services/capabilities";
import { ConfigGroupLive } from "./handlers/config";
import { ConnectionsGroupLive } from "./handlers/connections";
import { MergeGroupLive } from "./handlers/merge";
import { ProfileGroupLive } from "./handlers/profiles";
import { ProfileService } from "./profiles";
import { StatsGroupLive } from "./handlers/stats";
import { ImportGroupLive } from "./imports/api";
import { SyncQueue } from "./sync/scheduler";
import { JobGroupLive } from "./jobs/api";
import { JobHubs } from "./jobs/hub";
import { Jobs } from "./jobs/jobs";
import { Session } from "./session";
import { UserStores } from "./userStore/client";
import type { UserStore } from "./userStore/UserStore";
import { TransferGroupTestLive } from "./handlers/testTransferGroup";
import { BackupGroupTestLive } from "./handlers/testBackupGroup";

/** These tests never call stats; the stub exists only to complete the layer. */
const userStores = Layer.succeed(UserStores, {
  forAccount: () => ({}) as DurableObjectStub<UserStore>,
});

/** Runs one program against a fresh availability service. */
const withAvailability = <A>(
  source: AvailabilitySource,
  program: (availability: AvailabilityService) => Effect.Effect<A>,
): Promise<A> =>
  Effect.runPromise(
    Effect.gen(function* () {
      const availability = yield* ServiceAvailability;

      return yield* program(availability);
    }).pipe(Effect.provide(ServiceAvailability.layer(source))),
  );

const defaults = {
  services: SERVICE_IDS.reduce<Record<string, Config["services"][ServiceId]>>(
    (services, id) => {
      services[id] = {
        enabled: SERVICE_ENABLED[id],
        capabilities: CAPABILITIES[id],
      };

      return services;
    },
    {},
  ),
};

describe("availability defaults", () => {
  it("serves the shipped services and hides the waitlisted ones", async () => {
    const snapshot = await withAvailability({}, (availability) =>
      availability.snapshot,
    );

    expect(snapshot).toEqual(defaults);
    expect(snapshot.services.spotify.enabled).toBe(true);
    expect(snapshot.services["youtube-music"].enabled).toBe(true);
    expect(snapshot.services["apple-music"].enabled).toBe(false);
    expect(snapshot.services.lastfm.enabled).toBe(false);
    expect(snapshot.services.soundcloud.enabled).toBe(false);
    expect(snapshot.services.spotify.capabilities.library.playlists).toBe(
      "readwrite",
    );
  });
});

describe("SERVICE_OVERRIDE", () => {
  it("replaces the defaults for the services it names", async () => {
    const snapshot = await withAvailability(
      {
        SERVICE_OVERRIDE: JSON.stringify({
          "service-lastfm": true,
          "service-youtube-music": false,
        }),
      },
      (availability) => availability.snapshot,
    );

    expect(snapshot.services.lastfm.enabled).toBe(true);
    expect(snapshot.services["youtube-music"].enabled).toBe(false);
    expect(snapshot.services["apple-music"].enabled).toBe(false);
  });

  it("ignores entries that are not booleans", async () => {
    const snapshot = await withAvailability(
      {
        SERVICE_OVERRIDE: JSON.stringify({
          "service-lastfm": "yes",
          "service-soundcloud": true,
        }),
      },
      (availability) => availability.snapshot,
    );

    expect(snapshot.services.lastfm.enabled).toBe(false);
    expect(snapshot.services.soundcloud.enabled).toBe(true);
  });

  it("ignores an override that is not valid JSON", async () => {
    const snapshot = await withAvailability(
      { SERVICE_OVERRIDE: "{not json" },
      (availability) => availability.snapshot,
    );

    expect(snapshot).toEqual(defaults);
  });

  it("answers isServiceEnabled from the same map", async () => {
    const enabled = await withAvailability(
      { SERVICE_OVERRIDE: '{"service-lastfm":true}' },
      (availability) =>
        Effect.all([
          availability.isServiceEnabled("lastfm"),
          availability.isServiceEnabled("youtube-music"),
          availability.isServiceEnabled("apple-music"),
        ]),
    );

    expect(enabled).toEqual([true, true, false]);
  });
});

const handlerFor = (source: AvailabilitySource) => {
  const apiLayer = HttpApiBuilder.layer(Api).pipe(
    Layer.provide(ConfigGroupLive(source)),
    Layer.provide(SessionGroupLive(source)),
    Layer.provide(MergeGroupLive({ TOKEN_ENCRYPTION_KEY: "test-merge-secret" })),
    Layer.provide(JobGroupLive({ PUBLIC_ORIGIN: "http://everyplay.test" })),
    Layer.provide(TransferGroupTestLive),
    Layer.provide(BackupGroupTestLive),
    Layer.provide(ImportGroupLive({})),
    // Config touches neither stats nor profiles; these only complete the Api
    // layer.
    Layer.provide(
      StatsGroupLive((request) =>
        withAccount(request, ({ account }) => Effect.succeed(account.id)),
      ).pipe(Layer.provide(userStores)),
    ),
    Layer.provide(
      ProfileGroupLive((request) =>
        withAccount(request, ({ account }) => Effect.succeed(account.id)),
      ),
    ),
    Layer.provide(
      ConnectionsGroupLive(source, (request) =>
        withAccount(request, ({ account }) => Effect.succeed(account.id)),
      ),
    ),
    Layer.provide(
      Layer.mergeAll(
        Layer.mock(ProfileService, {}),
        Layer.mock(Session, {}),
        Layer.mock(Identities, {}),
        Layer.mock(Jobs, {}),
        Layer.mock(Accounts, {}),
        Layer.succeed(SyncQueue, { enqueue: () => Effect.succeed(0) }),
        Layer.mock(JobHubs, {
          forJob: () => {
            throw new Error("not used in this test");
          },
        }),
        Layer.succeed(SqlClient, {} as SqlClient),
        userStores,
      ),
    ),
    Layer.provide(HttpServer.layerServices),
  );

  const { dispose, handler } = HttpRouter.toWebHandler(apiLayer);

  return {
    dispose,
    request: (path: string) =>
      (handler as (request: Request) => Promise<Response>)(
        new Request(`http://everyplay.test${path}`),
      ),
  };
};

describe("GET /api/config", () => {
  it("serves every service", async () => {
    const { dispose, request } = handlerFor({});

    try {
      const response = await request("/api/config");

      expect(response.status).toBe(200);
      expect(await response.json()).toEqual(defaults);
    } finally {
      await dispose();
    }
  });

  it("uses the service override when one is provisioned", async () => {
    const { dispose, request } = handlerFor({
      SERVICE_OVERRIDE: '{"service-lastfm":true}',
    });

    try {
      const response = await request("/api/config");

      expect(await response.json()).toMatchObject({
        services: {
          lastfm: { enabled: true },
          "youtube-music": { enabled: true },
        },
      });
    } finally {
      await dispose();
    }
  });
});
