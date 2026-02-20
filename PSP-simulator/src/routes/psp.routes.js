/**
 * PSP Simulator: Handles transaction requests and simulates background processing.
 */
import { v4 as uuidv4 } from "uuid";
import {
  determineTransactionStatus,
  scheduleWebhook,
} from "../services/pspSimulator.service.js";

export default async function pspRoutes(fastify) {
  fastify.post(
    "/psp/transactions",
    {
      schema: {
        summary: "PSP Simulator (Internal Use Only)",
        tags: ["PSP Simulator"],
        body: {
          type: "object",
          required: [
            "amount",
            "currency",
            "cardNumber",
            "orderId",
            "callbackUrl",
          ],
          properties: {
            amount: { type: "number" },
            currency: { type: "string" },
            cardNumber: { type: "string" },
            cardExpiry: { type: "string" },
            cvv: { type: "string" },
            orderId: { type: "string" },
            callbackUrl: { type: "string" },
          },
        },
        response: {
          200: {
            type: "object",
            properties: {
              transactionId: { type: "string" },
              status: { type: "string" },
              threeDSRedirectUrl: { type: "string", nullable: true },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { cardNumber, amount, callbackUrl } = request.body;
      // Generate a unique transaction ID for the PSP provider side
      const pspId = uuidv4();

      // Get status from service
      const decision = determineTransactionStatus(cardNumber);

      const status = decision.status;
      // Generate redirect URL if 3DS is required
      const threeDSRedirectUrl = decision.threeDSRedirectUrl
        ? decision.threeDSRedirectUrl(pspId)
        : null;
      // Asynchronously trigger webhook without blocking the main response
      scheduleWebhook(callbackUrl, pspId, amount, status).catch((err) => {
        fastify.log.error(
          { err, pspId, callbackUrl },
          "[PSP Simulator] Failed to schedule asynchronous webhook",
        );
      });

      return {
        transactionId: pspId,
        status,
        threeDSRedirectUrl,
      };
    },
  );
}
