import type { Status } from "./types";
import { normalizeStore, sampleStore, type Store } from "./study-state";

export type { LogEntry, RecallMark, RecallSnapshot, Store } from "./study-state";
export { emptyRecall, emptyStore, normalizeStore, sampleStore } from "./study-state";
export type { Status };

const KEY = "wine-expert-study-v1";

export function loadStore(): Store {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return sampleStore();
    return normalizeStore(JSON.parse(raw)) ?? sampleStore();
  } catch {
    return sampleStore();
  }
}

export function saveStore(store: Store) {
  localStorage.setItem(KEY, JSON.stringify(store));
}

export async function fetchRemoteStore(): Promise<Store | null> {
  const response = await fetch("/api/state", { credentials: "same-origin" });
  if (!response.ok) throw new Error(String(response.status));
  const body = (await response.json()) as { store?: unknown };
  if (body.store == null) return null;
  const store = normalizeStore(body.store);
  if (!store) throw new Error("invalid");
  return store;
}

export async function putRemoteStore(store: Store): Promise<void> {
  const response = await fetch("/api/state", {
    method: "PUT",
    credentials: "same-origin",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(store),
  });
  if (!response.ok) throw new Error(String(response.status));
}

export function statusOf(store: Store, id: string): Status {
  return store.statuses[id] ?? "todo";
}

export function todayInTokyo(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Tokyo" }).format(new Date());
}
