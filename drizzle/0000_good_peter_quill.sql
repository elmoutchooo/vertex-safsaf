CREATE TABLE `amenities` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`icon` text
);
--> statement-breakpoint
CREATE UNIQUE INDEX `amenities_name_unique` ON `amenities` (`name`);--> statement-breakpoint
CREATE TABLE `hotspots_360` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`scene_id` integer NOT NULL,
	`target_scene_id` integer,
	`label` text NOT NULL,
	`yaw` real DEFAULT 0 NOT NULL,
	`pitch` real DEFAULT 0 NOT NULL,
	`kind` text DEFAULT 'SCENE' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`scene_id`) REFERENCES `scenes_360`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`target_scene_id`) REFERENCES `scenes_360`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `hotspots_scene_idx` ON `hotspots_360` (`scene_id`);--> statement-breakpoint
CREATE TABLE `leads` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer,
	`unit_id` integer,
	`name` text NOT NULL,
	`phone` text NOT NULL,
	`email` text,
	`message` text DEFAULT '' NOT NULL,
	`status` text DEFAULT 'NEW' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE set null,
	FOREIGN KEY (`unit_id`) REFERENCES `units`(`id`) ON UPDATE no action ON DELETE set null
);
--> statement-breakpoint
CREATE INDEX `leads_status_idx` ON `leads` (`status`,`created_at`);--> statement-breakpoint
CREATE INDEX `leads_project_idx` ON `leads` (`project_id`);--> statement-breakpoint
CREATE TABLE `project_amenities` (
	`project_id` integer NOT NULL,
	`amenity_id` integer NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`amenity_id`) REFERENCES `amenities`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `project_amenity_unique_idx` ON `project_amenities` (`project_id`,`amenity_id`);--> statement-breakpoint
CREATE TABLE `project_media` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`kind` text NOT NULL,
	`url` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `media_project_idx` ON `project_media` (`project_id`,`kind`);--> statement-breakpoint
CREATE TABLE `projects` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`slug` text NOT NULL,
	`short_description` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`location` text NOT NULL,
	`latitude` real,
	`longitude` real,
	`starting_price` integer DEFAULT 0 NOT NULL,
	`property_type` text DEFAULT 'Residence' NOT NULL,
	`project_status` text DEFAULT 'UNDER_CONSTRUCTION' NOT NULL,
	`cover_image` text,
	`seo_title` text,
	`seo_description` text,
	`published` integer DEFAULT false NOT NULL,
	`featured` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `projects_slug_unique` ON `projects` (`slug`);--> statement-breakpoint
CREATE INDEX `projects_location_idx` ON `projects` (`location`);--> statement-breakpoint
CREATE INDEX `projects_published_idx` ON `projects` (`published`);--> statement-breakpoint
CREATE INDEX `projects_status_idx` ON `projects` (`project_status`);--> statement-breakpoint
CREATE TABLE `scenes_360` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`tour_id` integer NOT NULL,
	`name` text NOT NULL,
	`panorama_url` text NOT NULL,
	`initial_yaw` real DEFAULT 0 NOT NULL,
	`initial_pitch` real DEFAULT 0 NOT NULL,
	`initial_fov` real DEFAULT 75 NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`tour_id`) REFERENCES `tours_360`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `scenes_tour_idx` ON `scenes_360` (`tour_id`,`sort_order`);--> statement-breakpoint
CREATE TABLE `tours_360` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`name` text DEFAULT 'Virtual Tour' NOT NULL,
	`published` integer DEFAULT false NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `tours_project_idx` ON `tours_360` (`project_id`);--> statement-breakpoint
CREATE TABLE `units` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`unit_number` text NOT NULL,
	`type` text NOT NULL,
	`floor` text NOT NULL,
	`surface` real NOT NULL,
	`bedrooms` integer DEFAULT 0 NOT NULL,
	`bathrooms` integer DEFAULT 0 NOT NULL,
	`price` integer NOT NULL,
	`floor_plan` text,
	`status` text DEFAULT 'AVAILABLE' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `units_project_idx` ON `units` (`project_id`);--> statement-breakpoint
