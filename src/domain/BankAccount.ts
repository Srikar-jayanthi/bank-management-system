import { AggregateRoot } from './AggregateRoot';
import { Event } from '../events/types';

export class BankAccount extends AggregateRoot {
    private balance: number = 0;
    private status: 'OPEN' | 'CLOSED' | 'NOT_CREATED' = 'NOT_CREATED';
    private processedTransactions: Set<string> = new Set();

    constructor(id: string) {
        super(id);
    }

    get Balance() {
        return this.balance;
    }

    get Status() {
        return this.status;
    }

    apply(event: Event): void {
        if (event.data && event.data.transactionId) {
            this.processedTransactions.add(event.data.transactionId);
        }
        switch (event.eventType) {
            case 'AccountCreated':
                this.status = 'OPEN';
                this.balance = event.data.initialBalance;
                break;
            case 'MoneyDeposited':
                this.balance += Number(event.data.amount);
                break;
            case 'MoneyWithdrawn':
                this.balance -= Number(event.data.amount);
                break;
            case 'AccountClosed':
                this.status = 'CLOSED';
                break;
        }
    }

    toJSON(): any {
        return {
            balance: this.balance,
            status: this.status,
            processedTransactions: Array.from(this.processedTransactions)
        };
    }

    loadSnapshot(data: any): void {
        this.balance = data.balance;
        this.status = data.status;
        if (data.processedTransactions && Array.isArray(data.processedTransactions)) {
            this.processedTransactions = new Set(data.processedTransactions);
        } else {
            this.processedTransactions = new Set();
        }
    }

    // Business logic methods
    create(ownerName: string, initialBalance: number, currency: string) {
        if (this.status !== 'NOT_CREATED') {
            throw new Error('Account already exists');
        }
        // Return event data, not the full event (EventStore handles metadata)
        return {
            type: 'AccountCreated',
            data: { ownerName, initialBalance, currency }
        };
    }

    deposit(amount: number, description: string, transactionId: string) {
        if (this.processedTransactions.has(transactionId)) {
            return null;
        }
        if (this.status === 'CLOSED') {
            throw new Error('Account is closed');
        }
        if (this.status === 'NOT_CREATED') {
            throw new Error('Account does not exist');
        }
        if (amount <= 0) {
            throw new Error('Amount must be positive');
        }
        return {
            type: 'MoneyDeposited',
            data: { amount, description, transactionId }
        };
    }

    withdraw(amount: number, description: string, transactionId: string) {
        if (this.processedTransactions.has(transactionId)) {
            return null;
        }
        if (this.status === 'CLOSED') {
            throw new Error('Account is closed');
        }
        if (this.status === 'NOT_CREATED') {
            throw new Error('Account does not exist');
        }
        if (amount <= 0) {
            throw new Error('Amount must be positive');
        }
        if (this.balance < amount) {
            throw new Error('Insufficient funds');
        }
        return {
            type: 'MoneyWithdrawn',
            data: { amount, description, transactionId }
        };
    }

    close(reason: string) {
        if (this.status === 'CLOSED') {
            throw new Error('Account is already closed');
        }
        if (this.status === 'NOT_CREATED') {
            throw new Error('Account does not exist');
        }
        if (this.balance !== 0) {
            throw new Error('Balance must be zero to close account');
        }
        return {
            type: 'AccountClosed',
            data: { reason }
        };
    }
}
