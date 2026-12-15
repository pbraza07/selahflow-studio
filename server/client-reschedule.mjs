import {randomBytes,randomUUID} from 'node:crypto';
import {tokenHash} from './security.mjs';
import {appointmentData,computeDayAvailability,easternClock,selectedSession} from './session-scheduling.mjs';
import {sharedService,serviceRemaining} from './shared-service-capacity.mjs';
import {assertWeeklyMembershipBooking,membershipBookingActive,recordWeeklyOverrideBooking,weeklyMembershipWindow} from './membership-weekly.mjs';
import {assertBookingWaiver} from './participation-waivers.mjs';
import {businessDate} from './membership-periods.mjs';
import {membershipAllows} from './membership-eligibility.mjs';
import {sessionTeamDefaults} from './team-booking-policy.mjs';

const prefix='reschedule:';
const openStatuses=['Confirmed','Scheduled','Awaiting approval'];

export async function createRescheduleLink(db,{owner,bookingId,slug,origin}){
 const token=randomBytes(32).toString('hex');
 await db.query("INSERT INTO customer_booking_access(token_hash,owner_id,booking_id,expires_at) VALUES($1,$2,$3,now()+interval '30 days')",
  [tokenHash(token),owner,prefix+bookingId]);
 return new URL('/reschedule/'+encodeURIComponent(slug),origin).href+'#token='+token;
}

export async function rescheduleAccess(db,slug,token){
 if(!/^[0-9a-f]{64}$/.test(token))return null;
 const row=(await db.query(
  "SELECT t.owner_id,t.booking_id FROM customer_booking_access t JOIN businesses b ON b.owner_id=t.owner_id WHERE b.slug=$1 AND b.status='active' AND t.token_hash=$2 AND t.expires_at>now() AND t.booking_id LIKE 'reschedule:%'",
  [slug,tokenHash(token)])).rows[0];
 return row?{owner:row.owner_id,bookingId:row.booking_id.slice(prefix.length)}:null;
}

export async function rescheduleBookingRecord(db,{owner,bookingId},lock=false){
 const lockRow=lock?' FOR UPDATE':'';
 const request=(await db.query('SELECT * FROM booking_requests WHERE owner_id=$1 AND (id=$2 OR appointment_id=$2) ORDER BY (id=$2) DESC LIMIT 1'+lockRow,[owner,bookingId])).rows[0];
 if(request?.status==='pending'&&!request.appointment_id){
  return {id:request.id,requestId:request.id,pending:true,status:'Awaiting approval',date:request.date,start:request.start_minute,
   staff:request.staff_id,duration:request.duration,data:appointmentData({data:request.details})};
 }
 const row=(await db.query('SELECT * FROM appointments WHERE owner=$1 AND id=$2'+lockRow,[owner,request?.appointment_id||bookingId])).rows[0];
 return row?{...row,requestId:request?.id,data:appointmentData(row)}:null;
}

export function rescheduleEligible(row,clock=easternClock()){
 return !!row&&openStatuses.includes(row.status)&&row.data.sample!==true&&(row.date>clock.date||row.date===clock.date&&row.start>clock.minutes);
}

function validDate(date,today){
 return typeof date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(date)&&date>=today&&
  date<=new Date(Date.parse(today)+366*86400000).toISOString().slice(0,10)&&
  !Number.isNaN(Date.parse(date))&&new Date(date).toISOString().slice(0,10)===date;
}

