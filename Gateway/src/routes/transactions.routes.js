import { processPspPayment } from "../services/transaction.service.js";
/**
 * Defines API endpoints for payment transactions.
 */
export default async function transactionRoutes(fastify) {
  fastify.post(
    "/transactions",
    {
      schema: {
        summary: "create transaction",
        body: {
          type: "object",
          required: ["amount", "currency", "cardNumber", "cardExpiry", "cvv"],
          properties: {
            amount: { type: "number", example: 100.5 },
            currency: { type: "string", example: "USD" },
            cardNumber: { type: "string", example: "4111111111111111" },
            cardExpiry: { type: "string", example: "12/25" },
            cvv: { type: "string", example: "123" },
          },
        },
        response: {
          201: {
            description: "Successful transaction or 3DS redirect initiated",
            type: "object",
            properties: {
              success: { type: "boolean", example: true },
              transactionId: { type: "string", example: "tx_987654321" },
              status: {
                type: "string",
                enum: ["SUCCESS", "PENDING_3DS", "FAILED"],
                example: "PENDING_3DS",
              },
              threeDSRedirectUrl: {
                type: "string",
                nullable: true,
                example: "http://localhost:4000/3ds/tx_987654321",
              },
            },
          },
          400: {
            description:
              "Validation error (e.g., missing fields or invalid format)",
            type: "object",
            properties: {
              error: { type: "string", example: "Bad Request" },
              message: {
                type: "string",
                example: "body should have required property 'amount'",
              },
            },
          },
          502: {
            description: "PSP connection error",
            type: "object",
            properties: {
              error: { type: "string", example: "PSP connection error" },
            },
          },
        },
      },
    },
    async (request, reply) => {
      const { amount, currency, ...cardData } = request.body;

      // Delegate business logic and external communication to the service layer
      const result = await processPspPayment(
        amount,
        currency,
        cardData,
        fastify.transactionRepo,
      );

      // Handle cases where the PSP is unreachable or returns a fatal error
      if (result.status === "FAILED" && !result.pspReference) {
        return reply.status(502).send({ error: "PSP connection error" });
      }
      // 201 Created: Successful initialization of the payment flow
      return reply.status(201).send({
        success: true,
        transactionId: result.id,
        status: result.status,
        threeDSRedirectUrl: result.threeDSRedirect,
      });
    },
  );
}
