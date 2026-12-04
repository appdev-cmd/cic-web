-- Clean legacy double-escaped "&amp;" entities in plain-text EN system settings fields.
UPDATE cic_config
SET value_en = REPLACE(REPLACE(value_en, '&amp;', '&'), '  &', ' &')
WHERE name IN ('site_name', 'title', 'meta_des')
  AND value_en LIKE '%&amp;%';
