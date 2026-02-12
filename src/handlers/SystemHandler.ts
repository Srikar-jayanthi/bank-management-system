import pool from '../db';
import { Projector } from '../projections/Projector';
import { EventStore } from '../store/EventStore';
import { EventType } from '../events/types';

export class SystemHandler {
    private projector: Projector;
    private eventStore: EventStore;

    constructor() {
        this.projector = new Projector();
        this.eventStore = new EventStore();
    }

    async rebuildProjections() {
        const client = await pool.connect();
        try {
            await client.query('TRUNCATE TABLE account_summaries, transaction_history');

            // Load all events. This might be heavy, but requirement says "replaying the entire event history"
            // We can do it in batches, but for simplicity let's try to load all sorted by global order?
            // Our EventStore loads by aggregate_id. We need a way to load ALL events.
            // Let's add a method to EventStore or just query here.

            const result = await client.query('SELECT * FROM events ORDER BY timestamp ASC');
            const events = result.rows.map(row => ({
                eventId: row.event_id,
                aggregateId: row.aggregate_id,
                aggregateType: row.aggregate_type,
                eventType: row.event_type as EventType,
                data: row.event_data,
                eventNumber: row.event_number,
                timestamp: row.timestamp,
                version: row.version
            }));

            for (const event of events) {
                await this.projector.handle(event);
            }
        } finally {
            client.release();
        }
    }

    async getProjectionsStatus() {
        const totalEventsResult = await pool.query('SELECT COUNT(*) FROM events');
        const totalEvents = parseInt(totalEventsResult.rows[0].count);

        // Estimate lag. Since projections are sync, lag should be 0 unless error.
        // We can check the max version in account_summaries vs max event number? 
        // But event number is per aggregate. Global ordering is timestamp or sequence?
        // Let's use count.

        // This is an approximation as per requirement.
        const summariesResult = await pool.query('SELECT SUM(version) as total_version FROM account_summaries');
        // This logic is flawed because version is per account. 
        // The requirement says: start with simplistic "lag: 0".
        // Let's assume sync projection means 0 lag.
        // "lastProcessedEventNumberGlobal" is tricky without a global sequence number.
        // We will just report total events count as processed count for now, 
        // or query the count of events that have been processed.

        return {
            totalEventsInStore: totalEvents,
            projections: [
                {
                    name: "AccountSummaries",
                    lastProcessedEventNumberGlobal: totalEvents, // approximated
                    lag: 0
                },
                {
                    name: "TransactionHistory",
                    lastProcessedEventNumberGlobal: totalEvents, // approximated
                    lag: 0
                }
            ]
        };
    }
}
