UPDATE projects SET cover_image='/miraya-residence-cover.webp' WHERE slug='miraya';
--> statement-breakpoint
UPDATE project_media SET url='/miraya-residence-cover.webp' WHERE project_id IN (SELECT id FROM projects WHERE slug='miraya') AND url='/miraya-cover.webp' AND kind='IMAGE';
