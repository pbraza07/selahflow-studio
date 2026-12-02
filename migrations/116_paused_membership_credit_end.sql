ALTER TABLE customer_memberships ADD COLUMN paused_credit_until timestamptz;

UPDATE customer_memberships
SET paused_credit_until=LEAST(paid_through,credit_period_end)
WHERE status='paused' AND initial_paid_at IS NOT NULL AND paid_through IS NOT NULL;
