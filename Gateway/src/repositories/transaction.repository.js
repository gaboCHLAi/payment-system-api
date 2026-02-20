import { TransactionStatus } from "../domain/transactionStateMachine.js";
/**
 * Data access layer for Transactions.
 * We use a factory function to inject the Prisma instance.
 * This prevents connection leaks and duplicate instances.
 */
export function createTransactionRepository(prisma) {
  return {
    /**
     * Initializes a new transaction with a default CREATED status.
     * @param {Object} data - Contains orderId, amount, and currency.
     */
    async create(data) {
      return await prisma.transaction.create({
        data: {
          orderId: data.orderId,
          amount: data.amount,
          currency: data.currency,
          status: TransactionStatus.CREATED,
        },
      });
    },

    /**
     * Updates an existing transaction by its UUID.
     * @param {string} id - The internal database ID (UUID).
     * @param {Object} updateData - Fields to be updated.
     */
    async update(id, updateData) {
      return await prisma.transaction.update({
        where: { id },
        data: updateData,
      });
    },

    /**
     * Retrieves a transaction using the external reference provided by the PSP.
     * @param {string} pspReference - The unique ID from the Payment Service Provider.
     */
    async findByPspRef(pspReference) {
      if (!pspReference) return null;
      return await prisma.transaction.findUnique({
        where: { pspReference },
      });
    },

    /**
     * Performs an ATOMIC update to prevent Race Conditions.
     * Ensures idempotency by updating ONLY IF the status is not final.
     */
    async updateStatusAtomically(pspRef, nextStatus, finalAmount) {
      return await prisma.transaction.updateMany({
        where: {
          pspReference: pspRef,
          status: {
            notIn: [TransactionStatus.SUCCESS, TransactionStatus.FAILED],
          },
        },
        data: {
          status: nextStatus,
          finalAmount: finalAmount,
          updatedAt: new Date(),
        },
      });
    },
  };
}
