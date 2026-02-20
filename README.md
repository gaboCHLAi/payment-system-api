Payment Gateway Integration (PSP Simulator)
This is a test task that demonstrates a secure payment integration with a mock PSP (Payment Service Provider). The system utilizes a State Machine for transaction lifecycles, handles 3DS Authentication, and ensures Idempotent Webhook processing.

 Setup & Installation
Option 1: Docker (Recommended)
The entire system (Gateway, Simulator, and Database) is fully containerized. You can start everything with a single command:

Bash
docker-compose up --build
This will automatically handle dependencies, database migrations, and start all services.

Option 2: Local Manual Setup
If you wish to run services outside of Docker:

Database: Ensure PostgreSQL is running and update DATABASE_URL in .env.

Install & Generate:

Bash
cd Gateway && npm install && npx prisma generate
cd ../PSP-simulator && npm install
Run Services: Open two terminals and run npm run dev in both Gateway and PSP-simulator folders.

Access the visual database editor at:
URL: http://localhost:5555

API Documentation (Swagger)
URL: http://localhost:3000/docs

Automated Testing
As per requirements, tests run with a single command and have no external dependencies (Database/Network):

Bash
npm test
Test Coverage:

Transaction State Machine: Valid and invalid status transitions.

Webhook Idempotency: Duplicate webhook handling logic.

PSP Behavior: Response validation for different card prefixes.

Architecture Decisions
Layered Architecture: The project is modularized into Routes, Services, Repositories, and Domain layers. This ensures scalability and separation of concerns.

Centralized State Machine: Transaction status logic is centralized in domain/transactionStateMachine.js. This prevents invalid transitions (e.g., from SUCCESS to FAILED).

Idempotency Strategy: Upon receiving a webhook, the system checks the current transaction status. If it's already in a final state (SUCCESS or FAILED), the process terminates to prevent duplicate updates.

ES Modules (ESM): Built using modern JavaScript standards, utilizing the --experimental-vm-modules flag for Jest compatibility.

3DS Flow (High-Level)

- **Step 1**: Client calls `/transactions` on the Gateway with a `4111...` card (3DS scenario).
- **Step 2**: Gateway creates a `CREATED` transaction and calls the PSP Simulator `/psp/transactions`.
- **Step 3**: PSP Simulator returns `PENDING_3DS` with a `threeDSRedirectUrl`, which the Gateway stores and returns to the client.
- **Step 4**: After the simulated 3DS step, the PSP Simulator sends a delayed webhook to `/webhooks/psp` with the final status and processed amount.
- **Step 5**: Gateway performs an atomic update of the transaction status and final amount, ignoring duplicate webhooks once the transaction is in a final state (`SUCCESS` or `FAILED`).

curl Request Examples

1. Create Transaction (Direct Success)
   Bash
   curl -X POST http://localhost:3000/transactions \
   -H "Content-Type: application/json" \
   -d '{
   "amount": 100,
   "currency": "EUR",
   "cardNumber": "5555444433332222",
   "cardExpiry": "12/25",
   "cvv": "123"
   }'
2. Initiate 3DS Transaction
   Bash
   curl -X POST http://localhost:3000/transactions \
   -H "Content-Type: application/json" \
   -d '{
   "amount": 150,
   "currency": "EUR",
   "cardNumber": "4111222233334444",
   "cardExpiry": "10/26",
   "cvv": "999"
   }'
3. Simulate Webhook (Idempotency Test)
   Bash
   curl -X POST http://localhost:3000/webhooks/psp \
   -H "Content-Type: application/json" \
   -d '{
   "transactionId": "tx_uuid_here",
   "final_amount": 150,
   "status": "SUCCESS"
   }'
   Test Card Scenarios
   5555... → SUCCESS (Direct)

   4111... → PENDING_3DS

   4000... → FAILED
