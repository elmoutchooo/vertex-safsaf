-- Repair the legacy mismatch only: DUP-A-01 has duplex plan type 3.
-- Preserve every other override, media upload, status and surface value.
UPDATE units SET tour_template_id = (
 SELECT t.id FROM unit_tour_templates t
 WHERE t.project_id = units.project_id AND t.template_key = 'duplex-3'
)
WHERE unit_number = 'DUP-A-01'
 AND project_id IN (SELECT id FROM projects WHERE slug = 'targa-island')
 AND tour_template_id IN (SELECT id FROM unit_tour_templates WHERE template_key = 'duplex-1' AND project_id = units.project_id)
 AND EXISTS (SELECT 1 FROM unit_tour_templates t WHERE t.project_id = units.project_id AND t.template_key = 'duplex-3');
