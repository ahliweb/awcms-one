/**
 * Rules that a change of a stored record has to keep and that its validator
 * cannot check, because the validator sees only the fields that were sent.
 * Pure - no database, no I/O.
 */
export type ChangeProblem = { field: string; message: string };

/** The changed record would break a rule of its creation. Raised before any write. */
export class ChangeRefusedError extends Error {
  constructor(readonly problems: ChangeProblem[]) {
    super(problems.map((problem) => problem.message).join(" "));
    this.name = "ChangeRefusedError";
  }
}

/** The end of a window after a change: the one that was sent (`null` opens it), or the stored one. */
export function instantAfterChange(
  sent: Date | null | undefined,
  stored: string | null
): Date | null {
  if (sent !== undefined) return sent;
  return stored === null ? null : new Date(stored);
}

/** A window with two ends has to end after it starts, as the tables' own `…_window_check` says. */
export function assertWindowOrder(
  startsAt: Date | null,
  endsAt: Date | null
): void {
  if (startsAt && endsAt && endsAt <= startsAt) {
    throw new ChangeRefusedError([
      { field: "endsAt", message: "endsAt must be after startsAt." }
    ]);
  }
}
