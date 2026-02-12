# Bank Account Management System

A Bank Account Management System built with Node.js, TypeScript, Event Sourcing, and CQRS.

## Prerequisites

- Docker and Docker Compose
- Node.js (for local development)

## Setup

1. Clone the repository.
2. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
3. Start the services:
   ```bash
   docker-compose up --build
   ```

## Development

- The application runs on port `8080` (default).
- The database is PostgreSQL.

## Architecture

This project uses Event Sourcing and CQRS.
- **Events**: `AccountCreated`, `MoneyDeposited`, `MoneyWithdrawn`, `AccountClosed`.
- **Projections**: `account_summaries`, `transaction_history`.
