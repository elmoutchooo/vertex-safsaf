INSERT INTO `projects` (`name`,`slug`,`short_description`,`description`,`location`,`latitude`,`longitude`,`starting_price`,`property_type`,`project_status`,`cover_image`,`seo_title`,`seo_description`,`published`,`featured`)
SELECT
  'MIRAYA',
  'miraya',
  'Une résidence R+2 sans voitures, pensée autour de la nature, de la lumière et de la sérénité.',
  'MIRAYA réunit 248 appartements et 14 villas sur la Route d’Amizmiz à Marrakech. Le projet propose des piscines, un rooftop, une salle de sport panoramique, des jardins privatifs, de grandes terrasses, des espaces de jeux, des chemins piétons ombragés et des services de proximité.',
  'Route d’Amizmiz, Marrakech',
  NULL,
  NULL,
  698500,
  'Résidence R+2 · Appartements & Villas',
  'UNDER_CONSTRUCTION',
  '/miraya-cover.webp',
  'MIRAYA — Appartements & Villas à Marrakech | ALTARYS GROUP',
  'Découvrez MIRAYA sur la Route d’Amizmiz à Marrakech : 248 appartements, 14 villas et des disponibilités mises à jour en direct.',
  1,
  0
WHERE NOT EXISTS (SELECT 1 FROM `projects` WHERE `slug` = 'miraya');
--> statement-breakpoint

WITH RECURSIVE
  `building`(`number`) AS (
    VALUES (1)
    UNION ALL SELECT `number` + 1 FROM `building` WHERE `number` < 6
  ),
  `inventory`(`position`,`floor`,`surface`) AS (
    VALUES
      (1,'RDC',64),(2,'RDC',115),(3,'RDC',84),(4,'RDC',85),(5,'RDC',56),(6,'RDC',86),(7,'RDC',48),(8,'RDC',48),
      (9,'R+1',46),(10,'R+1',46),(11,'R+1',89),(12,'R+1',83),(13,'R+1',54),(14,'R+1',88),(15,'R+1',88),(16,'R+1',52),(17,'R+1',51),
      (18,'R+2',69),(19,'R+2',115),(20,'R+2',83),(21,'R+2',54),(22,'R+2',88),(23,'R+2',88),(24,'R+2',52),(25,'R+2',51)
  )
INSERT OR IGNORE INTO `units` (`project_id`,`unit_number`,`type`,`floor`,`surface`,`interior_surface`,`terrace_surface`,`bedrooms`,`bathrooms`,`price`,`floor_plan`,`model_node`,`status`)
SELECT
  (SELECT `id` FROM `projects` WHERE `slug` = 'miraya'),
  'A' || `building`.`number` || '-A' || printf('%02d', `inventory`.`position`),
  CASE WHEN `surface` <= 64 THEN 'Appartement 1 chambre' WHEN `surface` <= 89 THEN 'Appartement 2 chambres' ELSE 'Appartement 3 chambres' END,
  `floor`,
  `surface`,
  `surface`,
  NULL,
  CASE WHEN `surface` <= 64 THEN 1 WHEN `surface` <= 89 THEN 2 ELSE 3 END,
  CASE WHEN `surface` <= 64 THEN 1 ELSE 2 END,
  CASE WHEN `surface` <= 64 THEN 698500 WHEN `surface` <= 89 THEN 1190000 ELSE 1750000 END,
  NULL,
  NULL,
  'AVAILABLE'
FROM `building` CROSS JOIN `inventory`;
--> statement-breakpoint

WITH RECURSIVE
  `building`(`number`) AS (
    VALUES (1)
    UNION ALL SELECT `number` + 1 FROM `building` WHERE `number` < 2
  ),
  `inventory`(`position`,`floor`,`surface`) AS (
    VALUES
      (1,'RDC',43),(2,'RDC',43),(3,'RDC',87),(4,'RDC',84),(5,'RDC',57),(6,'RDC',85),(7,'RDC',86),(8,'RDC',48),(9,'RDC',48),
      (10,'R+1',46),(11,'R+1',46),(12,'R+1',89),(13,'R+1',83),(14,'R+1',54),(15,'R+1',88),(16,'R+1',88),(17,'R+1',52),(18,'R+1',51),
      (19,'R+2',46),(20,'R+2',46),(21,'R+2',89),(22,'R+2',83),(23,'R+2',54),(24,'R+2',88),(25,'R+2',88),(26,'R+2',52),(27,'R+2',51)
  )
