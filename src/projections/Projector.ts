import pool from '../db';
import { Event } from '../events/types';
import { v4 as uuidv4 } from 'uuid'; // Need distinct transaction ID for history if not provided in event? 
// Actually transactionId is in event data for Deposit/Withdraw. 
// For AccountCreated/Closed we might not have one, or just ignore for history?
// Requirement: "transaction_history: ... list of all deposits and withdrawals"
// AccountCreated/Closed don't seem like transactions in that sense, or maybe they are?
// Table has 'type' (DEPOSIT/WITHDRAW/???). 
// Let's assume only Deposit and Withdraw go to transaction_history.

export class Projector {
    async handle(event: Event) {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            switch (event.eventType) {
                case 'AccountCreated':
                    await client.query(
                        `INSERT INTO account_summaries (account_id, owner_name, balance, currency, status, version)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (account_id) DO NOTHING`,
                        [
                            event.aggregateId,
                            event.data.ownerName,
                            event.data.initialBalance,
                            event.data.currency,
                            'OPEN',
                            event.eventNumber
                        ]
                    );
                    break;

                case 'MoneyDeposited':
                    await client.query(
                        `UPDATE account_summaries 
             SET balance = balance + $1, version = $2 
             WHERE account_id = $3 AND version < $2`,
                        [event.data.amount, event.eventNumber, event.aggregateId]
                    );

                    await client.query(
                        `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (transaction_id) DO NOTHING`,
                        [
                            event.data.transactionId,
                            event.aggregateId,
                            'DEPOSIT',
                            event.data.amount,
                            event.data.description,
                            event.timestamp
                        ]
                    );
                    break;

                case 'MoneyWithdrawn':
                    await client.query(
                        `UPDATE account_summaries 
             SET balance = balance - $1, version = $2 
             WHERE account_id = $3 AND version < $2`,
                        [event.data.amount, event.eventNumber, event.aggregateId]
                    );

                    await client.query(
                        `INSERT INTO transaction_history (transaction_id, account_id, type, amount, description, timestamp)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (transaction_id) DO NOTHING`,
                        [
                            event.data.transactionId,
                            event.aggregateId,
                            'WITHDRAW',
                            event.data.amount,
                            event.data.description,
                            event.timestamp
                        ]
                    );
                    break;

                case 'AccountClosed':
                    await client.query(
                        `UPDATE account_summaries 
             SET status = 'CLOSED', version = $1 
             WHERE account_id = $2 AND version < $1`,
                        [event.eventNumber, event.aggregateId]
                    );
                    break;
            }

            await client.query('COMMIT');
        } catch (e) {
            await client.query('ROLLBACK');
            console.error('Projection failed:', e);
            // In a real system, we might want to retry or log to a dead letter queue.
            // For this synchronous setup, failing the projection might be acceptable or we just log it. 
            // User recommendation: "Error Handling... Provide clear error messages". 
            // But this is background projection (even if sync).
            throw e;
        } finally {
            client.release();
        }
    }
}
