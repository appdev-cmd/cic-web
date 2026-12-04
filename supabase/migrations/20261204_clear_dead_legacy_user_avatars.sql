-- Clear dead legacy 2016 PHP CMS avatar paths that redirect off-origin and fail with 404/ORB.
UPDATE cic_users
SET image = NULL
WHERE image IS NOT NULL
  AND (
    image ILIKE '/images/users/%'
    OR image ILIKE 'images/users/%'
  );