INSERT OR IGNORE INTO `units` (`project_id`,`unit_number`,`type`,`floor`,`surface`,`interior_surface`,`terrace_surface`,`bedrooms`,`bathrooms`,`price`,`floor_plan`,`model_node`,`status`)
SELECT
  (SELECT `id` FROM `projects` WHERE `slug` = 'miraya'),
  'B' || `building`.`number` || '-B' || printf('%02d', `inventory`.`position`),
  CASE WHEN `surface` <= 64 THEN 'Appartement 1 chambre' WHEN `surface` <= 89 THEN 'Appartement 2 chambres' ELSE 'Appartement 3 chambres' END,
  `floor`,
  `surface`,
  `surface`,
  NULL,
  CASE WHEN `surface` <= 64 THEN 1 WHEN `surface` <= 89 THEN 2 ELSE 3 END,
  CASE WHEN `surface` <= 64 THEN 1 ELSE 2 END,
  CASE WHEN `surface` <= 64 THEN 698500 WHEN `surface` <= 89 THEN 1190000 ELSE 1750000 END,
  NULL,
  NULL,
  'AVAILABLE'
FROM `building` CROSS JOIN `inventory`;
--> statement-breakpoint

WITH RECURSIVE
  `building`(`number`) AS (
    VALUES (1)
    UNION ALL SELECT `number` + 1 FROM `building` WHERE `number` < 2
  ),
  `inventory`(`position`,`floor`,`surface`) AS (
    VALUES
      (1,'RDC',66),(2,'RDC',84),(3,'RDC',85),(4,'RDC',64),
      (5,'R+1',46),(6,'R+1',46),(7,'R+1',89),(8,'R+1',83),(9,'R+1',54),(10,'R+1',88),(11,'R+1',88),(12,'R+1',52),(13,'R+1',51),
      (14,'R+2',46),(15,'R+2',46),(16,'R+2',89),(17,'R+2',83),(18,'R+2',54),(19,'R+2',88),(20,'R+2',88),(21,'R+2',52),(22,'R+2',51)
  )
INSERT OR IGNORE INTO `units` (`project_id`,`unit_number`,`type`,`floor`,`surface`,`interior_surface`,`terrace_surface`,`bedrooms`,`bathrooms`,`price`,`floor_plan`,`model_node`,`status`)
SELECT
  (SELECT `id` FROM `projects` WHERE `slug` = 'miraya'),
  'C' || `building`.`number` || '-C' || printf('%02d', `inventory`.`position`),
  CASE WHEN `surface` <= 64 THEN 'Appartement 1 chambre' WHEN `surface` <= 89 THEN 'Appartement 2 chambres' ELSE 'Appartement 3 chambres' END,
  `floor`,
  `surface`,
  `surface`,
  NULL,
  CASE WHEN `surface` <= 64 THEN 1 WHEN `surface` <= 89 THEN 2 ELSE 3 END,
  CASE WHEN `surface` <= 64 THEN 1 ELSE 2 END,
  CASE WHEN `surface` <= 64 THEN 698500 WHEN `surface` <= 89 THEN 1190000 ELSE 1750000 END,
  NULL,
  NULL,
  'AVAILABLE'
FROM `building` CROSS JOIN `inventory`;
--> statement-breakpoint

WITH `villa_inventory`(`number`,`land_surface`) AS (
  VALUES
    (1,1001),(2,1224),(3,1231),(4,1195),(5,1150),(6,1182),(7,1111),
    (8,1253),(9,1291),(10,1005),(11,1005),(12,1010),(13,1005),(14,1167)
)
INSERT OR IGNORE INTO `units` (`project_id`,`unit_number`,`type`,`floor`,`surface`,`interior_surface`,`terrace_surface`,`bedrooms`,`bathrooms`,`price`,`floor_plan`,`model_node`,`status`)
SELECT
  (SELECT `id` FROM `projects` WHERE `slug` = 'miraya'),
  'V' || `number`,
  'Villa',
  'RDC + R+1',
  360,
  360,
  NULL,
  0,
  0,
  0,
  NULL,
  NULL,
  'AVAILABLE'
