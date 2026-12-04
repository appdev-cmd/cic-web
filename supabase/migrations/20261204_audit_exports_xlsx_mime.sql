-- Allow Excel (.xlsx) uploads in the private audit-exports bucket alongside legacy CSV exports.
UPDATE storage.buckets
SET
  allowed_mime_types = ARRAY[
    'text/csv',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ],
  file_size_limit = GREATEST(COALESCE(file_size_limit, 0), 26214400)
WHERE id = 'audit-exports';
