# Bank Account Management System

A production-grade Bank Account Management System built with **Node.js**, **TypeScript**, and **PostgreSQL**, implementing **Event Sourcing** and **CQRS** (Command Query Responsibility Segregation) architectural patterns.

This project demonstrates advanced backend concepts including immutable event logs, read/write model separation, and performance optimization via snapshotting.

## 🚀 Features

- **Event Sourcing**: All state changes are persisted as a sequence of immutable events (`AccountCreated`, `MoneyDeposited`, `MoneyWithdrawn`, `AccountClosed`).
- **CQRS Architecture**: 
  - **Write Model**: Command handlers validate business rules and append events.
  - **Read Model**: Projections update optimized tables (`account_summaries`, `transaction_history`) for fast querying.
- **Snapshotting**: Automatic snapshots created every 50 events to optimize aggregate reconstruction.
- **Concurrency Control**: Optimistic concurrency using version numbers.
- **Containerization**: Fully Dockerized application and database services.

## 🛠️ Tech Stack

- **Language**: TypeScript / Node.js
- **Database**: PostgreSQL (v15-alpine)
- **Containerization**: Docker & Docker Compose
- **Libraries**: `pg` (PostgreSQL client), `express` (Web framework), `uuid`

## 📋 Prerequisites

- [Docker](https://www.docker.com/) and [Docker Compose](https://docs.docker.com/compose/) installed.
- (Optional) Node.js v18+ for local development.

## 🏁 Getting Started

1. **Clone the repository**
   ```bash
   git clone https://github.com/Srikar-jayanthi/bank-management-system.git
   cd bank-management-sys
   ```

2. **Configure Environment**
   Copy the example environment file:
   ```bash
   cp .env.example .env
   ```
   *Note: Default values in `.env.example` are configured for Docker.*

3. **Start the Application**
   Build and start the services using Docker Compose:
   ```bash
   docker-compose up --build
   ```
   - The API will be available at `http://localhost:8080`.
   - The PostgreSQL database will be initialized with the required schema on first run.

4. **Verify Installation**
   Check if the system is running:
   ```bash
   curl http://localhost:8080/health
   # Output: OK
   ```

## 📖 API Reference

### Command Endpoints (Write Side)

**1. Create Account**
- **POST** `/api/accounts`
- **Body**:
  ```json
  {
    "accountId": "acc-123",
    "ownerName": "John Doe",
    "initialBalance": 1000,
    "currency": "USD"
  }
  ```

**2. Deposit Money**
- **POST** `/api/accounts/{id}/deposit`
- **Body**:
  ```json
  {
    "amount": 500,
    "description": "Salary",
    "transactionId": "txn-001"
  }
  ```

**3. Withdraw Money**
- **POST** `/api/accounts/{id}/withdraw`
- **Body**:
  ```json
  {
    "amount": 200,
    "description": "Rent",
    "transactionId": "txn-002"
  }
  ```

**4. Close Account**
- **POST** `/api/accounts/{id}/close`
- **Body**:
  ```json
  {
    "reason": "Moving banks"
  }
  ```

### Query Endpoints (Read Side)

**1. Get Account Details**
- **GET** `/api/accounts/{id}`
- **Response**: Returns current balance and status from the read model.

**2. Get Transactions**
- **GET** `/api/accounts/{id}/transactions?page=1&pageSize=10`
- **Response**: Paginated list of transactions.

**3. Get Event Stream**
- **GET** `/api/accounts/{id}/events`
- **Response**: Full history of events for the account.

**4. Time-Travel Balance**
- **GET** `/api/accounts/{id}/balance-at/{timestamp}`
- **Response**: Reconstructed balance at a specific point in time.

### System & Maintenance

- **POST** `/api/projections/rebuild`: Rebuilds read models from the event store.
- **GET** `/api/projections/status`: Checks the status and lag of projections.

## 🏗️ Architecture Details

### Event Store Schema (`events` table)
Stores the source of truth. Columns: `event_id`, `aggregate_id`, `event_type`, `event_data`, `event_number`, `timestamp`.

### Read Models
- **`account_summaries`**: Optimized for `GET /api/accounts/{id}`.
- **`transaction_history`**: Optimized for `GET /api/accounts/{id}/transactions`.

### Snapshotting Strategy
To prevent performance degradation when loading aggregates with thousands of events, the system:
1. Checks for the latest snapshot in the `snapshots` table.
2. Loads the snapshot (if available).
3. Replays only the events that occurred *after* the snapshot.
4. Creates a new snapshot every **50 events**.

## 🧪 Testing

### Automated Verification
An automated verification script `verify.js` is included to test all system requirements, including:
- API connectivity and status codes
- Data persistence in `events` table
- Snapshot triggers (after 50 events)
- Projections accuracy (summaries, history, pagination)
- Time-travel queries
- Rebuild functionality

**To run the verification:**
1. Ensure the application is running: `docker-compose up --build`
2. Install local dependencies for the script:
   ```bash
   npm install
   ```
3. Run the script:
   ```bash
   node verify.js
   ```


## 🤝 Troubleshooting

- **Database Connection Error**: Ensure the `db` service is healthy (`docker-compose ps`).
- **`exec format error`**: This project uses `postgres:15-alpine` to ensure compatibility across different architectures (AMD64/ARM64).

## License

ISC
