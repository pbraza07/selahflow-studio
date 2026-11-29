import {outgoingCredits} from './membership-carry-count.mjs';
import {randomUUID} from 'node:crypto';
import {refreshMemberPeriod,monthlyPeriod,membershipAnchor} from './membership-periods.mjs';
import {weeklyMonthCredits} from './membership-weekly.mjs';
import {reservedPeriodSessions} from './reserved-period-sessions.mjs';

export async function setMembershipCarryover(pool,{businessId,owner,id,periodEnd,enabled}){
 if(typeof enabled!=='boolean'||!periodEnd||!id)throw Error('Choose a membership and credit period.');
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
  let member=(await db.query('SELECT m.*,p.weekly_sessions FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id JOIN businesses b ON b.id=m.business_id WHERE b.owner_id=$1 AND m.business_id=$2 AND m.id=$3 FOR UPDATE OF m',[owner,businessId,id])).rows[0];
  if(!member)throw Error('Choose a membership from this business.');
  member=await refreshMemberPeriod(db,member);
  if(member.billing_type!=='membership'||member.status!=='active'||!member.initial_paid_at||!member.credit_period_start||new Date(member.credit_period_start)>new Date()||+new Date(periodEnd)!==+new Date(member.credit_period_end))throw Error('Refresh the card and select an active membership month.');
  if(enabled||member.carry_credit_out){
   const currentEnd=new Date(member.credit_period_end).toISOString();
   const next=monthlyPeriod(membershipAnchor(member),currentEnd);
   const start=enabled?new Date(member.credit_period_start).toISOString():currentEnd;
   const end=enabled?currentEnd:next.end.toISOString();
   const reserved=await reservedPeriodSessions(db,{owner,member,start,end});
   const previous=outgoingCredits(member);
   const available=Math.max(0,member.sessions_included-member.sessions_used-reserved);
   const count=enabled?previous+available:0;
   if(enabled&&!previous&&!available)throw Error('No unused, unreserved credit is available this month.');
   if(!enabled){
    const base=member.weekly_sessions?weeklyMonthCredits(member,member.weekly_sessions,next.start):Number(member.monthly_sessions??member.stripe_sessions_per_period??0);
    const used=Number((await db.query("SELECT count(*) AS n FROM membership_session_ledger WHERE business_id=$1 AND membership_id=$2 AND usage_period_start=$3 AND event_type='session_used'",[businessId,id,start])).rows[0].n);
    if(used+reserved>base)throw Error('Next month’s bookings already use the carried credit.');
   }
   if(count!==previous){
    await db.query('UPDATE customer_memberships SET carry_credit_out=$1,carry_sessions_out=$2,sessions_included=sessions_included+$3,updated_at=now() WHERE id=$4 AND business_id=$5',[enabled,count,previous-count,id,businessId]);
    await db.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'membership_credit_carryover',$4)",[randomUUID(),owner,new Date().toISOString(),JSON.stringify({membershipId:id,enabled,previousCount:previous,count,periodEnd:currentEnd})]);
   }
  }
  await db.query('COMMIT');return {ok:true};
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
}
