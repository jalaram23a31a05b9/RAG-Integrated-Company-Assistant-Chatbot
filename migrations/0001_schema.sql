CREATE TABLE IF NOT EXISTS policies (
 id TEXT NOT NULL, version INTEGER NOT NULL CHECK(version>0), title TEXT NOT NULL,
 effective TEXT NOT NULL, state TEXT NOT NULL CHECK(state IN ('draft','published')),
 conditions TEXT NOT NULL CHECK(json_valid(conditions)),
 wording TEXT NOT NULL CHECK(json_valid(wording)),
 keywords TEXT NOT NULL, PRIMARY KEY(id,version)
);
CREATE INDEX IF NOT EXISTS version_lookup ON policies(state,id,version);
CREATE VIEW IF NOT EXISTS active_policies AS SELECT p.* FROM policies p
WHERE p.state='published' AND p.effective<=date('now','+330 minutes') AND p.version=(
 SELECT MAX(q.version) FROM policies q WHERE q.id=p.id AND q.state='published' AND q.effective<=date('now','+330 minutes')
);
CREATE TABLE IF NOT EXISTS products (
 id TEXT PRIMARY KEY,name TEXT NOT NULL,kind TEXT NOT NULL,price INTEGER NOT NULL,
 colour TEXT NOT NULL, description TEXT NOT NULL, specs TEXT NOT NULL, keywords TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS company (id TEXT PRIMARY KEY,wording TEXT NOT NULL,keywords TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS sessions (
 hash TEXT PRIMARY KEY, expires INTEGER NOT NULL, context TEXT, admin_until INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS expiry ON sessions(expires);
CREATE TABLE IF NOT EXISTS tickets (
 ref TEXT PRIMARY KEY,owner TEXT NOT NULL,summary TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN ('Open','In review','Resolved')),created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS tickets_by_owner ON tickets(owner,created_at);
CREATE TABLE IF NOT EXISTS feedback (
 owner TEXT NOT NULL, turn TEXT NOT NULL, helpful INTEGER NOT NULL CHECK(helpful IN (0,1)),
 source TEXT NOT NULL, PRIMARY KEY(owner, turn)
);
CREATE TABLE IF NOT EXISTS rate_limits (
 bucket TEXT PRIMARY KEY,hits INTEGER NOT NULL,until_ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_expiry ON rate_limits(until_ts);
