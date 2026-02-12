export type EventType =
    | 'AccountCreated'
    | 'MoneyDeposited'
    | 'MoneyWithdrawn'
    | 'AccountClosed';

export interface Event {
    eventId: string;
    aggregateId: string;
    aggregateType: string;
    eventType: EventType;
    data: any;
    eventNumber: number;
    timestamp: Date;
    version: number;
}
