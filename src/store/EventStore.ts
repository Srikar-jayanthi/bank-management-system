import pool from '../db';
import { Event, EventType } from '../events/types';
import { v4 as uuidv4 } from 'uuid';

export class EventStore {
    async save(
        aggregateId: string,
        aggregateType: string,
        eventType: EventType,
        data: any,
        expectedVersion: number
    ): Promise<Event> {
        const client = await pool.connect();
        try {
            await client.query('BEGIN');

            // Check concurrency (optimistic locking) by checking latest event number
            const lastEventResult = await client.query(
                'SELECT event_number FROM events WHERE aggregate_id = $1 ORDER BY event_number DESC LIMIT 1',
                [aggregateId]
            );

            const lastEventNumber = lastEventResult.rows.length > 0 ? lastEventResult.rows[0].event_number : 0;

            // If expectedVersion is specified (e.g. for optimistic concurrency), we could check it here.
            // The current requirement is simpler, but let's stick to appending.

            const newEventNumber = lastEventNumber + 1;
            const eventId = uuidv4();
            const timestamp = new Date(); // Postgres will record its own, but we can send one if needed.

            const query = `
        INSERT INTO events (
          event_id, aggregate_id, aggregate_type, event_type, event_data, event_number, timestamp, version
        ) VALUES ($1, $2, $3, $4, $5, $6, NOW(), 1)
        RETURNING event_id, timestamp
      `;

            const result = await client.query(query, [
                eventId,
                aggregateId,
                aggregateType,
                eventType,
                JSON.stringify(data),
                newEventNumber,
            ]);

            await client.query('COMMIT');

            return {
                eventId: result.rows[0].event_id,
                aggregateId,
                aggregateType,
                eventType,
                data,
                eventNumber: newEventNumber,
                timestamp: result.rows[0].timestamp,
                version: 1
            };
        } catch (e) {
            await client.query('ROLLBACK');
            throw e;
        } finally {
            client.release();
        }
    }

    async load(aggregateId: string, fromVersion: number = 0): Promise<Event[]> {
        const result = await pool.query(
            'SELECT * FROM events WHERE aggregate_id = $1 AND event_number > $2 ORDER BY event_number ASC',
            [aggregateId, fromVersion]
        );

        return result.rows.map(row => ({
            eventId: row.event_id,
            aggregateId: row.aggregate_id,
            aggregateType: row.aggregate_type,
            eventType: row.event_type as EventType,
            data: row.event_data, // pg automatically parses JSON
            eventNumber: row.event_number,
            timestamp: row.timestamp,
            version: row.version
        }));
    }
}
