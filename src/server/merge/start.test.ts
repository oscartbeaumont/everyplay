import { Effect, Layer } from "effect";
import { describe, expect, it } from "vitest";

import type { Job } from "../db/jobs";
import { Jobs, type CreateJobInput, type JobsService } from "../jobs/jobs";
import { startMergeJob } from "./start";

const params = {
  survivorAccountId: "account-a",
  mergedAccountId: "account-b",
} as const;

const job = (overrides: Partial<Job> = {}): Job => ({
  id: "merge-job",
  accountId: "account-a",
  kind: "merge",
  status: "running",
  paramsJson: JSON.stringify(params),
  progressJson: null,
  resultJson: null,
  error: null,
  workflowInstanceId: "merge-job",
  resultSeen: false,
  createdAt: 1,
  updatedAt: 1,
  finishedAt: null,
  ...overrides,
});

const withJobs = (
  jobs: Pick<JobsService, "list" | "create">,
  run: Effect.Effect<{ readonly id: string }, unknown, Jobs>,
) =>
  Effect.runPromise(
    run.pipe(Effect.provide(Layer.mock(Jobs, jobs))),
  );

describe("startMergeJob", () => {
  it("reuses a running job for the same pair of accounts", async () => {
    let created = 0;
    const existing = job();
    const result = await withJobs(
      {
        list: () => Effect.succeed([existing]),
        create: () => {
          created += 1;

          return Effect.die("should not create another merge job");
        },
      },
      startMergeJob(params),
    );

    expect(result.id).toBe("merge-job");
    expect(created).toBe(0);
  });

  it("starts a new job when the running merge is for another pair", async () => {
    const createdInputs: CreateJobInput[] = [];
    const result = await withJobs(
      {
        list: () =>
          Effect.succeed([
            job({
              id: "other",
              paramsJson: JSON.stringify({
                survivorAccountId: "account-a",
                mergedAccountId: "account-c",
              }),
            }),
          ]),
        create: (input) => {
          createdInputs.push(input);

          return Effect.succeed(job({ id: "new-merge", status: "queued" }));
        },
      },
      startMergeJob(params),
    );

    expect(result.id).toBe("new-merge");
    expect(createdInputs).toEqual([
      { accountId: "account-a", kind: "merge", params },
    ]);
  });

  it("starts a new job after a previous merge for the pair finished", async () => {
    const result = await withJobs(
      {
        list: () => Effect.succeed([job({ status: "succeeded" })]),
        create: () => Effect.succeed(job({ id: "retry", status: "queued" })),
      },
      startMergeJob(params),
    );

    expect(result.id).toBe("retry");
  });
});
