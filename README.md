# Wallet Service – Backend Assignment 

A robust, production-grade WalletService built with NestJS. This project demonstrates how to handle financial transactions safely in a concurrent environment, even with in-memory storage.


---


## Features Implemented

- **Concurrency Safety**: Implemented a per-user **Mutex** (Lock) to prevent race conditions. Concurrent credit/debit requests for the same user are processed sequentially, ensuring the balance is never corrupted.
- **Clean Architecture**:
  - **Repository Pattern**: Decouples business logic from the storage mechanism. Swapping the in-memory `Map` for MongoDB or PostgreSQL would only require creating a new Repository implementation.
  - **DTOs & Validation**: Strict input validation using `class-validator` to ensure data integrity before it reaches the service layer.
- **Documentation**: Fully documented API using **Swagger/OpenAPI**.
- **Testing**: Comprehensive **Unit Tests** and **Concurrency Tests** to verify thread safety.

---

## 🛠️ How to Run

### 1. Install Dependencies
```bash
npm install
# If you encounter peer dependency issues (due to NestJS v11 + Swagger):
npm install --legacy-peer-deps
```

### 2. Start the Server
```bash
npm run start
```
The server will start on `http://localhost:3000`.

### 3. Run Tests
```bash
npm test
```
*Watch the console for the "concurrent requests" test case – it proves the Mutex is working!*

### 4. Explore API Docs
Open http://localhost:3000/docs in your browser to see the Swagger UI.

---
##  Architecture Overview

- Controller Layer → Handles HTTP requests & validation.
- Service Layer → Business logic & transaction handling.
- Repository Layer → Abstracts data persistence.
- Mutex Layer → Ensures per-user atomic operations.

The WalletService depends on abstractions (Repository interface), not concrete implementations.
This enables easy replacement of in-memory storage with a real database.
---

## API Overview

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `POST` | `/wallet/credit` | Adds funds to a user's wallet. |
| `POST` | `/wallet/debit` | Removes funds (if sufficient balance). |
| `GET` | `/wallet/balance` | Returns current balance. |

*Initial state: User `u1` starts with `100`.*

---
## Edge Cases Considered

- Negative or zero amounts (rejected via validation).
- Concurrent credit + debit on same user.
- Large transaction values.
- Unknown user (create-on-first-use behavior).

---
## Observability

- Structured logging using NestJS Logger.
- Logs include:
  - userId
  - operation type (credit/debit)
  - amount
  - resulting balance
- Makes debugging transaction discrepancies easier.
---
### Example Race Condition Without Mutex

Initial Balance: 100

Request A: Credit 50
Request B: Debit 30

Without locking:
Both read 100.
A writes 150.
B writes 70.
Final balance = 70 (incorrect)

With Mutex:
A completes → balance 150.
B reads 150 → writes 120.
Final balance = 120 (correct)
---
##  Design Decisions & Trade-offs

### 1. Concurrency Handling (The Mutex)
**Challenge:** In Node.js, even though it's single-threaded, `await` yields control. If two requests fetch a balance of `100` simultaneously, both might write back `150` (credit 50) and `70` (debit 30), causing a "Lost Update".
**Solution:** I implemented a `Mutex` class. It queues tasks for a specific `userId`.
**Trade-off:** This works perfectly for a single server instance. It does not work across multiple servers (see "Real World" below).

### 2. In-Memory Repository
**Decision:** Used a `Map<string, Wallet>` wrapped in a `WalletRepository` class.
**Benefit:** Keeps the `WalletService` clean. The service doesn't know *how* data is stored, only that it can `get` and `upsert`.

### 3. Money Representation
**Decision:** Used `number` (floats) as per the assignment.
**Note:** In a real financial system, we would use integers or a library like `decimal.js` to avoid floating-point math errors (e.g., `0.1 + 0.2 !== 0.3`).

---
## Current Limitations

- In-memory storage (data lost on restart).
- Mutex works only in single-instance deployments.
- No persistent transaction ledger.
- No idempotency key enforcement (future enhancement).
---

##  Real-World Evolution (How I would scale this)

If this were going to production with millions of users, here is how I would evolve it:

1.  **Persistence**: Replace the in-memory Map with a transactional database like **PostgreSQL**.
    *   *Why?* ACID compliance is crucial for money.
2.  **Distributed Locking**: Replace the in-memory Mutex with **Redis Redlock** or use **Database Row Locking** (`SELECT ... FOR UPDATE`).
    *   *Why?* The current Mutex only works on one server. If we scale to 10 containers, two requests could hit different servers and race again.
3.  **Idempotency**: Add an `Idempotency-Key` header to requests.
    *   *Why?* If a client sends a "Credit ₹50" request and the network times out, they might retry. We need to ensure we don't credit them twice.
4.  **Audit Logging**: Store a ledger of every transaction (Credit/Debit events), not just the current balance.
    *   *Why?* To reconstruct history and debug discrepancies.