export async function customerReschedule(db,access,input,{clock=easternClock()}={}){
 const {owner}=access;
 const row=await rescheduleBookingRecord(db,access,input.action==='move');
 if(!rescheduleEligible(row,clock))throw Error('This booking is no longer eligible for online rescheduling.');
 const source={date:row.date,start:row.start};
 if(!input.date)return {source,today:clock.date,services:row.data.services||[],status:row.status};
 if(!validDate(input.date,clock.date))throw Error('Choose a valid date within the next year.');
 const date=input.date;
 const settings=(await db.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0];
 const config=appointmentData(settings);
 const ids=row.data.serviceIds||[];
 const services=(config.services||[]).filter(s=>ids.includes(s.id));
 const staff=config.staff?.find(s=>s.id===row.staff);
 if(!services.length||services.length!==ids.length||services.reduce((sum,s)=>sum+s.duration,0)!==row.duration||
  !staff||!services.every(s=>staff.services.includes(s.id)&&s.hiddenFromClients!==true))throw Error('This service or team assignment changed. Contact the business to reschedule.');
 const appointments=(await db.query('SELECT id,date,staff,start,duration,status,data FROM appointments WHERE owner=$1 AND date=$2 AND id<>$3',[owner,date,row.id])).rows;
 const reservations=(await db.query('SELECT minute,appointment FROM slots WHERE owner=$1 AND date=$2 AND staff=$3 AND appointment<>$4',[owner,date,row.staff,row.id])).rows;
 const availability=computeDayAvailability({config,date,staff:row.staff,services,appointments,reservedSlots:reservations,
  today:clock.date,nowMinutes:clock.minutes,capacityOpen:(rows,items,start,duration)=>items.every(s=>serviceRemaining(rows,s,start,duration)>0)});
 const slots=availability.slots.filter(start=>
  (date!==row.date||start!==row.start)&&Boolean(availability.sessionAvailability[start]?.id)===Boolean(row.data.sessionId));
 if(input.action!=='move')return {slots:slots.map(start=>({start,remaining:availability.sessionAvailability[start]?.remaining}))};
 if(input.source?.date!==row.date||input.source?.start!==row.start)throw Error('This booking has already moved. Reload to see the current time.');
 if(!slots.includes(input.start))throw Error('That time is no longer available. Choose another time.');

 const session=selectedSession(config,date,row.staff,services,input.start);
 const updated={date,start:input.start,sessionId:session?.id||null,
  ...(session?{hostTeamIds:sessionTeamDefaults(config,session)}:{})};
 await assertBookingWaiver(db,{owner,config,serviceIds:ids,memberNumber:row.data.memberNumber});
 let member;
 if(row.data.membershipCovered===true){
  const debit=row.pending?null:(await db.query(
   "SELECT m.*,p.weekly_sessions,p.credit_eligibility FROM membership_session_ledger l JOIN customer_memberships m ON m.id=l.membership_id AND m.business_id=l.business_id JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id JOIN businesses b ON b.id=m.business_id WHERE b.owner_id=$1 AND l.appointment_id=$2 AND l.event_type='session_used' FOR UPDATE OF m",
   [owner,row.id])).rows[0];
  if(debit){
   const sameWeek=!debit.weekly_sessions||weeklyMembershipWindow(debit,row.date).start===weeklyMembershipWindow(debit,date).start;
   const sameCycle=debit.billing_type==='package'||date===row.date||
    (debit.credit_period_start&&debit.credit_period_end&&[date,row.date].every(day=>
     day>=new Date(debit.credit_period_start).toISOString().slice(0,10)&&day<new Date(debit.credit_period_end).toISOString().slice(0,10)));
   if(!sameWeek||!sameCycle||debit.paid_through&&date>=businessDate(debit.paid_through))
    throw Error('This booking already used a membership credit. Choose a time in the same credit period or contact the business.');
  }else{
   member=await assertWeeklyMembershipBooking(db,{owner,memberNumber:row.data.memberNumber,date,
    excludeIds:[row.id,row.requestId].filter(Boolean),existingAppointmentId:!row.pending&&row.date===date?row.id:undefined});
  }
  const plan=debit||(member&&(await db.query('SELECT credit_eligibility FROM membership_plans WHERE id=$1 AND business_id=$2',[member.plan_id,member.business_id])).rows[0]);
  const allowed=session?session.membershipCreditAllowed!==false:services.every(s=>s.membershipCreditAllowed!==false);
  if(!plan||!allowed||!debit&&!membershipBookingActive(member,date)||
   !membershipAllows(plan.credit_eligibility,{serviceIds:ids,sessionId:session?.id,seriesId:session?.seriesId}))
   throw Error('Membership credits do not cover that time. Choose another session or contact the business.');
 }
 if(!row.pending){
  await db.query('UPDATE appointments SET date=$1,start=$2,data=(data::jsonb || $3::jsonb)::text WHERE owner=$4 AND id=$5',[date,input.start,JSON.stringify(updated),owner,row.id]);
  await db.query('DELETE FROM slots WHERE owner=$1 AND appointment=$2',[owner,row.id]);
  if(!session&&!sharedService(services)){
   for(let minute=input.start;minute<input.start+row.duration+(config.buffer||0);minute+=15)
    await db.query('INSERT INTO slots(owner,date,staff,minute,appointment) VALUES($1,$2,$3,$4,$5)',[owner,date,row.staff,minute,row.id]);
  }
  if(member)await recordWeeklyOverrideBooking(db,{member,appointmentId:row.id,date});
 }
 if(row.requestId){
  await db.query("UPDATE booking_requests SET date=$1,start_minute=$2,details=(details::jsonb || $3::jsonb)::text WHERE owner_id=$4 AND id=$5",
   [date,input.start,JSON.stringify(updated),owner,row.requestId]);
 }
 await db.query('INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,$4,$5)',
  [randomUUID(),owner,new Date().toISOString(),'client_rescheduled',JSON.stringify({bookingId:row.id,from:source,to:{date,start:input.start}})]);
 return {source:{date,start:input.start},status:row.status};
}
