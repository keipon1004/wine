CREATE TABLE IF NOT EXISTS learner_state (
  learner_id TEXT PRIMARY KEY,
  origin TEXT NOT NULL,
  payload TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
