import { determineTransactionStatus } from "../src/services/pspSimulator.service.js";

/**
 * PSP Simulator - Unit Tests for Status Logic
 */
describe("PSP Simulator - Business Logic", () => {
  test("4111 prefix: Should return PENDING_3DS and a redirect function", () => {
    const result = determineTransactionStatus("4111000000000000");

    expect(result.status).toBe("PENDING_3DS");
    expect(typeof result.threeDSRedirectUrl).toBe("function");

    const url = result.threeDSRedirectUrl("test_tx");
    expect(url).toContain("/3ds-page/");
    expect(url).toContain("test_tx");
  });

  test("5555 prefix: Should return immediate SUCCESS", () => {
    const result = determineTransactionStatus("5555000000000000");
    expect(result.status).toBe("SUCCESS");
  });

  test("4000 prefix: Should return immediate FAILED", () => {
    const result = determineTransactionStatus("4000000000000000");
    expect(result.status).toBe("FAILED");
  });

  test("Default case: Unknown prefix should return FAILED", () => {
    const result = determineTransactionStatus("1234000000000000");
    expect(result.status).toBe("FAILED");
  });
});
