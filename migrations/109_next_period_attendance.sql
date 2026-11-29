ALTER TABLE membership_session_ledger ADD COLUMN next_period_debit boolean NOT NULL DEFAULT false;
CREATE INDEX membership_next_period_debits ON membership_session_ledger(membership_id,usage_period_start) WHERE next_period_debit;

-- All renewal paths install the new period on the membership row.
CREATE FUNCTION apply_next_period_attendance() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.credit_period_start IS DISTINCT FROM OLD.credit_period_start THEN
  NEW.sessions_used := NEW.sessions_used + (SELECT count(*) FROM membership_session_ledger
   WHERE membership_id=NEW.id AND business_id=NEW.business_id AND next_period_debit AND usage_period_start=NEW.credit_period_start);
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER apply_next_period_attendance BEFORE UPDATE OF credit_period_start ON customer_memberships
 FOR EACH ROW EXECUTE FUNCTION apply_next_period_attendance();
