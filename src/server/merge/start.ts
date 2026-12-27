import { Effect, Option, Schema } from "effect";

import type { UpstreamError } from "~/api";
import { MergeJobParams } from "~/api/account";
import type { TooManyActiveJobs } from "~/api/jobs";
import { isTerminal } from "~/lib/jobs";

import { Jobs } from "../jobs/jobs";

/**
 * Whether an existing merge job is for the same pair of accounts.
 *
 * The saved `params_json` is decoded through the same schema the job was
 * created with, so a row from an older build reads as "not the same" rather
 * than being matched by string comparison.
 */
export const sameMerge = (
  paramsJson: string,
  params: MergeJobParams,
): boolean => {
  try {
    const decoded = Option.getOrNull(
      Schema.decodeUnknownOption(MergeJobParams)(JSON.parse(paramsJson)),
    );

    return (
      decoded !== null &&
      decoded.survivorAccountId === params.survivorAccountId &&
      decoded.mergedAccountId === params.mergedAccountId
    );
  } catch {
    return false;
  }
};

/**
 * Starts the merge job for a Settings link whose provider identity already
 * belongs to another account, or reuses the running job for the same pair.
 *
 * The link flow has already proved the person owns both sides (the session
 * owns the survivor, the OAuth callback owns the provider identity), so it
 * does not stop at the confirmation screen.
 */
export const startMergeJob = (
  params: MergeJobParams,
): Effect.Effect<
  { readonly id: string },
  TooManyActiveJobs | UpstreamError,
  Jobs
> =>
  Effect.gen(function* () {
    const jobs = yield* Jobs;

    const existing = (yield* jobs.list(params.survivorAccountId, 100)).find(
      (job) =>
        job.kind === "merge" &&
        !isTerminal(job.status) &&
        sameMerge(job.paramsJson, params),
    );

    if (existing !== undefined) return existing;

    return yield* jobs.create({
      accountId: params.survivorAccountId,
      kind: "merge",
      params,
    });
  });
