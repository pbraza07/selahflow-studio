import {isAttended} from './client-history.mjs';

export async function loadMembershipAttendance(db,owner){
 const {rows}=await db.query(`
  SELECT l.membership_id,l.appointment_id,l.next_period_debit,l.session_delta,
   a.status AS appointment_status,
   COALESCE(l.usage_period_start, NULLIF(a.data::jsonb->'pastMembershipOverride'->>'creditPeriodStart','')::timestamptz,
    historical.period_start,
    CASE WHEN l.created_at>=m.credit_period_start AND l.created_at<m.credit_period_end THEN m.credit_period_start END
   ) AS usage_period_start
  FROM businesses b
  JOIN membership_session_ledger l ON l.business_id=b.id AND l.event_type='session_used'
  JOIN customer_memberships m ON m.id=l.membership_id AND m.business_id=b.id
  JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=b.id
  LEFT JOIN appointments a ON a.id=l.appointment_id AND a.owner=b.owner_id
  LEFT JOIN LATERAL (
   SELECT cp.period_start FROM membership_credit_periods cp
   WHERE cp.business_id=b.id AND cp.membership_id=m.id AND l.usage_period_start IS NULL
    AND CASE WHEN p.weekly_sessions IS NOT NULL AND a.data::jsonb->'pastMembershipOverride' IS NULL
     THEN a.date::date >= (cp.period_start AT TIME ZONE 'UTC')::date
      AND a.date::date < (cp.period_end AT TIME ZONE 'UTC')::date
     ELSE l.created_at>=cp.period_start AND l.created_at<cp.period_end END
   ORDER BY cp.period_start DESC LIMIT 1
  ) historical ON true
  WHERE b.owner_id=$1
 `,[owner]);
 /** @type {Map<string, {membership_id:string,appointment_id:string|null,next_period_debit:boolean,session_delta:number,appointment_status:string|null,usage_period_start:Date|string|null}[]>} */
 const byMembership=new Map();
 /** @type {typeof byMembership} */
 const byAppointment=new Map();
 for(const row of rows){
  if(!byMembership.has(row.membership_id))byMembership.set(row.membership_id,[]);
  byMembership.get(row.membership_id)?.push(row);
  if(!row.appointment_id)continue;
  if(!byAppointment.has(row.appointment_id))byAppointment.set(row.appointment_id,[]);
  byAppointment.get(row.appointment_id)?.push(row);
 }
 return {byMembership,byAppointment};
}

export function membershipAttendanceBreakdown(balance,debits){
 let attended=0,noShows=0,other=0;
 const start=balance.periodStart&&new Date(balance.periodStart).getTime();
 for(const debit of debits){
  if(balance.recurring&&(!start||!debit.usage_period_start||new Date(debit.usage_period_start).getTime()!==start))continue;
  const credits=Math.max(0,-Number(debit.session_delta));
  if(isAttended(debit.appointment_status))attended+=credits;
  else if(debit.appointment_status==='No-show')noShows+=credits;
  else other+=credits;
 }
 return {attended,noShows,other,balanceDifference:balance.used-attended-noShows-other};
}
