/**
 * Enum for payment transaction states.
 */
export const TransactionStatus = {
  CREATED: "CREATED",
  PENDING_3DS: "PENDING_3DS",
  SUCCESS: "SUCCESS",
  FAILED: "FAILED",
};
/**
 * Defines valid state transitions to maintain data integrity.
 * For example, a SUCCESSFUL transaction cannot move back to PENDING.
 */
const allowedTransitions = {
  [TransactionStatus.CREATED]: [
    TransactionStatus.PENDING_3DS,
    TransactionStatus.SUCCESS,
    TransactionStatus.FAILED,
  ],
  [TransactionStatus.PENDING_3DS]: [
    TransactionStatus.SUCCESS,
    TransactionStatus.FAILED,
  ],
  [TransactionStatus.SUCCESS]: [],
  [TransactionStatus.FAILED]: [],
};
/**
 * Checks if a status update is logically permitted.
 */
export function transition(from, to) {
  const allowed = allowedTransitions[from];
  if (!allowed) throw new Error(`Unknown state: ${from}`);

  if (!allowed.includes(to)) {
    throw new Error(`Invalid state transition from ${from} to ${to}`);
  }
  return to;
}
