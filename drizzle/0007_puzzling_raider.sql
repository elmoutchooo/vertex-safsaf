CREATE TABLE `unit_tour_templates` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`project_id` integer NOT NULL,
	`name` text NOT NULL,
	`template_key` text,
	`rooms` text DEFAULT '[]' NOT NULL,
	FOREIGN KEY (`project_id`) REFERENCES `projects`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `unit_tour_template_key` ON `unit_tour_templates` (`project_id`,`template_key`);--> statement-breakpoint
ALTER TABLE `units` ADD `tour_template_id` integer;
--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 1', 'duplex-1', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 2', 'duplex-2', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 3', 'duplex-3', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 4', 'duplex-4', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 5', 'duplex-5', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 6', 'duplex-6', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';

--> statement-breakpoint
INSERT INTO unit_tour_templates (project_id,name,template_key,rooms) SELECT id, 'Duplex type 7', 'duplex-7', '[{"name": "Salon", "url": ""}, {"name": "Cuisine", "url": ""}, {"name": "Chambre 1", "url": ""}, {"name": "Salle de bain", "url": ""}]' FROM projects WHERE slug='targa-island';
