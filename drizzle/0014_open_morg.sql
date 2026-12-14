CREATE TABLE `gmail_connection` (
	`id` integer PRIMARY KEY NOT NULL,
	`config` text NOT NULL,
	`revision` text NOT NULL,
	`refresh_token` text,
	`email` text,
	`connected_at` text
);
--> statement-breakpoint
CREATE TABLE `gmail_oauth_states` (
	`state_hash` text PRIMARY KEY NOT NULL,
	`verifier` text NOT NULL,
	`revision` text NOT NULL,
	`expires_at` integer NOT NULL
);