FROM `villa_inventory`;
--> statement-breakpoint

INSERT OR IGNORE INTO `project_media` (`project_id`,`kind`,`url`,`title`,`sort_order`)
SELECT `id`,'IMAGE','/miraya-cover.webp','Vue générale de MIRAYA',0
FROM `projects`
WHERE `slug` = 'miraya'
  AND NOT EXISTS (
    SELECT 1 FROM `project_media`
    WHERE `project_id` = (SELECT `id` FROM `projects` WHERE `slug` = 'miraya')
      AND `kind` = 'IMAGE'
      AND `url` = '/miraya-cover.webp'
  );
--> statement-breakpoint

INSERT OR IGNORE INTO `amenities` (`name`,`icon`) VALUES
  ('Résidence sans voitures',NULL),
  ('Piscines & pool house',NULL),
  ('Rooftop',NULL),
  ('Salle de sport panoramique',NULL),
  ('Jardins privatifs',NULL),
  ('Aires de jeux pour enfants',NULL),
  ('Promenade arborée de 1 500 m',NULL),
  ('Parking souterrain',NULL),
  ('Conciergerie & gestion locative',NULL),
  ('Commerces & espace bien-être',NULL);
--> statement-breakpoint

INSERT OR IGNORE INTO `project_amenities` (`project_id`,`amenity_id`)
SELECT `projects`.`id`,`amenities`.`id`
FROM `projects` CROSS JOIN `amenities`
WHERE `projects`.`slug` = 'miraya'
  AND `amenities`.`name` IN (
    'Résidence sans voitures','Piscines & pool house','Rooftop','Salle de sport panoramique','Jardins privatifs',
    'Aires de jeux pour enfants','Promenade arborée de 1 500 m','Parking souterrain',
    'Conciergerie & gestion locative','Commerces & espace bien-être'
  );
--> statement-breakpoint

INSERT INTO `knowledge_base` (`title`,`category`,`content`,`published`)
SELECT
  'MIRAYA — inventaire résidentiel et prestations',
  'Projects',
  'MIRAYA est une résidence R+2 située Route d’Amizmiz à Marrakech, à environ 15 minutes de la place Jemaa el-Fna et de l’Hivernage. Le stock résidentiel comprend exactement 248 appartements répartis dans 10 bâtiments (6 blocs A de 25 appartements, 2 blocs B de 27 appartements et 2 blocs C de 22 appartements), ainsi que 14 villas, soit 262 unités résidentielles. Répartition des appartements : 74 au RDC, 90 au R+1 et 84 au R+2. Les appartements proposent des surfaces de 43 à 115 m². Prix de référence du dossier commercial : 1 chambre à partir de 698 500 MAD, 2 chambres à partir de 1 190 000 MAD et 3 chambres à partir de 1 750 000 MAD. Chaque villa offre une emprise bâtie de 190 m² et 360 m² de surface de plancher, répartis entre 190 m² au RDC et 170 m² au R+1. Surfaces de terrain : V1 1001 m², V2 1224 m², V3 1231 m², V4 1195 m², V5 1150 m², V6 1182 m², V7 1111 m², V8 1253 m², V9 1291 m², V10 1005 m², V11 1005 m², V12 1010 m², V13 1005 m² et V14 1167 m². Prestations : résidence sans voitures et sans vis-à-vis, piscines adultes et enfants, pool house, rooftop, salle de sport panoramique, jardins privatifs, grandes terrasses, aires de jeux, promenade arborée, parking souterrain, ascenseurs, restaurant, minimarket, pharmacie, salon de beauté, hammam, conciergerie et gestion locative. Les disponibilités affichées doivent toujours être confirmées par un conseiller ALTARYS.',
  1
WHERE NOT EXISTS (SELECT 1 FROM `knowledge_base` WHERE `title` = 'MIRAYA — inventaire résidentiel et prestations');
