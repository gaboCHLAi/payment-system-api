import axios from "axios";

/**
 * Mocks PSP behavior based on the card number prefix.
 * Used for testing different transaction flows (Success, Failure, 3DS).
 * @param {string} cardNumber
 * @returns {Object} Target status and optional redirect logic.
 */
const WEBHOOK_DELAY_MS = 3000;
const SUCCESS_PROBABILITY = 0.5;
export function determineTransactionStatus(cardNumber) {
  // Scenario: Trigger 3D Secure authentication flow
  if (cardNumber.startsWith("4111")) {
    return {
      status: "PENDING_3DS",
      threeDSRedirectUrl: (pspId) => `http://psp.local/3ds-page/${pspId}`,
    };
  }
  // Scenario: Immediate successful payment
  if (cardNumber.startsWith("5555")) return { status: "SUCCESS" };
  // Scenario: Immediate payment failure
  if (cardNumber.startsWith("4000")) return { status: "FAILED" };
  // Default fallback for any other card
  return { status: "FAILED" };
}

/**
 * Simulates an asynchronous callback (webhook) from the PSP.
 * @param {string} callbackUrl - The endpoint to notify.
 * @param {string} pspId - The PSP's unique reference for the transaction.
 * @param {number} amount
 * @param {string} status - Initial status to determine webhook outcome.
 */
export async function scheduleWebhook(callbackUrl, pspId, amount, status) {
  // Simulate network latency or background processing time (3 seconds)
  setTimeout(async () => {
    // For 3DS, simulate a random user authentication result
    const finalStatus =
      status === "PENDING_3DS"
        ? Math.random() > SUCCESS_PROBABILITY
          ? "SUCCESS"
          : "FAILED"
        : status;

    try {
      await axios.post(callbackUrl, {
        transactionId: pspId,
        final_amount: amount,
        status: finalStatus,
      });
      console.log(
        `[PSP Simulator] Webhook sent for ${pspId} -> ${finalStatus}`,
      );
    } catch (error) {
      console.error("[PSP Simulator] Webhook failed:", error.message);
    }
  }, WEBHOOK_DELAY_MS);
}
