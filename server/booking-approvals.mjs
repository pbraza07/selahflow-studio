import {bookingFee,processingFeeRate} from './processing-fee.mjs';
import {debitAppointmentMembershipSession} from './appointment-membership-usage.mjs';
import {randomUUID as sessionLedgerId} from 'node:crypto';
import {applyPastMemberCredit,sessionHasEnded} from './past-session-override.mjs';
import {sharedService,sharedAppointmentService,teamSlotRemaining,serviceRemaining} from './shared-service-capacity.mjs';
import {assertWorkspace} from './team-workspace-state.mjs';
import {assertWeeklyMembershipBooking,membershipBookingActive,recordWeeklyOverrideBooking} from './membership-weekly.mjs';
import {bookingDiscount} from './booking-discounts.mjs';
import {membershipAllows} from './membership-eligibility.mjs';
import {hasUsableMembership} from './member-badge-state.mjs';
import {queueOwnerFormNotification} from './owner-form-notifications.mjs';
import {assertBookingWaiver,bookingWaiverStatus} from './participation-waivers.mjs';
import {queueBookingWaiver} from './booking-waiver-invitations.mjs';
import {isBlocked} from './booking-blockouts.mjs';
import {queueApprovedBooking} from './booking-client-notifications.mjs';
import {queueBookingReceipt} from './booking-receipts.mjs';
import {requiresBookingApproval} from './booking-review.mjs';
import {SESSION_FULL_MESSAGE} from './session-capacity.mjs';

