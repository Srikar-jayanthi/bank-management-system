import pool from '../db';
import { EventStore } from '../store/EventStore';
import { BankAccount } from '../domain/BankAccount';

export class AccountQueryHandler {
    private eventStore: EventStore;

    constructor() {
        this.eventStore = new EventStore();
    }

    async getAccount(accountId: string) {
        const result = await pool.query(
            'SELECT * FROM account_summaries WHERE account_id = $1',
            [accountId]
        );

        if (result.rows.length === 0) {
            return null;
        }

        const row = result.rows[0];
        return {
            accountId: row.account_id,
            ownerName: row.owner_name,
            balance: parseFloat(row.balance),
            currency: row.currency,
            status: row.status
        };
    }

    async getTransactions(accountId: string, page: number = 1, pageSize: number = 10) {
        const offset = (page - 1) * pageSize;

        const countResult = await pool.query(
            'SELECT COUNT(*) FROM transaction_history WHERE account_id = $1',
            [accountId]
        );
        const totalCount = parseInt(countResult.rows[0].count);
        const totalPages = Math.ceil(totalCount / pageSize);

        const result = await pool.query(
            'SELECT * FROM transaction_history WHERE account_id = $1 ORDER BY timestamp DESC LIMIT $2 OFFSET $3',
            [accountId, pageSize, offset]
        );

        const items = result.rows.map(row => ({
            transactionId: row.transaction_id,
            type: row.type,
            amount: parseFloat(row.amount),
            description: row.description,
            timestamp: row.timestamp
        }));

        return {
            currentPage: page,
            pageSize,
            totalPages: totalPages === 0 ? 1 : totalPages,
            totalCount,
            items
        };
    }

    async getEvents(accountId: string) {
        const events = await this.eventStore.load(accountId);
        return events;
    }

    async getBalanceAt(accountId: string, timestamp: string) {
        const targetDate = new Date(timestamp);
        if (isNaN(targetDate.getTime())) {
            throw new Error('Invalid timestamp');
        }

        const events = await this.eventStore.load(accountId);

        // Filter events up to the timestamp
        const filteredEvents = events.filter(e => new Date(e.timestamp) <= targetDate);

        // Replay events
        const aggregate = new BankAccount(accountId);
        aggregate.replay(filteredEvents);

        return {
            accountId,
            balanceAt: aggregate.Balance,
            timestamp: timestamp // return original string as requested
        };
    }
}
