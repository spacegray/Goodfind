CREATE TABLE discovered_products (
  link TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  store TEXT NOT NULL,
  last_seen INTEGER NOT NULL
);
--> statement-breakpoint
CREATE INDEX discovered_products_last_seen ON discovered_products(last_seen DESC);
