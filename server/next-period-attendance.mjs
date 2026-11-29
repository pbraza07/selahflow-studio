import {membershipAnchor,monthlyPeriod} from './membership-periods.mjs';
import {weeklyMonthCredits} from './membership-weekly.mjs';

export function canUseNextMonth(member,date){
 if(member?.billing_type!=='membership'||member.status!=='active'||!member.initial_paid_at||!member.credit_period_end)return false;
 const end=monthlyPeriod(membershipAnchor(member),member.credit_period_end).end;
 return date<end.toISOString().slice(0,10);
}

// The caller holds both the schedule and membership locks in the attendance transaction.
export async function debitNextPeriod(db,{owner,member,appointmentId,ledgerId}){
 if(member.billing_type==='package'||member.status!=='active'||!member.initial_paid_at||!member.credit_period_end)
  throw Error('Next-month credit requires an active recurring membership with a monthly credit period.');
 const existing=(await db.query("SELECT id,membership_id,usage_period_start,next_period_debit FROM membership_session_ledger WHERE business_id=$1 AND appointment_id=$2 AND event_type='session_used' FOR UPDATE",[member.business_id,appointmentId])).rows[0];
 if(existing&&(existing.membership_id!==member.id||!existing.next_period_debit&&(!existing.usage_period_start||+new Date(existing.usage_period_start)!==+new Date(member.credit_period_start))))throw Error('Only a credit from the current membership month can be moved.');
 const period=monthlyPeriod(membershipAnchor(member),member.credit_period_end);
 const start=period.start.toISOString(),end=period.end.toISOString();
 if(+period.start!==+new Date(member.credit_period_end))throw Error('Review this membership’s credit period before using next-month credit.');
 const included=member.weekly_sessions?weeklyMonthCredits(member,member.weekly_sessions,period.start):Number(member.monthly_sessions||member.sessions_included);
 if(existing?.next_period_debit)throw Error('This visit already uses a next-month credit.');
 const booked=await db.query(`SELECT a.id FROM appointments a WHERE owner=$1 AND id<>$2 AND date>=$3 AND date<$4 AND status<>'Cancelled'
  AND data::jsonb->>'memberNumber'=$5 AND data::jsonb->>'membershipCovered'='true'
  AND NOT EXISTS(SELECT 1 FROM membership_session_ledger l WHERE l.business_id=$6 AND l.appointment_id=a.id AND event_type='session_used')
  UNION SELECT id FROM booking_requests WHERE owner_id=$1 AND date>=$3 AND date<$4 AND status='pending'
  AND details::jsonb->>'memberNumber'=$5 AND details::jsonb->>'membershipCovered'='true'`,[owner,appointmentId,start.slice(0,10),end.slice(0,10),member.member_number,member.business_id]);
 const used=Number((await db.query("SELECT count(*) AS n FROM membership_session_ledger WHERE membership_id=$1 AND business_id=$2 AND usage_period_start=$3 AND event_type='session_used'",[member.id,member.business_id,start])).rows[0].n);
 if(!(included>used+booked.rows.length))throw Error('No unreserved sessions remain in the next membership month.');
 if(existing){
  const restored=await db.query("UPDATE customer_memberships SET sessions_used=sessions_used-1 WHERE id=$1 AND business_id=$2 AND sessions_used>0 RETURNING id",[member.id,member.business_id]);
  if(!restored.rows.length)throw Error('This visit has no current-month debit to move.');
  await db.query('UPDATE membership_session_ledger SET usage_period_start=$1,next_period_debit=true WHERE id=$2',[start,existing.id]);
 }else{
 await db.query("INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta,next_period_debit) VALUES($1,$2,$3,$4,'session_used',-1,true)",[ledgerId,member.business_id,member.id,appointmentId]);
 await db.query('UPDATE membership_session_ledger SET usage_period_start=$1 WHERE id=$2',[start,ledgerId]);
 }
 return {remaining:included-used-1,creditPeriodStart:start,creditPeriodEnd:end};
}
