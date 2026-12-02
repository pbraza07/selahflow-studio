-- Repeat the covered-attendance reconciliation for periods with older unstamped debits.
-- A legacy debit must have been posted within the period for a visit that also falls in that period.
LOCK TABLE appointments, booking_requests, customer_memberships, membership_session_ledger, membership_credit_periods IN SHARE ROW EXCLUSIVE MODE;

WITH periods AS MATERIALIZED (
 SELECT m.business_id,m.id AS membership_id,m.member_number,b.owner_id,
  m.credit_period_start AS period_start,m.credit_period_end AS period_end,m.sessions_used,m.sessions_included,true AS current_period
 FROM customer_memberships m JOIN businesses b ON b.id=m.business_id
 WHERE m.billing_type='membership' AND m.initial_paid_at IS NOT NULL AND m.credit_period_start IS NOT NULL
  AND m.credit_period_end IS NOT NULL AND b.status='active'
 UNION ALL
 SELECT p.business_id,p.membership_id,m.member_number,b.owner_id,p.period_start,p.period_end,p.sessions_used,p.sessions_included,false
 FROM membership_credit_periods p JOIN customer_memberships m ON m.id=p.membership_id AND m.business_id=p.business_id
 JOIN businesses b ON b.id=p.business_id
 WHERE m.billing_type='membership' AND m.initial_paid_at IS NOT NULL
  AND p.period_end<=m.credit_period_start AND b.status='active'
), matches AS MATERIALIZED (
 SELECT p.*,a.id AS appointment_id,a.date,a.start, count(*) OVER (PARTITION BY a.id) AS period_matches
 FROM periods p JOIN appointments a ON a.owner=p.owner_id
  AND a.date>=((p.period_start AT TIME ZONE 'UTC')::date)::text
  AND a.date<((p.period_end AT TIME ZONE 'UTC')::date)::text
  AND a.data::jsonb->>'memberNumber'=p.member_number
 WHERE a.status IN ('Checked in','Checked-in','Completed','Attended')
  AND a.data::jsonb->>'membershipCovered'='true'
  AND COALESCE(a.data::jsonb->>'membershipCreditAllowed','true')<>'false'
  AND COALESCE(a.data::jsonb->>'sample','false')<>'true'
  AND COALESCE(a.data::jsonb->>'clientProfileDeleted','false')<>'true'
  AND COALESCE(a.data::jsonb->>'paymentStatus','')<>'paid'
  AND COALESCE(a.data::jsonb->>'paymentIntentId','')=''
  AND NOT EXISTS (SELECT FROM booking_payments bp WHERE bp.business_id=p.business_id AND bp.booking_id=a.id AND bp.status IN ('pending','paid'))
  AND NOT EXISTS (SELECT FROM events e WHERE e.owner=p.owner_id AND e.kind='cash_sale' AND e.data::jsonb->>'bookingId'=a.id)
  AND NOT EXISTS (SELECT FROM membership_session_ledger l WHERE l.business_id=p.business_id AND l.appointment_id=a.id AND l.event_type='session_used')
), capacity AS MATERIALIZED (
 SELECT p.*,
  p.sessions_included-p.sessions_used
   -(SELECT count(*) FROM appointments a WHERE a.owner=p.owner_id AND a.status IN ('Confirmed','Scheduled','No-show')
     AND a.date>=((p.period_start AT TIME ZONE 'UTC')::date)::text AND a.date<((p.period_end AT TIME ZONE 'UTC')::date)::text
     AND a.data::jsonb->>'memberNumber'=p.member_number AND a.data::jsonb->>'membershipCovered'='true'
     AND NOT EXISTS (SELECT FROM membership_session_ledger l WHERE l.business_id=p.business_id AND l.appointment_id=a.id AND l.event_type='session_used'))
   -(SELECT count(*) FROM booking_requests r WHERE r.business_id=p.business_id AND r.status='pending'
     AND r.date>=((p.period_start AT TIME ZONE 'UTC')::date)::text AND r.date<((p.period_end AT TIME ZONE 'UTC')::date)::text
     AND r.details::jsonb->>'memberNumber'=p.member_number AND r.details::jsonb->>'membershipCovered'='true') AS available
 FROM periods p
 WHERE EXISTS (SELECT FROM matches a WHERE a.membership_id=p.membership_id AND a.period_start=p.period_start AND a.period_matches=1)
  AND p.sessions_used=(SELECT COALESCE(sum(-l.session_delta),0) FROM membership_session_ledger l
   WHERE l.business_id=p.business_id AND l.membership_id=p.membership_id AND l.event_type='session_used'
   AND (l.usage_period_start=p.period_start OR (
    l.usage_period_start IS NULL AND l.created_at>=p.period_start AND l.created_at<p.period_end
    AND EXISTS (SELECT FROM appointments a WHERE a.owner=p.owner_id AND a.id=l.appointment_id
      AND a.date>=((p.period_start AT TIME ZONE 'UTC')::date)::text
      AND a.date<((p.period_end AT TIME ZONE 'UTC')::date)::text)
   )))
), eligible AS (
 SELECT a.*, count(*) OVER (PARTITION BY a.membership_id,a.period_start) AS needed,c.available
 FROM matches a JOIN capacity c ON c.membership_id=a.membership_id AND c.period_start=a.period_start AND c.current_period=a.current_period
 WHERE a.period_matches=1
), repaired AS (
 INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta,usage_period_start,created_at)
 SELECT 'attendance-repair:'||appointment_id,business_id,membership_id,appointment_id,'session_used',-1,period_start,
  ((date::date+start*interval '1 minute') AT TIME ZONE 'America/New_York')
 FROM eligible WHERE needed<=available
 ON CONFLICT DO NOTHING
 RETURNING business_id,membership_id,usage_period_start
), totals AS MATERIALIZED (
 SELECT business_id,membership_id,usage_period_start,count(*)::int AS added FROM repaired GROUP BY 1,2,3
), update_archive AS (
 UPDATE membership_credit_periods p SET sessions_used=p.sessions_used+t.added
 FROM totals t JOIN customer_memberships m ON m.id=t.membership_id AND m.business_id=t.business_id
 WHERE p.business_id=t.business_id AND p.membership_id=t.membership_id AND p.period_start=t.usage_period_start
  AND m.credit_period_start IS DISTINCT FROM t.usage_period_start
)
UPDATE customer_memberships m SET sessions_used=m.sessions_used+t.added,updated_at=now()
FROM totals t WHERE m.business_id=t.business_id AND m.id=t.membership_id AND m.credit_period_start=t.usage_period_start;
