ALTER TABLE business_client_profiles
 ADD COLUMN owner_note text NOT NULL DEFAULT '' CHECK (char_length(owner_note)<=1000),
 ADD COLUMN owner_note_updated_at timestamptz;
