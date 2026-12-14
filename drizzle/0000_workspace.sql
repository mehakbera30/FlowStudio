CREATE TABLE workspace_items (
  owner TEXT NOT NULL,
  id TEXT NOT NULL,
  kind TEXT NOT NULL,
  name TEXT NOT NULL,
  created INTEGER NOT NULL,
  uploads INTEGER NOT NULL,
  payload TEXT NOT NULL,
  PRIMARY KEY(owner,id)
);
--> statement-breakpoint
CREATE INDEX workspace_recent ON workspace_items(owner,created DESC);
