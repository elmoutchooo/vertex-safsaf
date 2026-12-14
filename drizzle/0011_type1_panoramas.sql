UPDATE unit_tour_templates SET rooms = (
 SELECT json_group_array(json(CASE WHEN json_extract(value,'$.name')='Terrasse 1' THEN json_set(value,'$.url','/panoramas/apartment-type-1/terrasse.webp') ELSE value END))
 FROM json_each(unit_tour_templates.rooms)
) WHERE template_key='apartment-1' AND project_id IN (SELECT id FROM projects WHERE slug='targa-island');
--> statement-breakpoint
UPDATE unit_tour_templates SET rooms = (
 SELECT json_group_array(json(CASE WHEN json_extract(value,'$.name')='Cuisine' THEN json_set(value,'$.url','/panoramas/apartment-type-1/cuisine.webp') ELSE value END))
 FROM json_each(unit_tour_templates.rooms)
) WHERE template_key='apartment-1' AND project_id IN (SELECT id FROM projects WHERE slug='targa-island');
--> statement-breakpoint
UPDATE unit_tour_templates SET rooms = (
 SELECT json_group_array(json(CASE WHEN json_extract(value,'$.name')='Chambre 1' THEN json_set(value,'$.url','/panoramas/apartment-type-1/chambre-1.webp') ELSE value END))
 FROM json_each(unit_tour_templates.rooms)
) WHERE template_key='apartment-1' AND project_id IN (SELECT id FROM projects WHERE slug='targa-island');
--> statement-breakpoint
UPDATE unit_tour_templates SET rooms = (
 SELECT json_group_array(json(CASE WHEN json_extract(value,'$.name')='Salle de bain' THEN json_set(value,'$.url','/panoramas/apartment-type-1/salle-de-bain.webp') ELSE value END))
 FROM json_each(unit_tour_templates.rooms)
) WHERE template_key='apartment-1' AND project_id IN (SELECT id FROM projects WHERE slug='targa-island');
