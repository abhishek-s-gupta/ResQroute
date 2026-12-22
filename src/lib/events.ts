type Listener = (event: string, data: unknown) => void;

const globalForEvents = globalThis as unknown as {
  resqListeners?: Set<Listener>;
};

const listeners = globalForEvents.resqListeners ?? new Set<Listener>();
globalForEvents.resqListeners = listeners;

export function subscribeEvents(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function broadcastEvent(event: string, data: unknown) {
  for (const listener of listeners) {
    try {
      listener(event, data);
    } catch {
      // Ignore closed stream listeners
    }
  }
}
