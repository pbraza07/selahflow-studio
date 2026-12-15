-- Retain the marketplace referral record when its appointment is deleted.
ALTER TABLE marketplace_referrals
 ALTER COLUMN appointment_id DROP NOT NULL,
 DROP CONSTRAINT marketplace_referrals_appointment_id_fkey,
 ADD CONSTRAINT marketplace_referrals_appointment_id_fkey
 FOREIGN KEY (appointment_id) REFERENCES appointments(id) ON DELETE SET NULL;
