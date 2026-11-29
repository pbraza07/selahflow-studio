ALTER TABLE customer_memberships
 ADD COLUMN carry_sessions_out integer NOT NULL DEFAULT 0 CHECK (carry_sessions_out >= 0),
 ADD COLUMN carry_sessions_in integer NOT NULL DEFAULT 0 CHECK (carry_sessions_in >= 0);

UPDATE customer_memberships
 SET carry_sessions_out = carry_credit_out::integer, carry_sessions_in = carry_credit_in::integer
 WHERE carry_credit_out OR carry_credit_in;

CREATE OR REPLACE FUNCTION advance_membership_carryover() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
 IF NEW.credit_period_start IS DISTINCT FROM OLD.credit_period_start THEN
  NEW.carry_sessions_in := CASE WHEN OLD.carry_credit_out AND NEW.billing_type='membership'
   AND NEW.credit_period_start=OLD.credit_period_end THEN GREATEST(1, OLD.carry_sessions_out) ELSE 0 END;
  NEW.carry_credit_in := NEW.carry_sessions_in > 0;
  NEW.carry_credit_out := false;
  NEW.carry_sessions_out := 0;
  NEW.sessions_included := NEW.sessions_included + NEW.carry_sessions_in;
 END IF;
 RETURN NEW;
END $$;
