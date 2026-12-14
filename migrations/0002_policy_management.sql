-- Deletion applies to the entire policy, including historical links and drafts.
CREATE TABLE IF NOT EXISTS policy_status (
  id TEXT PRIMARY KEY,
  revision INTEGER NOT NULL DEFAULT 0,
  deleted_at TEXT
);
INSERT OR IGNORE INTO policy_status(id) SELECT DISTINCT id FROM policies;

-- Reject a stale editor even if another administrator only changed draft text.
CREATE TRIGGER IF NOT EXISTS policy_added AFTER INSERT ON policies
BEGIN
  INSERT INTO policy_status(id, revision) VALUES(NEW.id, 1)
  ON CONFLICT(id) DO UPDATE SET revision=revision+1;
END;
CREATE TRIGGER IF NOT EXISTS policy_changed AFTER UPDATE ON policies
BEGIN
  UPDATE policy_status SET revision=revision+1 WHERE id=NEW.id;
END;

CREATE VIEW IF NOT EXISTS visible_policies AS
  SELECT p.* FROM active_policies p JOIN policy_status s ON s.id=p.id
  WHERE s.deleted_at IS NULL;
