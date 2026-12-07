ALTER TABLE project_inquiries ADD COLUMN details TEXT NOT NULL DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE project_inquiries ADD COLUMN attachment_type TEXT;
--> statement-breakpoint
ALTER TABLE project_inquiries ADD COLUMN attachment BLOB;
--> statement-breakpoint
ALTER TABLE project_inquiries ADD COLUMN attachment_hash TEXT NOT NULL DEFAULT '';
--> statement-breakpoint
CREATE TABLE inquiry_screening_usage (hour INTEGER PRIMARY KEY, attempts INTEGER NOT NULL);
