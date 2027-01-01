import { useSyncExternalStore } from "react";

// Unread messages across all chats, as last reported by the chat list; the bottom bar shows it on Messages.
let total = 0;
const listeners = new Set<() => void>();

export function setUnreadTotal(next: number) {
  if (next === total) return;
  total = next;
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
const read = () => total;

export function useUnreadTotal(): number {
  return useSyncExternalStore(subscribe, read, read);
}
