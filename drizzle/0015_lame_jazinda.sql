CREATE TABLE `appointment_deliveries` (
	`id` text PRIMARY KEY NOT NULL,
	`lead_id` integer NOT NULL,
	`recipient` text NOT NULL,
	`details` text NOT NULL,
	`status` text NOT NULL,
	`message_id` text,
	`sent_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`lead_id`) REFERENCES `leads`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `appointment_delivery_lead_idx` ON `appointment_deliveries` (`lead_id`,`created_at`);