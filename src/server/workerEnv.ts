import { env as platformEnv, exports as platformExports } from "cloudflare:workers";

import type { Env } from "./env";
import type { JobHub } from "./jobs/JobHub";
import type { UpstreamLimiter } from "./limiter/UpstreamLimiter";
import type { UserStore } from "./userStore/UserStore";

/**
 * The Worker's own Durable Object exports, reached as loopback bindings.
 *
 * The API omits script_name for self-referencing Durable Object bindings, so
 * binding them explicitly makes cf's dashboard-diff check see a conflict after
 * every dashboard edit. ctx.exports provides the same namespaces without a
 * binding.
 */
type LoopbackExports = {
  readonly UserStore: DurableObjectNamespace<UserStore>;
  readonly JobHub: DurableObjectNamespace<JobHub>;
  readonly UpstreamLimiter: DurableObjectNamespace<UpstreamLimiter>;
};

type LoopbackBindingName = "USER_STORE" | "JOB_HUB" | "UPSTREAM_LIMITER";

export type PlatformEnv = Omit<Env, LoopbackBindingName>;

/**
 * Loopback exports are populated inside an invocation, not while modules are
 * evaluated. Every method reads the namespace when called, so a service layer
 * can be assembled at module scope and still reach the Worker's own objects.
 */
const lazyNamespace = <T extends Rpc.DurableObjectBranded | undefined>(
  read: () => DurableObjectNamespace<T>,
): DurableObjectNamespace<T> => ({
  newUniqueId: (options) => read().newUniqueId(options),
  idFromName: (name) => read().idFromName(name),
  idFromString: (id) => read().idFromString(id),
  get: (id, options) => read().get(id, options),
  getByName: (name, options) => read().getByName(name, options),
  jurisdiction: (jurisdiction) =>
    lazyNamespace(() => read().jurisdiction(jurisdiction)),
});

/** Adds the loopback Durable Object namespaces to the platform bindings. */
export const withWorkerExports = (
  raw: PlatformEnv,
  loopback?: Cloudflare.Exports,
): Env => {
  const source = (): LoopbackExports => {
    // The generated Cloudflare.Exports type widens loopback properties; the
    // Worker's own exports are the three classes declared above.
    // oxlint-disable-next-line quality/no-chained-type-assertions -- generated loopback types lose the export classes
    return (loopback ?? platformExports) as unknown as LoopbackExports;
  };

  return {
    ...raw,
    USER_STORE: lazyNamespace(() => source().UserStore),
    JOB_HUB: lazyNamespace(() => source().JobHub),
    UPSTREAM_LIMITER: lazyNamespace(() => source().UpstreamLimiter),
  };
};

/** The Worker's bindings, with its own Durable Object exports attached. */
export const env: Env = withWorkerExports(platformEnv);
