ALTER TABLE business_client_profiles
 ADD COLUMN owner_notes jsonb NOT NULL DEFAULT '[]'::jsonb
 CHECK (jsonb_typeof(owner_notes)='array');

UPDATE business_client_profiles
SET owner_notes=jsonb_build_array(jsonb_build_object(
 'id',gen_random_uuid(),
 'text',owner_note,
 'createdAt',COALESCE(owner_note_updated_at,updated_at)
))
WHERE btrim(owner_note)<>'';
