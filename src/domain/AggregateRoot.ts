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

    abstract apply(event: Event): void;

    replay(events: Event[]) {
        events.forEach(event => {
            this.apply(event);
            this.version = event.eventNumber;
        });
    }
}
