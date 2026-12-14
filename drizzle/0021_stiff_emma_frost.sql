CREATE TABLE `public_request_limits` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer NOT NULL,
	`reset_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `public_request_limits_expiry` ON `public_request_limits` (`reset_at`);