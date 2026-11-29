export async function reservedPeriodSessions(db,{owner,member,excludeIds=[],start,end}){
 return (await db.query(`SELECT a.id FROM appointments a WHERE owner=$1 AND NOT (id=ANY($2::text[])) AND date>=$3 AND date<$4 AND status<>'Cancelled'
  AND data::jsonb->>'memberNumber'=$5 AND data::jsonb->>'membershipCovered'='true'
  AND NOT EXISTS(SELECT 1 FROM membership_session_ledger l WHERE l.business_id=$6 AND l.appointment_id=a.id AND event_type='session_used')
  UNION SELECT id FROM booking_requests WHERE owner_id=$1 AND NOT (id=ANY($2::text[])) AND date>=$3 AND date<$4 AND status='pending'
  AND details::jsonb->>'memberNumber'=$5 AND details::jsonb->>'membershipCovered'='true'`,[owner,excludeIds,start.slice(0,10),end.slice(0,10),member.member_number,member.business_id])).rows.length;
}
