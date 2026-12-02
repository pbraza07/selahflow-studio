import {outgoingCredits} from './membership-carry-count.mjs';
import {randomUUID} from 'node:crypto';
import {refreshMemberPeriod,monthlyPeriod,membershipAnchor} from './membership-periods.mjs';
import {carryoverBookingWindow,reservedCarryoverCredits,weeklyMonthCredits} from './membership-weekly.mjs';
import {reservedPeriodSessions} from './reserved-period-sessions.mjs';

export async function setMembershipCarryover(pool,{businessId,owner,id,periodEnd,enabled,count:requestedCount}){
 if(typeof enabled!=='boolean'||!periodEnd||!id)throw Error('Choose a membership and credit period.');
 if(requestedCount!==undefined&&(!enabled||!Number.isSafeInteger(requestedCount)||requestedCount<1))throw Error('Enter a whole number of credits to carry.');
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
   const previous=outgoingCredits(member);
   const reserved=await reservedPeriodSessions(db,{owner,member,start:new Date(member.credit_period_start).toISOString(),end:currentEnd});
   const maximum=previous+Math.max(0,member.sessions_included-member.sessions_used-reserved);
   const count=enabled?(requestedCount??maximum):0;
   if(enabled&&(!count||count>maximum))throw Error('Choose from '+maximum+' unused, unreserved credits available to carry.');
   if(count<previous){
    const bridge=carryoverBookingWindow(member);
    if(bridge&&await reservedCarryoverCredits(db,{owner,member,window:bridge})>count)
     throw Error('Next month’s bookings already use the carried credits.');
    const base=member.weekly_sessions?weeklyMonthCredits(member,member.weekly_sessions,next.start):Number(member.monthly_sessions??member.stripe_sessions_per_period??0);
    const upcoming=await reservedPeriodSessions(db,{owner,member,start:currentEnd,end:next.end.toISOString()});
    const used=Number((await db.query("SELECT count(*) AS n FROM membership_session_ledger WHERE business_id=$1 AND membership_id=$2 AND usage_period_start=$3 AND event_type='session_used'",[businessId,id,currentEnd])).rows[0].n);
    if(used+upcoming>base+count)throw Error('Next month’s bookings already use the carried credits.');
   }
   if(count!==previous){
    await db.query('UPDATE customer_memberships SET carry_credit_out=$1,carry_sessions_out=$2,sessions_included=sessions_included+$3,updated_at=now() WHERE id=$4 AND business_id=$5',[enabled,count,previous-count,id,businessId]);
    await db.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'membership_credit_carryover',$4)",[randomUUID(),owner,new Date().toISOString(),JSON.stringify({membershipId:id,enabled,previousCount:previous,count,periodEnd:currentEnd})]);
   }
  }
  await db.query('COMMIT');return {ok:true};
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
}
