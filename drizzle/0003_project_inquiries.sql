CREATE TABLE project_inquiries (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT NOT NULL COLLATE NOCASE,
  message TEXT NOT NULL,
  created_at INTEGER NOT NULL DEFAULT (unixepoch())
);
--> statement-breakpoint
CREATE INDEX project_inquiries_email_time ON project_inquiries(email, created_at);
--> statement-breakpoint
CREATE INDEX project_inquiries_time ON project_inquiries(created_at);