CREATE INDEX `units_status_idx` ON `units` (`status`);--> statement-breakpoint
CREATE UNIQUE INDEX `units_project_number_idx` ON `units` (`project_id`,`unit_number`);--> statement-breakpoint
CREATE TABLE `users` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`email` text NOT NULL,
	`name` text,
	`role` text DEFAULT 'ADMIN' NOT NULL,
	`created_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL,
	`updated_at` text DEFAULT CURRENT_TIMESTAMP NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `users_email_unique` ON `users` (`email`);
--> statement-breakpoint
INSERT INTO `projects` (`id`,`name`,`slug`,`short_description`,`description`,`location`,`latitude`,`longitude`,`starting_price`,`property_type`,`project_status`,`cover_image`,`seo_title`,`seo_description`,`published`,`featured`) VALUES
(1,'Résidence Targa','residence-targa','A private collection of contemporary residences framed by gardens and light.','Résidence Targa brings calm contemporary architecture to one of Marrakech’s most established residential quarters. Generous interiors, private outdoor space and carefully selected natural materials create a refined home designed for year-round living.','Targa, Marrakech',31.6584,-8.0335,2850000,'Private Residence','UNDER_CONSTRUCTION','/altarys-hero.webp','Résidence Targa — Luxury homes in Marrakech','Explore available properties, plans and the immersive 360° tour of Résidence Targa by Altarys Group.',1,1);
--> statement-breakpoint
INSERT INTO `units` (`project_id`,`unit_number`,`type`,`floor`,`surface`,`bedrooms`,`bathrooms`,`price`,`status`) VALUES
(1,'A-01','Garden Apartment','Ground floor',128,3,2,2850000,'AVAILABLE'),
(1,'A-07','Duplex','First floor',176,3,3,3420000,'RESERVED'),
(1,'V-03','Private Villa','Garden level',248,4,4,4950000,'AVAILABLE'),
(1,'V-04','Private Villa','Garden level',252,4,4,5100000,'SOLD');
--> statement-breakpoint
INSERT INTO `amenities` (`id`,`name`,`icon`) VALUES
(1,'Landscaped gardens','✦'),(2,'Swimming pool','◌'),(3,'Private parking','◇'),(4,'24/7 security','⌂'),(5,'Fitness studio','○'),(6,'Concierge service','△');
--> statement-breakpoint
INSERT INTO `project_amenities` (`project_id`,`amenity_id`) VALUES (1,1),(1,2),(1,3),(1,4),(1,5),(1,6);
--> statement-breakpoint
INSERT INTO `project_media` (`project_id`,`kind`,`url`,`title`,`sort_order`) VALUES
(1,'IMAGE','/altarys-hero.webp','Architecture & gardens',0),
(1,'PLAN_2D','/altarys-hero.webp','Residence floor plan',1),
(1,'PLAN_3D','/altarys-panorama.webp','3D residence plan',2);
--> statement-breakpoint
INSERT INTO `tours_360` (`id`,`project_id`,`name`,`published`) VALUES (1,1,'Résidence Targa · Private Visit',1);
--> statement-breakpoint
INSERT INTO `scenes_360` (`id`,`tour_id`,`name`,`panorama_url`,`initial_yaw`,`initial_pitch`,`initial_fov`,`sort_order`) VALUES
(1,1,'Living Room','/altarys-panorama.webp',0,0,72,0),
(2,1,'Pool Terrace','/altarys-panorama.webp',-82,0,68,1),
(3,1,'Dining & Kitchen','/altarys-panorama.webp',92,-2,70,2);
--> statement-breakpoint
INSERT INTO `hotspots_360` (`scene_id`,`target_scene_id`,`label`,`yaw`,`pitch`,`kind`) VALUES
(1,2,'Pool Terrace',-63,-8,'SCENE'),
(1,3,'Dining & Kitchen',96,-5,'SCENE'),
(2,1,'Return to Living Room',12,-4,'SCENE'),
(3,1,'Living Room',-86,-4,'SCENE');
