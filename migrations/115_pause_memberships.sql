ALTER TABLE customer_memberships DROP CONSTRAINT customer_memberships_status_check;
ALTER TABLE customer_memberships ADD CONSTRAINT customer_memberships_status_check
 CHECK (status IN ('pending_payment','active','past_due','canceled','expired','payment_failed','paused'));
