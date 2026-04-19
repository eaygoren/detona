export class Broadcast {
    private static instance: Broadcast;
    private listeners: { [key: string]: Array<(...args: any[]) => void> } = {};

    private constructor() { }

    /**
     *
     * @returns {Broadcast} The singleton instance of Broadcast
     */
    public static getInstance(): Broadcast {
        if (!Broadcast.instance) {
            Broadcast.instance = new Broadcast();
        }
        return Broadcast.instance;
    }

    /**
     *
     * @description Add a listener for an event
     * @param event The event name to listen for
     * @param listener The function to call when the event is emitted
     * @param context Optional context to bind the listener to
     */
    public on(event: string, listener: (...args: any[]) => void, context?: any): void {
        if (!this.listeners[event]) {
            this.listeners[event] = [];
        }
        if (context) {
            this.listeners[event].push(listener.bind(context));
        } else {
            this.listeners[event].push(listener);
        }
    }

    /**
     *
     * @description Remove a listener for an event
     * @param event The event name to stop listening for
     * @param listener The function to remove from the event
     */
    public off(event: string, listener: (...args: any[]) => void): void {
        if (!this.listeners[event]) return;
        this.listeners[event] = this.listeners[event].filter((l) => l !== listener);

        if (this.listeners[event].length === 0) {
            delete this.listeners[event];
        }
    }

    /**
     *
     * @description Emit an event, calling all listeners for that event
     * @param event The event name to emit
     * @param args The arguments to pass to the listener functions
     */
    public emit(event: string, ...args: any[]): void {
        //console.log("Broadcast", `Emitting event: <${event}>`);
        if (!this.listeners[event]) {
            console.warn("Broadcast", `No listeners for event: <${event}>`);
            return;
        }
        this.listeners[event].forEach((listener) => {
            //console.log("Broadcast", `Calling listener for <${event}>`);
            try {
                listener(...args);
            } catch (error) {
                console.error("Broadcast", `Error in listener for event "<${event}>": `, error);
            }
        });
    }

    /**
     *
     * @description Add a one-time listener for an event
     * @param event The event name to listen for once
     * @param listener The function to call when the event is emitted
     * @param context Optional context to bind the listener to
     */
    public once(event: string, listener: (...args: any[]) => void, context?: any): void {
        const onceListener = (...args: any[]) => {
            listener(...args);
            this.off(event, onceListener);
        };

        if (context) {
            this.on(event, onceListener.bind(context));
        } else {
            this.on(event, onceListener);
        }
    }

    /**
     *
     * @description Clear all listeners for a specific event
     * @param event The event name to clear
     */
    public clear(event: string): void {
        if (this.listeners[event]) {
            delete this.listeners[event];
        }
    }

    /**
     *
     * @description Clear all listeners for all events
     */
    public clearAll(): void {
        this.listeners = {};
    }
}