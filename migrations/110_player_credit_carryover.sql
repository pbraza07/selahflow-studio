ALTER TABLE customer_memberships
 ADD COLUMN carry_credit_out boolean NOT NULL DEFAULT false,
 ADD COLUMN carry_credit_in boolean NOT NULL DEFAULT false;

CREATE FUNCTION advance_membership_carryover() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.credit_period_start IS DISTINCT FROM OLD.credit_period_start THEN
  NEW.carry_credit_in := OLD.carry_credit_out AND NEW.billing_type='membership'
     AND NEW.credit_period_start IS NOT NULL AND NEW.credit_period_start=OLD.credit_period_end;
  NEW.carry_credit_out := false;
  IF NEW.carry_credit_in THEN NEW.sessions_included := NEW.sessions_included + 1; END IF;
 END IF;
 RETURN NEW;
END $$;
CREATE TRIGGER advance_membership_carryover BEFORE UPDATE OF credit_period_start ON customer_memberships
 FOR EACH ROW EXECUTE FUNCTION advance_membership_carryover();
