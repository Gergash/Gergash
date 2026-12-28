CREATE TABLE IF NOT EXISTS visitors (
  id TEXT PRIMARY KEY,
  fingerprint TEXT,
  first_seen INTEGER,
  last_seen INTEGER,
  ip TEXT,
  ip_hash TEXT,
  country TEXT,
  region TEXT,
  city TEXT,
  ip_lat REAL,
  ip_lon REAL,
  geo_lat REAL,
  geo_lon REAL,
  geo_acc REAL,
  timezone TEXT,
  language TEXT,
  ua TEXT,
  platform TEXT,
  screen TEXT,
  device_type TEXT,
  browser TEXT,
  os TEXT,
  referrer TEXT,
  source TEXT,
  entry_page TEXT,
  last_page TEXT,
  click_ids TEXT,
  utm_source TEXT,
  utm_medium TEXT,
  utm_campaign TEXT,
  is_bot INTEGER DEFAULT 0,
  bot_score REAL DEFAULT 0,
  classification TEXT DEFAULT 'human',
  signals TEXT,
  consent INTEGER DEFAULT 0,
  session_count INTEGER DEFAULT 0
);

CREATE TABLE IF NOT EXISTS sessions (
  id TEXT PRIMARY KEY,
  visitor_id TEXT,
  started_at INTEGER,
  last_seen INTEGER,
  dwell_seconds INTEGER DEFAULT 0,
  pageviews INTEGER DEFAULT 0,
  max_scroll INTEGER DEFAULT 0,
  events_count INTEGER DEFAULT 0,
  referrer TEXT,
  entry_page TEXT,
  exit_page TEXT,
  classification TEXT,
  is_bot INTEGER DEFAULT 0,
  geo_lat REAL,
  geo_lon REAL
);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT,
  session_id TEXT,
  type TEXT,
  page TEXT,
  ts INTEGER,
  data TEXT,
  ip TEXT,
  country TEXT
);

CREATE TABLE IF NOT EXISTS traps (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  trap TEXT,
  visitor_id TEXT,
  session_id TEXT,
  ip TEXT,
  ip_hash TEXT,
  ua TEXT,
  country TEXT,
  city TEXT,
  ts INTEGER,
  data TEXT
);

CREATE TABLE IF NOT EXISTS consents (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  visitor_id TEXT,
  session_id TEXT,
  ts INTEGER,
  version TEXT,
  ip TEXT,
  ua TEXT
);

CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors(last_seen);
CREATE INDEX IF NOT EXISTS idx_visitors_fp ON visitors(fingerprint);
CREATE INDEX IF NOT EXISTS idx_sessions_started ON sessions(started_at);
CREATE INDEX IF NOT EXISTS idx_sessions_visitor ON sessions(visitor_id);
CREATE INDEX IF NOT EXISTS idx_events_ts ON events(ts);
CREATE INDEX IF NOT EXISTS idx_events_type_ts ON events(type, ts);
CREATE INDEX IF NOT EXISTS idx_events_visitor ON events(visitor_id);
CREATE INDEX IF NOT EXISTS idx_traps_ts ON traps(ts);
CREATE INDEX IF NOT EXISTS idx_traps_trap ON traps(trap);
