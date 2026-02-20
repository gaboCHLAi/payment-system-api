import * as pspClient from "../clients/psp.client.js";
import {
  transition,
  TransactionStatus,
} from "../domain/transactionStateMachine.js";
import { v4 as uuidv4 } from "uuid";

/**
 * Orchestrates the payment process: creates local record, calls PSP, and updates state.
 */
export async function processPspPayment(amount, currency, cardData, repo) {
  const orderId = uuidv4();

  // Initialize transaction record via injected repository
  const tx = await repo.create({ amount, currency, orderId });

  try {
    const pspResponse = await pspClient.callPspSimulator({
      amount,
      currency,
      ...cardData,
      orderId,
    });

    const {
      status: pspStatus,
      transactionId: pspRef,
      threeDSRedirectUrl,
    } = pspResponse.data;

    const mappedStatus = toInternalStatus(pspStatus);
    const nextStatus = transition(tx.status, mappedStatus);

    return await repo.update(tx.id, {
      status: nextStatus,
      pspReference: pspRef,
      threeDSRedirect: threeDSRedirectUrl,
    });
  } catch (error) {
    console.error("PSP Service Error:", error.message);

    // Safety check: try to mark as FAILED in DB
    try {
      const failedStatus = transition(tx.status, TransactionStatus.FAILED);
      return await repo.update(tx.id, { status: failedStatus });
    } catch (updateError) {
      console.error(
        "Failed to mark transaction as FAILED in DB:",
        updateError.message,
      );
      throw updateError;
    }
  }
}

/**
 * Processes asynchronous status updates received from PSP webhooks.
 */
export async function handleWebhookStatusUpdate(
  pspRef,
  pspStatus,
  finalAmount,
  repo,
) {
  const nextStatus = toInternalStatus(pspStatus);

  // Perform ATOMIC update at the database level using injected repo
  const updateResult = await repo.updateStatusAtomically(
    pspRef,
    nextStatus,
    finalAmount,
  );

  if (updateResult.count === 0) {
    const exists = await repo.findByPspRef(pspRef);
    if (!exists) {
      throw new Error("TRANSACTION_NOT_FOUND");
    }
    return {
      status: "IGNORED",
      message: "Transaction already in final state or not found",
    };
  }

  return { ok: true, message: `Transaction updated to ${nextStatus}` };
}

function toInternalStatus(pspStatus) {
  const statusMap = {
    SUCCESS: TransactionStatus.SUCCESS,
    FAILED: TransactionStatus.FAILED,
    PENDING_3DS: TransactionStatus.PENDING_3DS,
  };
  return statusMap[pspStatus] || TransactionStatus.FAILED;
}
