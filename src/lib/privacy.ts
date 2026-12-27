/**
 * The retention facts the privacy policy states.
 *
 * They live here rather than in the page so one list is the single source of
 * truth, and so the copy can be tested without rendering a Solid page.
 */
export interface RetentionRow {
  readonly what: string;
  readonly keptFor: string;
}

export const retentionRows: readonly RetentionRow[] = [
  {
    what: "Backups you download",
    keptFor: "24 hours, then deleted",
  },
  {
    what: "Files you upload",
    keptFor: "7 days, then deleted",
  },
  {
    what: "Plays from a disconnected service",
    keptFor: "Kept unless you choose to delete them",
  },
  {
    what: "Job history and matched tracks",
    keptFor: "Deleted within 30 days of creation",
  },
  {
    what: "Deleted accounts",
    keptFor: "Removed within 24 hours",
  },
  {
    what: "Waitlist signups",
    keptFor: "Until that service launches or you ask us to remove them",
  },
];
