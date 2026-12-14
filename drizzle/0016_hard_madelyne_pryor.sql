CREATE TABLE `site_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` integer,
	`project_id` integer NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`status` text DEFAULT 'PENDING' NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `site_visits_lead_id_unique` ON `site_visits` (`lead_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `site_visit_active_slot` ON `site_visits` (`project_id`,`date`,`time`) WHERE status IN ('PENDING','CONFIRMED');