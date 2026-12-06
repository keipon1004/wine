import type { LessonProgress } from "./lesson";
import type { Status } from "./types";

export type LogEntry = {
  id: string;
  date: string;
  minutes: number;
  topicId: string;
  memo: string;
};

export type RecallMark = "ok" | "again";

export type RecallSnapshot = {
  mode: "read" | "hide" | "solve";
  marks: Record<string, RecallMark>;
  picks: Record<string, string>;
  index: number;
  open: Record<string, boolean>;
};

export type Store = {
  version: 1;
  origin: "sample" | "empty";
  statuses: Record<string, Status>;
  notes: Record<string, string>;
  logs: LogEntry[];
  lessons: Record<string, LessonProgress>;
  recall: Record<string, RecallSnapshot>;
};

const statuses: Status[] = ["todo", "doing", "review", "mastered"];

export function emptyRecall(): RecallSnapshot {
  return { mode: "hide", marks: {}, picks: {}, index: 0, open: {} };
}

export function emptyStore(): Store {
  return { version: 1, origin: "empty", statuses: {}, notes: {}, logs: [], lessons: {}, recall: {} };
}

export function sampleStore(): Store {
  return {
    version: 1,
    origin: "sample",
    statuses: {
      "gai-1": "mastered",
      "gai-2": "mastered",
      "gai-3": "review",
      bordeaux: "doing",
      champagne: "doing",
      burgundy: "review",
    },
    notes: {
      "gai-3": "赤・白・シャンパーニュの醸造工程。工程の順番がまだ不安定なので復習にしている。",
      burgundy: "A.O.C.の回。抜けが多いので、問題を日を空けて解き直す。",
    },
    lessons: {
      "gai-1": { read: true, cleanRounds: 3 },
      "gai-2": { read: true, cleanRounds: 3 },
      "gai-3": { read: true, cleanRounds: 1 },
      bordeaux: { read: true, cleanRounds: 0 },
      champagne: { read: true, cleanRounds: 0 },
      burgundy: { read: true, cleanRounds: 0 },
    },
    logs: [
      {
        id: "sample-1",
        date: "2026-11-18",
        minutes: 45,
        topicId: "gai-1",
        memo: "再生リスト1本目。醸造酒と蒸留酒、ワイン法の範囲を1周した。",
      },
      {
        id: "sample-2",
        date: "2026-11-20",
        minutes: 40,
        topicId: "gai-2",
        memo: "生育サイクルと病虫害。間違えたところの解説を読み、分からない病名だけ教本で確認した。",
      },
      {
        id: "sample-3",
        date: "2026-11-21",
        minutes: 30,
        topicId: "bordeaux",
        memo: "ボルドーの回を学習中。まだ定着していない。",
      },
      {
        id: "sample-4",
        date: "2026-11-22",
        minutes: 25,
        topicId: "burgundy",
        memo: "ブルゴーニュ A.O.C. で抜けが多いので、状態を復習にした。",
      },
    ],
    recall: {},
  };
}

export function normalizeStore(input: unknown): Store | null {
  if (!isRecord(input)) return null;
  if (input.version !== 1) return null;
  if (input.origin !== "sample" && input.origin !== "empty") return null;
  if (!isRecord(input.statuses) || !isRecord(input.notes) || !isRecord(input.lessons)) return null;
  if (!Array.isArray(input.logs)) return null;
  if (input.logs.length > 200) return null;

  const store = emptyStore();
  store.origin = input.origin;

  for (const [id, status] of Object.entries(input.statuses)) {
    if (!isId(id) || !isStatus(status) || status === "todo") continue;
    store.statuses[id] = status;
  }
  for (const [id, note] of Object.entries(input.notes)) {
    if (!isId(id) || typeof note !== "string") continue;
    const text = note.slice(0, 2000);
    if (text.trim()) store.notes[id] = text;
  }
  for (const [id, lesson] of Object.entries(input.lessons)) {
    if (!isId(id) || !isRecord(lesson)) continue;
    const cleanRounds = lesson.cleanRounds;
    if (typeof lesson.read !== "boolean" || typeof cleanRounds !== "number" || !Number.isFinite(cleanRounds)) continue;
    store.lessons[id] = { read: lesson.read, cleanRounds: Math.max(0, Math.min(99, Math.floor(cleanRounds))) };
  }
  for (const log of input.logs) {
    if (!isRecord(log)) continue;
    if (typeof log.id !== "string" || typeof log.date !== "string" || typeof log.topicId !== "string" || typeof log.memo !== "string") continue;
    if (typeof log.minutes !== "number" || !Number.isFinite(log.minutes)) continue;
    if (!isId(log.topicId) || !/^\d{4}-\d{2}-\d{2}$/.test(log.date)) continue;
    store.logs.push({
      id: log.id.slice(0, 80),
      date: log.date,
      minutes: Math.max(1, Math.min(1440, Math.floor(log.minutes))),
      topicId: log.topicId,
      memo: log.memo.slice(0, 2000),
    });
  }
  if (isRecord(input.recall)) {
    for (const [id, snapshot] of Object.entries(input.recall)) {
      const parsed = parseRecall(snapshot);
      if (isId(id) && parsed) store.recall[id] = parsed;
    }
  }
  return store;
}

function parseRecall(input: unknown): RecallSnapshot | null {
  if (!isRecord(input)) return null;
  if (input.mode !== "read" && input.mode !== "hide" && input.mode !== "solve") return null;
  if (!isRecord(input.marks) || !isRecord(input.picks) || !isRecord(input.open)) return null;
  if (typeof input.index !== "number" || !Number.isFinite(input.index)) return null;
  const snapshot = emptyRecall();
  snapshot.mode = input.mode;
  snapshot.index = Math.max(0, Math.min(500, Math.floor(input.index)));
  for (const [id, mark] of Object.entries(input.marks)) {
    if (mark === "ok" || mark === "again") snapshot.marks[id.slice(0, 80)] = mark;
  }
  for (const [id, pick] of Object.entries(input.picks)) {
    if (typeof pick === "string") snapshot.picks[id.slice(0, 80)] = pick.slice(0, 200);
  }
  for (const [id, open] of Object.entries(input.open)) {
    if (typeof open === "boolean") snapshot.open[id.slice(0, 80)] = open;
  }
  return snapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isId(value: string): boolean {
  return value.length > 0 && value.length <= 80;
}

function isStatus(value: unknown): value is Status {
  return typeof value === "string" && statuses.includes(value as Status);
}
