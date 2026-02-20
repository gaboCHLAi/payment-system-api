import { jest } from "@jest/globals";

// 1. Mock the PSP client with the same named export shape used in the service
jest.unstable_mockModule("../src/clients/psp.client.js", () => ({
  callPspSimulator: jest.fn().mockResolvedValue({
    data: {
      status: "PENDING_3DS",
      transactionId: "psp_tx_123",
      threeDSRedirectUrl: (id) => `http://localhost/3ds/${id}`,
    },
  }),
}));

// 2. Import services and domain logic dynamically AFTER the mock is defined
const { processPspPayment, handleWebhookStatusUpdate } =
  await import("../src/services/transaction.service.js");
const { TransactionStatus, transition } =
  await import("../src/domain/transactionStateMachine.js");

describe("Payment Integration - Mandatory Tests", () => {
  // Mock Repository for Dependency Injection
  const mockRepo = {
    create: jest.fn(),
    update: jest.fn(),
    findByPspRef: jest.fn(),
    updateStatusAtomically: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("1. Transaction State Transitions", () => {
    test("allows valid transition: CREATED -> PENDING_3DS", () => {
      const next = transition(
        TransactionStatus.CREATED,
        TransactionStatus.PENDING_3DS,
      );
      expect(next).toBe(TransactionStatus.PENDING_3DS);
    });

    test("rejects invalid transition: SUCCESS -> FAILED", () => {
      expect(() =>
        transition(TransactionStatus.SUCCESS, TransactionStatus.FAILED),
      ).toThrow("Invalid state transition from SUCCESS to FAILED");
    });
  });

  describe("2. Webhook Idempotency", () => {
    test("updates amount and status on first webhook", async () => {
      mockRepo.updateStatusAtomically.mockResolvedValue({ count: 1 });

      const result = await handleWebhookStatusUpdate(
        "psp_ref_123",
        "SUCCESS",
        150.0,
        mockRepo,
      );

      expect(result.ok).toBe(true);
      expect(mockRepo.updateStatusAtomically).toHaveBeenCalledWith(
        "psp_ref_123",
        TransactionStatus.SUCCESS,
        150.0,
      );
    });

    test("ignores second webhook if transaction is already SUCCESS", async () => {
      // Mock: 0 rows updated means transaction was already in a final state
      mockRepo.updateStatusAtomically.mockResolvedValue({ count: 0 });
      mockRepo.findByPspRef.mockResolvedValue({
        id: "tx_123",
        status: "SUCCESS",
      });

      const result = await handleWebhookStatusUpdate(
        "psp_ref_123",
        "SUCCESS",
        100.5,
        mockRepo,
      );

      expect(result.status).toBe("IGNORED");
    });

    test("throws TRANSACTION_NOT_FOUND when transaction does not exist", async () => {
      mockRepo.updateStatusAtomically.mockResolvedValue({ count: 0 });
      mockRepo.findByPspRef.mockResolvedValue(null);

      await expect(
        handleWebhookStatusUpdate(
          "psp_missing",
          "SUCCESS",
          100.5,
          mockRepo,
        ),
      ).rejects.toThrow("TRANSACTION_NOT_FOUND");
    });
  });

  describe("3. PSP Simulator Behavior (Mocked)", () => {
    test("maps PSP 'PENDING_3DS' to internal 'PENDING_3DS'", async () => {
      mockRepo.create.mockResolvedValue({
        id: "tx_999",
        status: TransactionStatus.CREATED,
      });
      mockRepo.update.mockResolvedValue({
        id: "tx_999",
        status: TransactionStatus.PENDING_3DS,
        pspReference: "psp_tx_123",
        threeDSRedirect: "http://localhost/3ds/psp_tx_123",
      });

      const result = await processPspPayment(
        100.5,
        "USD",
        { cardNumber: "4111000000000000", cvv: "123", cardExpiry: "12/25" },
        mockRepo,
      );

      expect(result.status).toBe(TransactionStatus.PENDING_3DS);
      expect(result.pspReference).toBe("psp_tx_123");
      expect(result.threeDSRedirect).toContain("/3ds/");
      expect(mockRepo.create).toHaveBeenCalled();
    });
  });
});
