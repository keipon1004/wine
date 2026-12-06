import { normalizeStore, type Store } from "../src/study-state";

const SCHEMA = `CREATE TABLE IF NOT EXISTS learner_state (
  learner_id TEXT PRIMARY KEY,
  origin TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

let schemaReady: Promise<void> | undefined;

export default {
  async fetch(request, env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname !== "/api/state") {
      return new Response("not found", { status: 404 });
    }
    const learner = learnerId(request);
    try {
      await ensureSchema(env.DB);
      if (request.method === "GET") {
        return withCookie(await readState(env.DB, learner.id), request, learner.id);
      }
      if (request.method === "PUT") {
        return withCookie(await writeState(request, env.DB, learner.id), request, learner.id);
      }
      return withCookie(new Response("method not allowed", { status: 405 }), request, learner.id);
    } catch (error) {
      console.error(JSON.stringify({ event: "state_error", message: error instanceof Error ? error.message : "unknown" }));
      return withCookie(Response.json({ error: "save failed" }, { status: 500 }), request, learner.id);
    }
  },
} satisfies ExportedHandler<Env>;

function learnerId(request: Request): { id: string } {
  const cookie = request.headers.get("cookie") ?? "";
  const match = cookie.match(/(?:^|;\s*)wine_learner=([0-9a-f-]{36})/i);
  if (match?.[1]) return { id: match[1] };
  return { id: crypto.randomUUID() };
}

function withCookie(response: Response, request: Request, id: string): Response {
  const headers = new Headers(response.headers);
  const secure = new URL(request.url).protocol === "https:" ? "; Secure" : "";
  headers.append("set-cookie", `wine_learner=${id}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${secure}`);
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

async function readState(db: D1Database, id: string): Promise<Response> {
  const row = await db.prepare("SELECT payload FROM learner_state WHERE learner_id = ?").bind(id).first<{ payload: string }>();
  if (!row) {
    console.log(JSON.stringify({ event: "state_read", found: false }));
    return Response.json({ store: null });
  }
  const store = normalizeStore(JSON.parse(row.payload));
  console.log(JSON.stringify({ event: "state_read", found: true, logs: store?.logs.length ?? 0 }));
  if (!store) return Response.json({ store: null });
  return Response.json({ store });
}

async function writeState(request: Request, db: D1Database, id: string): Promise<Response> {
  const text = await request.text();
  if (text.length > 500_000) return Response.json({ error: "too large" }, { status: 413 });
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return Response.json({ error: "invalid" }, { status: 400 });
  }
  const store = normalizeStore(parsed);
  if (!store) return Response.json({ error: "invalid" }, { status: 400 });
  await saveStore(db, id, store);
  console.log(JSON.stringify({ event: "state_write", logs: store.logs.length, topics: Object.keys(store.lessons).length }));
  return Response.json({ ok: true });
}

async function saveStore(db: D1Database, id: string, store: Store): Promise<void> {
  await db
    .prepare(
      `INSERT INTO learner_state (learner_id, origin, payload, updated_at)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(learner_id) DO UPDATE SET
         origin = excluded.origin,
         payload = excluded.payload,
         updated_at = excluded.updated_at`,
    )
    .bind(id, store.origin, JSON.stringify(store), new Date().toISOString())
    .run();
}

function ensureSchema(db: D1Database): Promise<void> {
  schemaReady ??= db.prepare(SCHEMA).run().then(() => undefined).catch((error: unknown) => {
    schemaReady = undefined;
    throw error;
  });
  return schemaReady;
}
