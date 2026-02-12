import { Event } from '../events/types';

export abstract class AggregateRoot {
    protected id: string;
    protected version: number = -1;

    constructor(id: string) {
        this.id = id;
    }

    get Id() {
        return this.id;
    }

    get Version() {
        return this.version;
    }

    // Allow setting version when loading from snapshot
    set Version(v: number) {
        this.version = v;
    }

    abstract apply(event: Event): void;
    abstract toJSON(): any;
    abstract loadSnapshot(data: any): void;

    replay(events: Event[]) {
        events.forEach(event => {
            this.apply(event);
            this.version = event.eventNumber;
        });
    }
}
