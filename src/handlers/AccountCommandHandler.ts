import { EventStore } from '../store/EventStore';
import { BankAccount } from '../domain/BankAccount';
import { EventType } from '../events/types';
import { Projector } from '../projections/Projector';

export class AccountCommandHandler {
    private eventStore: EventStore;
    private projector: Projector;

    constructor() {
        this.eventStore = new EventStore();
        this.projector = new Projector();
    }

    async handleCreateAccount(data: { accountId: string; ownerName: string; initialBalance: number; currency: string }) {
        const aggregate = new BankAccount(data.accountId);
        const events = await this.eventStore.load(data.accountId);
        aggregate.replay(events);

        const newEvent = aggregate.create(data.ownerName, data.initialBalance, data.currency);

        const storedEvent = await this.eventStore.save(
            data.accountId,
            'BankAccount',
            newEvent.type as EventType,
            newEvent.data,
            aggregate.Version
        );

        await this.projector.handle(storedEvent);
    }

    async handleDeposit(accountId: string, data: { amount: number; description: string; transactionId: string }) {
        const aggregate = new BankAccount(accountId);
        const events = await this.eventStore.load(accountId);

        // If no events found, account doesn't exist
        if (events.length === 0) {
            // aggregate status is NOT_CREATED by default
        }

        aggregate.replay(events);

        const newEvent = aggregate.deposit(data.amount, data.description, data.transactionId);

        if (newEvent) { // If null, means idempotent (already processed)
            const storedEvent = await this.eventStore.save(
                accountId,
                'BankAccount',
                newEvent.type as EventType,
                newEvent.data,
                aggregate.Version
            );
            await this.projector.handle(storedEvent);
        }
    }

    async handleWithdraw(accountId: string, data: { amount: number; description: string; transactionId: string }) {
        const aggregate = new BankAccount(accountId);
        const events = await this.eventStore.load(accountId);
        aggregate.replay(events);

        const newEvent = aggregate.withdraw(data.amount, data.description, data.transactionId);

        if (newEvent) {
            const storedEvent = await this.eventStore.save(
                accountId,
                'BankAccount',
                newEvent.type as EventType,
                newEvent.data,
                aggregate.Version
            );
            await this.projector.handle(storedEvent);
        }
    }

    async handleClose(accountId: string, data: { reason: string }) {
        const aggregate = new BankAccount(accountId);
        const events = await this.eventStore.load(accountId);
        aggregate.replay(events);

        const newEvent = aggregate.close(data.reason);

        const storedEvent = await this.eventStore.save(
            accountId,
            'BankAccount',
            newEvent.type as EventType,
            newEvent.data,
            aggregate.Version
        );
        await this.projector.handle(storedEvent);
    }
}
