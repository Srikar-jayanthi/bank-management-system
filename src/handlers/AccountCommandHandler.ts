import { EventStore } from '../store/EventStore';
import { BankAccount } from '../domain/BankAccount';
import { EventType } from '../events/types';
import { Projector } from '../projections/Projector';
import { SnapshotStore } from '../store/SnapshotStore';

export class AccountCommandHandler {
    private eventStore: EventStore;
    private projector: Projector;
    private snapshotStore: SnapshotStore;

    constructor() {
        this.eventStore = new EventStore();
        this.projector = new Projector();
        this.snapshotStore = new SnapshotStore();
    }

    private async loadAggregate(accountId: string): Promise<BankAccount> {
        const aggregate = new BankAccount(accountId);
        const snapshot = await this.snapshotStore.load(accountId);

        let fromVersion = 0;
        if (snapshot) {
            aggregate.loadSnapshot(snapshot.data);
            aggregate.Version = snapshot.lastEventNumber;
            fromVersion = snapshot.lastEventNumber;
        }

        const events = await this.eventStore.load(accountId, fromVersion);
        aggregate.replay(events);
        return aggregate;
    }

    private async handleSnapshot(aggregate: BankAccount) {
        // Snapshot every 50 events
        if (aggregate.Version > 0 && aggregate.Version % 50 === 0) {
            await this.snapshotStore.save(aggregate.Id, aggregate.toJSON(), aggregate.Version);
        }
    }

    async handleCreateAccount(data: { accountId: string; ownerName: string; initialBalance: number; currency: string }) {
        // For create, we know it's new, but let's stick to pattern or check existence
        // Loading might be overkill if we trust the caller, but let's check
        const aggregate = await this.loadAggregate(data.accountId);

        // ... logic remains ...
        const newEvent = aggregate.create(data.ownerName, data.initialBalance, data.currency);

        const storedEvent = await this.eventStore.save(
            data.accountId,
            'BankAccount',
            newEvent.type as EventType,
            newEvent.data,
            aggregate.Version
        );

        await this.projector.handle(storedEvent);
        // aggregate version is updated by replay or we need to update it manually?
        // AggregateRoot.replay updates version.
        // But here we just created an event. The aggregate state is not updated with the new event until we apply it.
        // We should apply it to validat snapshotting?
        // Actually, save() returns the event with the new version number.
        aggregate.apply(storedEvent);
        aggregate.Version = storedEvent.eventNumber;
        await this.handleSnapshot(aggregate);
    }

    async handleDeposit(accountId: string, data: { amount: number; description: string; transactionId: string }) {
        const aggregate = await this.loadAggregate(accountId);

        // ...
        const newEvent = aggregate.deposit(data.amount, data.description, data.transactionId);

        if (newEvent) {
            const storedEvent = await this.eventStore.save(
                accountId,
                'BankAccount',
                newEvent.type as EventType,
                newEvent.data,
                aggregate.Version
            );
            await this.projector.handle(storedEvent);
            aggregate.apply(storedEvent);
            aggregate.Version = storedEvent.eventNumber;
            await this.handleSnapshot(aggregate);
        }
    }

    async handleWithdraw(accountId: string, data: { amount: number; description: string; transactionId: string }) {
        const aggregate = await this.loadAggregate(accountId);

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
            aggregate.apply(storedEvent);
            aggregate.Version = storedEvent.eventNumber;
            await this.handleSnapshot(aggregate);
        }
    }

    async handleClose(accountId: string, data: { reason: string }) {
        const aggregate = await this.loadAggregate(accountId);

        const newEvent = aggregate.close(data.reason);

        const storedEvent = await this.eventStore.save(
            accountId,
            'BankAccount',
            newEvent.type as EventType,
            newEvent.data,
            aggregate.Version
        );
        await this.projector.handle(storedEvent);
        aggregate.apply(storedEvent);
        aggregate.Version = storedEvent.eventNumber;
        await this.handleSnapshot(aggregate);
    }
}