import {getPool} from './database.mjs';
import {appointmentData,selectedSession,sessionTimeRestricted,sessionsForDate,sessionRemaining,easternClock} from './session-scheduling.mjs';
export function slotCapacity(service){const n=service?.maxSlots??1;return Number.isInteger(n)&&n>=1&&n<=20?n:1;}
export function validSlotCapacity(n){return Number.isInteger(n)&&n>=1&&n<=20;}
export function overlaps(start,duration,otherStart,otherDuration){return start<otherStart+otherDuration&&otherStart<start+duration;}
export function serviceCapacityOpen(existing,services,start,duration){
 return services.every(s=>serviceRemaining(existing,s,start,duration)>0);
}
export async function checkCapacity(pool,owner,date,services,start,duration){
 const appointments=(await pool.query("SELECT start,duration,status,data FROM appointments WHERE owner=$1 AND date=$2 AND status NOT IN ('Cancelled','No-show')",[owner,date])).rows;
 return serviceCapacityOpen(appointments,services,start,duration);
}
/** Atomic staff slot + service capacity booking; advisory lock serializes bookings by business/date. */
/** @param {any} options Booking input validated by owner/team route handlers. */
export async function confirmBooking(options){
 const {owner,services,staff,date,start,duration,buffer,id,data,pendingId=null,expectedReviewer=null}=options;
 const pool=options.pool || getPool(),client=await pool.connect();
 const conflict=message=>{const e=new Error(message);e.status=409;return e;};
 try{
  await client.query('BEGIN');
  // Serializes all booking approvals and session-capacity edits for one business.
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':'+date]);
  let pendingRequest=null;
  if(pendingId){
   const pending=await client.query("SELECT * FROM booking_requests WHERE id=$1 FOR UPDATE",[pendingId]);
   pendingRequest=pending.rows[0];
   if(!pending.rows[0]||pending.rows[0].owner_id!==owner||pending.rows[0].status!=='pending'||(expectedReviewer&&expectedReviewer!=='owner'&&!options.teamAccountId&&pending.rows[0].reviewer!==expectedReviewer))
    throw conflict('This request has already been reviewed or is unavailable.');
   if(options.teamAccountId&&pendingRequest.staff_id!==staff)throw conflict('This booking is assigned to another team member.');
   const saved=options.expectedPending;
   if(saved&&(pendingRequest.details!==saved.details||pendingRequest.staff_id!==saved.staff||pendingRequest.date!==saved.date||Number(pendingRequest.start_minute)!==Number(saved.start)||Number(pendingRequest.duration)!==Number(saved.duration)))throw conflict('Booking details changed. Refresh the request before approving.');
  }
  if(options.teamAccountId){const team=await client.query("SELECT a.* FROM team_accounts a JOIN businesses b ON b.id=a.business_id WHERE a.id=$1 AND a.active=true AND a.must_change_password=false AND a.staff_id=$2 AND b.owner_id=$3 AND b.status='active' FOR SHARE OF a",[options.teamAccountId,staff,owner]);if(!team.rows.length)throw conflict('Team access changed. Sign in again.');assertWorkspace(team.rows[0]);}
  if(options.applyPastMembership===true&&(!data.pastSessionOverride||options.teamAccountId||options.submissionOrigin||pendingId||!data.memberNumber||!sessionHasEnded({date,start,duration})))throw conflict('Only an owner recording a past booking with a Membership / Client ID can apply a past membership session.');
  const prior=await client.query('SELECT id FROM appointments WHERE id=$1 AND owner=$2',[id,owner]);
  if(prior.rowCount){await client.query('COMMIT');return {id,duplicate:true};}
  const settingRow=await client.query('SELECT data FROM settings WHERE owner=$1',[owner]);
  const config=settingRow.rows[0] ? JSON.parse(settingRow.rows[0].data) : {};
  if(options.teamAccountId){const member=config.staff?.find(s=>s.id===staff),current=services.map(s=>config.services?.find(v=>v.id===s.id));if(!member||current.some((s,i)=>!s||!member.services?.includes(s.id)||s.price!==services[i].price||s.duration!==services[i].duration)||Number(config.buffer||0)!==Number(buffer||0))throw conflict('Team or service details changed. Refresh your calendar.');}

  const ownerPast=!!options.ownerNotificationOrigin&&!!data.pastSessionOverride&&!options.teamAccountId&&!options.submissionOrigin&&!pendingId&&sessionHasEnded({date,start,duration});
  const pastRosterId=ownerPast&&options.pastRosterId===data.sessionId?options.pastRosterId:null;
  const session=selectedSession(config,date,staff,services,start,pastRosterId);
  if(pastRosterId&&(!session||session.duration!==duration))throw conflict('This session changed or was removed. Reopen it from Schedule.');
  const ownerRoster=!!session&&!!options.ownerNotificationOrigin&&!options.teamAccountId&&!options.submissionOrigin&&!pendingId;
  const sendWaiver=ownerRoster&&typeof options.rosterWaiverEmail==='boolean'?options.rosterWaiverEmail:ownerPast;
  const waiverInput={owner,config,serviceIds:services.map(s=>s.id),memberNumber:data.memberNumber};
  const waiverStatus=sendWaiver?await bookingWaiverStatus(client,waiverInput):null;
  const deferredWaiver=!!waiverStatus?.required&&!waiverStatus.signed;
  if(deferredWaiver)data.waiverFollowup={status:'pending',requestedAt:new Date().toISOString(),
   reason:ownerPast?'Owner recorded a past visit; signature requested afterward':'Owner requested a waiver for an upcoming session',
   ...(!ownerPast?{requiredBeforeAttendance:true}:{})};
  if(!sendWaiver)await assertBookingWaiver(client,waiverInput);
  if(options.autoConfirmRequest)throw conflict('Owner approval is required before payment.');
  if(options.submissionOrigin){
   const current=services.map(s=>(config.services||[]).find(v=>v.id===s.id));
   if(current.some(s=>!s||s.hiddenFromClients===true)||requiresBookingApproval(current))throw conflict('Approval settings changed. Refresh and submit this booking for review.');
   if(current.some((s,i)=>Number(s.price)!==Number(services[i].price)||Number(s.duration)!==Number(services[i].duration)))throw conflict('Service details changed. Refresh your booking.');
   const business=(await client.query('SELECT id FROM businesses WHERE owner_id=$1',[owner])).rows[0];
   if(!business)throw conflict('Business not found.');
   const discount=bookingFee(await bookingDiscount(client,{businessId:business.id,services:current,code:options.couponCode,membershipCovered:data.membershipCovered}),processingFeeRate(config));
   if((discount.processingFee?.feeCents||0)!==(options.expectedFeeCents??0))throw conflict('The processing fee changed. Refresh and review the new total.');
   Object.assign(data,discount);
  }
  if(!options.submissionOrigin&&!pendingId&&(options.ownerNotificationOrigin&&options.couponCode||processingFeeRate(config))){
   const business=(await client.query('SELECT id FROM businesses WHERE owner_id=$1',[owner])).rows[0];
   Object.assign(data,bookingFee(await bookingDiscount(client,{businessId:business.id,services,code:options.couponCode,membershipCovered:data.membershipCovered}),processingFeeRate(config)));
  }
  if(options.autoConfirmRequest){
   const saved=options.autoConfirmRequest;
   if(!pendingRequest||pendingRequest.details!==saved.details||pendingRequest.date!==date||pendingRequest.staff_id!==staff||Number(pendingRequest.start_minute)!==start||Number(pendingRequest.duration)!==duration)throw conflict('Booking details changed. Check your registration before paying.');
   const current=services.map(s=>(config.services||[]).find(v=>v.id===s.id));
   if(!current.length||current.some(s=>!s)||requiresBookingApproval(current))throw conflict('The business must approve this booking before you can pay.');
   const member=config.staff?.find(s=>s.id===staff),clock=easternClock();
   if(!member||!current.every(s=>member.services.includes(s.id))||current.reduce((n,s)=>n+s.duration,0)!==duration||!data.membershipCovered&&Math.round(current.reduce((n,s)=>n+Number(s.price),0)*100)!==Math.round(Number(data.price)*100))throw conflict('Service details changed. Contact the business before paying.');
   if(date<clock.date||date===clock.date&&start<=clock.minutes||start<config.open*60||start+duration+Number(buffer||0)>config.close*60)throw conflict('This booking time is no longer available. Choose another appointment.');
  }
  // Today's availability settings do not change when the selected past occurrence took place.
  if(!pastRosterId&&isBlocked(config,date,staff,start,duration+(Number(buffer)||0)))throw conflict('This date and time is blocked by the business. Choose another time.');
  const sessionId=data?.sessionId || null;
  let weeklyMember=null;
  if(data.membershipCovered===true){
   weeklyMember=await assertWeeklyMembershipBooking(client,{owner,memberNumber:data.memberNumber,date,weeklyOverride:options.weeklyOverride===true,excludeIds:[id,pendingId].filter(Boolean)});
   const member=(await client.query('SELECT m.billing_type,m.package_valid_days,m.carry_credit_out,m.carry_sessions_out,m.weekly_limit_override,m.credit_period_start,m.credit_period_end,m.paused_credit_until,m.status,m.sessions_included,m.sessions_used,m.paid_through,m.initial_paid_at,m.billing_start_override,p.weekly_sessions,p.credit_eligibility FROM customer_memberships m JOIN businesses b ON b.id=m.business_id JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id WHERE b.owner_id=$1 AND m.member_number=$2',[owner,data.memberNumber])).rows[0];
   const current=services.map(s=>(config.services||[]).find(v=>v.id===s.id)||s);
   const allowed=session?session.membershipCreditAllowed!==false:current.every(s=>s.membershipCreditAllowed!==false);
   if(!member||!membershipBookingActive(member,date)||!allowed||!membershipAllows(member.credit_eligibility,{serviceIds:services.map(s=>s.id),sessionId,seriesId:session?.seriesId}))throw conflict('Membership credits do not cover this booking anymore. Refresh and book with the current price.');
  }

  if(sessionId && (!session || session.id!==sessionId))
   throw conflict('This session was changed or removed. Ask the customer to select an available session.');
  if(!sessionId && session)throw conflict('This time is a group session. Refresh availability and select the session.');
  const existing=(await client.query(
   "SELECT start,duration,status,data,staff FROM appointments WHERE owner=$1 AND date=$2 AND status NOT IN ('Cancelled','No-show')",
   [owner,date])).rows;
  const bufferMinutes=Number(buffer)||0;
  const currentServices=services.map(s=>(config.services||[]).find(v=>v.id===s.id)||{...s,shareTeamSlots:false});
  if(teamSlotRemaining(existing,config.services||[],currentServices,staff,start,duration,bufferMinutes,session?.id)===0)
   throw conflict('The selected team member already has another appointment or has reached shared capacity at this time.');
  const taken=await client.query(
   "SELECT a.start,a.duration,a.data FROM slots sl JOIN appointments a ON a.id=sl.appointment WHERE sl.owner=$1 AND sl.date=$2 AND sl.staff=$3 AND sl.minute >= $4 AND sl.minute < $5",
   [owner,date,staff,start,start+duration+bufferMinutes]);
  if(taken.rows.some(x=>session?appointmentData(x).sessionId!==session.id:!sharedService(currentServices)||!sharedAppointmentService(x,config.services||[])))
   throw conflict('The selected team member is no longer available. Choose another time.');
  if(session){
   if(!pastRosterId&&(start+duration+bufferMinutes > config.close*60 || start < config.open*60))
    throw conflict('This session no longer fits the business opening hours.');
   if(sessionRemaining(session,existing)<=0)
    throw conflict(SESSION_FULL_MESSAGE);
  }else{
   if(sessionTimeRestricted(config,staff,services))throw conflict('Choose a scheduled session start time.');
   const clashes=sessionsForDate(config,date,staff).some(s=>
    overlaps(start,duration+bufferMinutes,s.start,s.duration+bufferMinutes));
   if(clashes)throw conflict('This time is reserved for a scheduled session.');
   if(!serviceCapacityOpen(existing,currentServices,start,duration))
    throw conflict('Service capacity has been reached. Choose another time or team member.');
  }
  await client.query(
   "INSERT INTO appointments(id,owner,date,staff,start,duration,data,status) VALUES($1,$2,$3,$4,$5,$6,$7,'Confirmed')",
   [id,owner,date,staff,start,duration,JSON.stringify(data)]);
  await recordWeeklyOverrideBooking(client,{member:weeklyMember,appointmentId:id,date});
  // Scheduled groups and opted-in overlapping services share the coach.
  // Exclusive appointments retain unique staff-minute slot locks.
  if(!session&&!sharedService(currentServices))for(let minute=start;minute<start+duration+bufferMinutes;minute+=15){
   await client.query('INSERT INTO slots(owner,date,staff,minute,appointment) VALUES($1,$2,$3,$4,$5)',
    [owner,date,staff,minute,id]);
  }
  let membershipUsage=null;
  if(options.applyPastMembership===true){
   const members=(await client.query('SELECT m.id,m.business_id FROM customer_memberships m JOIN businesses b ON b.id=m.business_id WHERE b.owner_id=$1 AND m.member_number=$2',[owner,data.memberNumber])).rows;
   if(members.length!==1)throw conflict('No unique membership was found for this client ID. Choose the membership in Membership/Packages, or uncheck Use 1 membership session to record the visit without a deduction.');
   const allowed=session?session.membershipCreditAllowed!==false:currentServices.every(s=>s.membershipCreditAllowed!==false);
   if(!allowed)throw conflict('This service or session does not accept membership credits.');
   membershipUsage=await applyPastMemberCredit(client,{owner,businessId:members[0].business_id,id:members[0].id,appointmentId:id,reason:data.pastSessionOverride.reason,attendance:'Checked in',deferWaiver:deferredWaiver,seriesId:session?.seriesId});
   const saved=(await client.query('SELECT data FROM appointments WHERE owner=$1 AND id=$2',[owner,id])).rows[0];
   Object.assign(data,appointmentData(saved));
  }
  if(deferredWaiver)await queueBookingWaiver(client,{owner,appointmentId:id,data,origin:options.ownerNotificationOrigin});
  if(pendingId)await client.query(
   "UPDATE booking_requests SET status='accepted',appointment_id=$1,reviewed_by=$2,reviewed_at=now() WHERE id=$3",
   [id,data.reviewedBy||'owner',pendingId]);
  const nextAllowance=weeklyMember?.billing_type!=='package'&&weeklyMember?.credit_period_end&&date>=new Date(weeklyMember.credit_period_end).toISOString().slice(0,10);
  const awaitingActivation=weeklyMember?.credit_period_start&&new Date(weeklyMember.credit_period_start)>new Date();
  if(sessionId&&data.membershipCovered===true&&!membershipUsage&&!nextAllowance&&!awaitingActivation){
   const charge=await debitAppointmentMembershipSession(client,{owner,memberNumber:data.memberNumber,appointmentId:id,status:'Confirmed',confirmedRosterAddition:true,weeklyOverride:options.weeklyOverride===true,ledgerId:sessionLedgerId()});
   if(!charge.deducted&&!charge.alreadyDeducted)throw conflict('No eligible membership session is available for this booking.');
  }
  if(pendingId&&options.notificationOrigin)await queueApprovedBooking(client,{bookingId:id,requestId:pendingId,origin:options.notificationOrigin});
  if(options.submissionOrigin&&!pendingId){const business=(await client.query('SELECT id FROM businesses WHERE owner_id=$1',[owner])).rows[0];if(business)await queueOwnerFormNotification(client,{businessId:business.id,sourceId:id,form:'booking',values:data,answers:data.customAnswers});}
  const receiptOrigin=options.teamNotificationOrigin||options.submissionOrigin;
  const bookingReceipt=receiptOrigin?await queueBookingReceipt(client,{owner,bookingId:id,date,start,duration,staff,data,origin:receiptOrigin,pending:false}):null;
  if(options.submissionOrigin&&Number(data.price)>0&&!data.membershipCovered)await queueApprovedBooking(client,{bookingId:id,requestId:null,origin:options.submissionOrigin});
  await client.query('COMMIT');
  return {id,duplicate:false,sessionId:session?.id||null,bookingReceipt,membershipUsage,waiverFollowup:data.waiverFollowup||null};
 }catch(e){
  await client.query('ROLLBACK');
  if(e.code==='23505')throw conflict('That time was booked by another customer. Choose another time.');
  throw e;
 }finally{client.release();}
}
