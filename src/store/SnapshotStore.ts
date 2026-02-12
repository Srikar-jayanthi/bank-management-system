import pool from '../db';
import { v4 as uuidv4 } from 'uuid';

export interface Snapshot {
    aggregateId: string;
    data: any;
    lastEventNumber: number;
    createdAt: Date;
}

export class SnapshotStore {
    async save(aggregateId: string, data: any, lastEventNumber: number) {
        const snapshotId = uuidv4();
        // Upsert logic
        await pool.query(
            `INSERT INTO snapshots (snapshot_id, aggregate_id, snapshot_data, last_event_number, created_at)
             VALUES ($1, $2, $3, $4, NOW())
             ON CONFLICT (aggregate_id) DO UPDATE
             SET snapshot_data = $3, last_event_number = $4, created_at = NOW()`,
            [snapshotId, aggregateId, data, lastEventNumber]
        );
    }

    async load(aggregateId: string): Promise<Snapshot | null> {
        const result = await pool.query(
            'SELECT * FROM snapshots WHERE aggregate_id = $1',
            [aggregateId]
        );

        if (result.rows.length === 0) {
            return null;
        }

        const row = result.rows[0];
        return {
            aggregateId: row.aggregate_id,
            data: row.snapshot_data,
            lastEventNumber: row.last_event_number,
            createdAt: row.created_at
        };
    }
}
