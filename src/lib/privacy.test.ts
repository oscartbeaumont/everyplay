import { describe, expect, it } from "vitest";

import { retentionRows } from "./privacy";

describe("retentionRows", () => {
  it("states how long each kind of data is kept", () => {
    expect(retentionRows).toEqual([
      { what: "Backups you download", keptFor: "24 hours, then deleted" },
      { what: "Files you upload", keptFor: "7 days, then deleted" },
      {
        what: "Plays from a disconnected service",
        keptFor: "Kept unless you choose to delete them",
      },
      {
        what: "Job history and matched tracks",
        keptFor: "Deleted within 30 days of creation",
      },
      { what: "Deleted accounts", keptFor: "Removed within 24 hours" },
      {
        what: "Waitlist signups",
        keptFor: "Until that service launches or you ask us to remove them",
      },
    ]);
  });

  it("gives every row a label and an answer", () => {
    for (const row of retentionRows) {
      expect(row.what.length).toBeGreaterThan(0);
      expect(row.keptFor.length).toBeGreaterThan(0);
    }
  });
});
