import { Context, Effect, Layer } from "effect";
import { SqlClient } from "effect/sql/SqlClient";

import type { UpstreamError } from "~/api";
import { ulid } from "~/lib/ulid";
import type { WaitlistService } from "~/lib/waitlist";

import { databaseError, firstRow } from "./error";

/** One waitlist signup as stored: the email is already lowercased. */
export interface WaitlistSignupRecord {
  readonly id: string;
  readonly service: WaitlistService;
  readonly email: string;
  readonly canTest: boolean;
  readonly createdAt: number;
}

export interface NewWaitlistSignup {
  readonly service: WaitlistService;
  readonly email: string;
  readonly canTest: boolean;
}

interface WaitlistSignupRow {
  readonly id: string;
  readonly service: WaitlistService;
  readonly email: string;
  readonly canTest: number;
  readonly createdAt: number;
}

const toSignup = (row: WaitlistSignupRow): WaitlistSignupRecord => ({
  ...row,
  canTest: row.canTest === 1,
});

const signupColumns = `
  id,
  service,
  email,
  can_test AS canTest,
  created_at AS createdAt
`;

const make = Effect.gen(function* () {
  const sql = yield* SqlClient;

  /**
   * Joins a service's waitlist, idempotently. Joining again keeps the original
   * row (and its date) but remembers an offer to test if either signup made
   * one.
   */
  const join = (input: NewWaitlistSignup, now: number) =>
    sql<WaitlistSignupRow>`
      INSERT INTO waitlist_signups (id, service, email, can_test, created_at)
      VALUES (${ulid()}, ${input.service}, ${input.email}, ${input.canTest ? 1 : 0}, ${now})
      ON CONFLICT (service, email) DO UPDATE SET
        can_test = MAX(waitlist_signups.can_test, excluded.can_test)
      RETURNING ${sql.literal(signupColumns)}
    `.pipe(
      Effect.mapError(databaseError("Failed to join the waitlist")),
      Effect.flatMap(firstRow<WaitlistSignupRow>("Failed to join the waitlist")),
      Effect.map(toSignup),
    );

  /** Every signup, oldest first, for reading a list when a service is ready. */
  const list = sql<WaitlistSignupRow>`
    SELECT ${sql.literal(signupColumns)}
    FROM waitlist_signups
    ORDER BY created_at ASC, id ASC
  `.pipe(
    Effect.mapError(databaseError("Failed to read the waitlist")),
    Effect.map((rows) => rows.map(toSignup)),
  );

  return { join, list };
});

export interface WaitlistServiceShape {
  readonly join: (
    input: NewWaitlistSignup,
    now: number,
  ) => Effect.Effect<WaitlistSignupRecord, UpstreamError>;
  readonly list: Effect.Effect<
    readonly WaitlistSignupRecord[],
    UpstreamError
  >;
}

export class Waitlist extends Context.Service<Waitlist, WaitlistServiceShape>()(
  "everyplay/db/Waitlist",
) {
  static readonly make = make;
  static readonly layer = Layer.effect(this, this.make);
}
