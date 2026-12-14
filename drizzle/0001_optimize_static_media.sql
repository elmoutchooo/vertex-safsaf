UPDATE `projects`
SET `cover_image` = '/altarys-hero.webp', `updated_at` = CURRENT_TIMESTAMP
WHERE `cover_image` = '/altarys-hero.png';
--> statement-breakpoint
UPDATE `project_media`
SET `url` = CASE
  WHEN `url` = '/altarys-hero.png' THEN '/altarys-hero.webp'
  WHEN `url` = '/altarys-panorama.png' THEN '/altarys-panorama.webp'
  ELSE `url`
END,
`updated_at` = CURRENT_TIMESTAMP
WHERE `url` IN ('/altarys-hero.png', '/altarys-panorama.png');
--> statement-breakpoint
UPDATE `scenes_360`
SET `panorama_url` = '/altarys-panorama.webp', `updated_at` = CURRENT_TIMESTAMP
WHERE `panorama_url` = '/altarys-panorama.png';
