import { handleWebhookStatusUpdate } from "../services/transaction.service.js";
/**
 * Routes to handle asynchronous updates from the PSP.
 */
export default async function webhooksRoutes(fastify) {
  fastify.post(
    "/webhooks/psp",
    {
      schema: {
        summary: "PSP Webhook for status updates",
        description:
          "Endpoint for the PSP Simulator to notify the Gateway about transaction final results.",
        tags: ["Webhooks"],
        body: {
          type: "object",
          required: ["transactionId", "status", "final_amount"],
          properties: {
            transactionId: {
              type: "string",
              description: "Internal PSP transaction reference",
              example: "psp_abc_12345",
            },
            status: {
              type: "string",
              enum: ["SUCCESS", "FAILED"],
              example: "SUCCESS",
            },
            final_amount: {
              type: "number",
              description: "Final processed amount",
              example: 100.5,
            },
          },
        },
        response: {
          200: {
            description:
              "Webhook received and processed (or ignored if already in final state)",
            type: "object",
            oneOf: [
              {
                description: "Webhook processed successfully",
                properties: {
                  ok: { type: "boolean", example: true },
                  message: {
                    type: "string",
                    example: "transaction was successful",
                  },
                },
                required: ["ok", "message"],
              },
              {
                description:
                  "Webhook ignored (transaction already in final state)",
                properties: {
                  message: {
                    type: "string",
                    example: "Transaction already in final state",
                  },
                },
                required: ["message"],
              },
            ],
          },
          400: {
            description: "Invalid state transition or validation error",
            type: "object",
            properties: {
              error: {
                type: "string",
                example: "Invalid transition from SUCCESS to FAILED",
              },
            },
          },
          404: {
            description: "Transaction not found",
            type: "object",
            properties: {
              error: { type: "string", example: "Transaction not found" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      // Destructure and rename fields to match our internal domain logic
      const {
        transactionId: pspRef,
        final_amount,
        status: pspStatus,
      } = request.body;

      try {
        const result = await handleWebhookStatusUpdate(
          pspRef,
          pspStatus,
          final_amount,
          fastify.transactionRepo,
        );
        // If the transaction is already finished, we acknowledge without further action
        if (result.status === "IGNORED") {
          return { message: "Transaction already in final state" };
        }

        return { ok: true, message: "transaction was successful" };
      } catch (err) {
        // Handle specific business logic exceptions
        if (err.message === "TRANSACTION_NOT_FOUND") {
          return reply.status(404).send({ error: "Transaction not found" });
        }
        // Return 400 for invalid state transitions or data errors
        return reply.status(400).send({ error: err.message });
      }
    },
  );
}
