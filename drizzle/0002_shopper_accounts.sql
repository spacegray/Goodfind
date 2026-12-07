CREATE TABLE shopper_accounts (
  owner_id TEXT PRIMARY KEY NOT NULL,
  revision TEXT NOT NULL,
  shopping_state TEXT NOT NULL DEFAULT '{}',
  created_at INTEGER NOT NULL DEFAULT (unixepoch()),
  updated_at INTEGER NOT NULL DEFAULT (unixepoch())
);
