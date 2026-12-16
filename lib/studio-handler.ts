import {createRescheduleLink,rescheduleBookingRecord,rescheduleEligible} from '../server/client-reschedule.mjs';
import {bookingFee,processingFeeRate} from '../server/processing-fee.mjs';
import {deleteScheduleBooking,listScheduleRequests} from '../server/schedule-bookings.mjs';
import {memberSessionStatus} from '../server/member-session-status.mjs';
import {pastSessionOverride} from '../server/past-session-override.mjs';
import {stopRemovedTeamWorkspaces} from '../server/team-workspace-billing.mjs';
import {setSessionFullForOwner} from '../server/session-full.mjs';
import {teamIdentity} from '../server/team-portal.mjs';
import {canReviewWaivers,assertWaiverAuthority} from '../server/waiver-authority.mjs';
import {publicBookingServiceSummary} from '../server/public-booking-service.mjs';
import {awaitingMembershipRenewal,renewalBookingMessage,assertWeeklyMembershipBooking,membershipBookingActive} from '../server/membership-weekly.mjs';
import {acceptedWaiverVersions,WAIVER_VERSION,LEGACY_WAIVER_VERSION} from '../server/waiver-content.mjs';
import {archiveRemovedSessions,cleanRemovedBookableSessions} from '../server/remove-bookable-session.mjs';
import {servicePaymentOptions,validateServicePaymentOptions} from '../server/service-payment-options.mjs';
import {publicTeamMembers,publicSessionTeam,publicBookingStaff,sessionTeamDefaults,validateTeamBookingPolicy} from '../server/team-booking-policy.mjs';
import {bookingDiscount} from '../server/booking-discounts.mjs';
import {membershipAllows} from '../server/membership-eligibility.mjs';
import {ensureParticipationWaiver,assertBookingWaiver,publicWaiverDocument,validateCategoryWaiverSettings} from '../server/participation-waivers.mjs';
import {recordCashSale} from '../server/record-cash-sale.mjs';
import {queueBookingReceipt} from '../server/booking-receipts.mjs';
import {ensureMemberBookingIdentity} from '../server/shared-member-identity.mjs';
import {issueMemberId,memberRegistrationIdentity} from '../server/member-id-policy.mjs';
import {loadMembershipReportPayments,reportSaleEvents,reconcileStripeBookingReceipts} from '../server/report-payments.mjs';
import {visibleReportPayments} from '../server/report-reset.mjs';
import {validatePageContent} from '../server/page-content.mjs';
import {memberIdMembershipSummary} from '../server/member-id-summary.mjs';
import {registrationPaymentSummary} from '../server/registration-payment.mjs';
import {themeIsValid,resolveTheme} from '../server/themes.mjs';
import {validateBlockouts,isBlocked} from '../server/booking-blockouts.mjs';
import {registrationQuestions,customRegistrationFields,validateRegistrationQuestions,validateStandardRegistration,publicRegistrationSettings} from '../server/registration-questions.mjs';
import {randomInt,randomBytes} from 'node:crypto';
import {db} from './database';
import {getPool} from '../server/database.mjs';
import {changeAppointmentStatus} from '../server/appointment-membership-usage.mjs';
import {loadOwnerMemberRoster,decorateOwnerAppointments,ownerAppointmentMember,resolveOwnerBookingMember} from '../server/owner-appointment-members.mjs';
import {bookableTeamLimit} from '../server/team-seat-policy.mjs';
import {checkSubscriptionLimits,planEntitlements} from '../server/plan-entitlements.mjs';
import {appointmentData,overlaps,easternClock,bookingDateRange,computeDayAvailability,selectedSession,sessionsForDate,validateBookableSessions,validateExistingSessionReservations} from '../server/session-scheduling.mjs';
import {validateBookingFields,sanitizeBookingAnswers} from '../server/booking-custom-fields.mjs';
import {validateApprovalVisibleFields} from '../server/booking-approval-display.mjs';
import {requireOwner} from './auth';
import {tokenHash,validOrigin,trustedOrigin} from '../server/security.mjs';
import {notifyBookingRequest,sendNotificationChannel,deliveryProviderStatus,validEmail,validE164} from '../server/notification-delivery.mjs';
import {pushBookingRequest} from '../server/push-delivery.mjs';

import {paymentConfigured} from '../server/membership-payments.mjs';
import {defaultSettings,today} from './defaults';
import {validDuration,isCalendarUnit} from './service-terms';
import {validSlotCapacity,serviceCapacityOpen,confirmBooking} from '../server/booking-approvals.mjs';
import {sessionIsFull,SESSION_FULL_MESSAGE} from '../server/session-capacity.mjs';
import {requiresBookingApproval,approvalSettings,bookingRequestDetail} from '../server/booking-review.mjs';
import {hasUsableMembership} from '../server/member-badge-state.mjs';

const reply=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store'}});
async function context(req:Request,isPublic=false){const slug=isPublic?new URL(req.url).searchParams.get('slug'):null;const account=isPublic?(slug?await db().prepare("SELECT owner_id AS id FROM businesses WHERE slug=? AND status='active'").bind(slug).first<{id:string}>():await db().prepare("SELECT owner_id AS id FROM businesses WHERE slug='crawford' AND status='active'").first<{id:string}>()):null;const owner=isPublic?account?.id:await requireOwner(req);if(!owner)throw Error('This business is not configured yet.');if(!isPublic){const business=await db().prepare('SELECT status FROM businesses WHERE owner_id=?').bind(owner).first<{status:string}>();if(!business||business.status!=='active')throw Error('Business awaiting platform approval.');}const row=await db().prepare('SELECT data FROM settings WHERE owner=?').bind(owner).first<{data:string}>();return {owner,config:row?JSON.parse(row.data):structuredClone(defaultSettings)};}
export async function ownerGet(req:Request){
 try{
  const {owner,config}=await context(req);
  // Independent owner metadata is fetched alongside the roster and activity,
  // not serially after those queries finish. Response shape remains unchanged.
  const [a,e,roster,membershipPayments,businessDetails,scheduleRequests]=await Promise.all([
   db().prepare('SELECT * FROM appointments WHERE owner=? ORDER BY date,start').bind(owner).all(),
   db().prepare("SELECT * FROM events WHERE owner=? AND kind<>'membership_payment' ORDER BY created DESC").bind(owner).all(),
   loadOwnerMemberRoster(getPool(),owner),
   loadMembershipReportPayments(getPool(),owner),
   getPool().query("SELECT name,description,city,region,business_model,industry FROM businesses WHERE owner_id=$1 AND status='active'",[owner]),
   listScheduleRequests(getPool(),owner,config)
  ]);
  const visits=a.results.map((r:any)=>({...r,...JSON.parse(r.data)}));
  const activityEvents=e.results.map((r:any)=>({...r,...JSON.parse(r.data)}));
  const paidBookingFallback=await reconcileStripeBookingReceipts(getPool(),owner,activityEvents);
  return reply({
   canReviewWaivers:await canReviewWaivers(getPool(),req),config:{...config,city:businessDetails.rows[0]?.city??config.city,region:businessDetails.rows[0]?.region??config.region,servicesDescription:businessDetails.rows[0]?.description||'',industry:businessDetails.rows[0]?.industry,business_model:businessDetails.rows[0]?.business_model??config.business_model},reportBusinessName:businessDetails.rows[0]?.name,appointments:decorateOwnerAppointments(visits,roster),scheduleRequests,
   events:await visibleReportPayments(getPool(),owner,[...reportSaleEvents([...activityEvents,...paidBookingFallback],config.services),...membershipPayments])
  });
 }catch(e){
  return reply({error:(e as Error).message==='AUTH_REQUIRED'?'Please sign in.':'Business data is unavailable or this business is waiting for approval.'},(e as Error).message==='AUTH_REQUIRED'?401:503);
 }
}
export async function studioPost(req:Request,isPublic=false,isTeam=false){try{if(!validOrigin(req))return reply({error:'Invalid origin'},403);const raw=await req.text();if(raw.length>(isPublic?20000:120000))return reply({error:'Request too large.'},413);let b;try{b=JSON.parse(raw);}catch{return reply({error:'Invalid request.'},400);}if(!b||typeof b!=='object')return reply({error:'Invalid request.'},400);if(isPublic&&!['quote_booking_coupon','waiver_status','availability','book','calendar','session_calendar','verify_registration','registration_code_request','registration_email_lookup','registration_latest_status','request_reschedule_link'].includes(b.action))return reply({error:'Action not permitted.'},403);const team=isTeam?await teamIdentity(getPool(),req):null;if(team){if(!['availability','book'].includes(b.action))return reply({error:'Action not permitted.'},403);if(b.staff&&b.staff!==team.staff_id)return reply({error:'You can only book your own calendar.'},403);b.staff=team.staff_id;if(b.key){const prior=await getPool().query('SELECT staff FROM appointments WHERE owner=$1 AND id=$2',[team.owner_id,b.key]);if(prior.rows[0]&&prior.rows[0].staff!==team.staff_id)return reply({error:'Booking reference unavailable.'},403);}}const {owner,config}=team?{owner:team.owner_id,config:JSON.parse(team.config)}:await context(req,isPublic);if(isPublic){if(b.website)return reply({error:'Unable to process request.'},400);const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();if(!await takeLimit('public:'+owner+':'+tokenHash(ip),120))return reply({error:'Too many requests. Please try again in 15 minutes.'},429);if(b.action==='book'){if(b.policyAccepted!==true)return reply({error:'Please accept the booking policy.'},400);if(!await takeLimit('book:'+owner+':'+tokenHash(ip),12))return reply({error:'Booking limit reached. Please contact the business.'},429);if(typeof b.email==='string'&&!await takeLimit('email:'+owner+':'+tokenHash(b.email.trim().toLowerCase()),6))return reply({error:'Too many booking requests for this email. Please contact the business.'},429);}}const audit=(kind:string,data:any)=>db().prepare('INSERT OR IGNORE INTO events(id,owner,created,kind,data) VALUES(?,?,?,?,?)').bind(typeof b.key==='string'&&/^[0-9a-f-]{36}$/.test(b.key)?b.key:crypto.randomUUID(),owner,new Date().toISOString(),kind,JSON.stringify(data));
if(['quote_booking_coupon','calendar','availability','book'].includes(b.action)&&(!Array.isArray(b.services)||b.services.length!==1))throw Error('Choose one service per booking.');
if(b.action==='quote_booking_coupon'){
 if(!Array.isArray(b.services)||!b.services.length||b.services.length>10||new Set(b.services).size!==b.services.length)throw Error('Choose valid services.');
 const services=config.services.filter((s:any)=>b.services.includes(s.id)&&(!isPublic||s.hiddenFromClients!==true));if(services.length!==b.services.length)throw Error('Choose valid services.');
 const business=await db().prepare("SELECT id FROM businesses WHERE owner_id=? AND status='active'").bind(owner).first<{id:string}>();if(!business)throw Error('Business unavailable.');
 const base=await bookingDiscount(getPool(),{businessId:business.id,services,code:b.couponCode});const quote=bookingFee(base,processingFeeRate(config));return reply({originalCents:base.coupon?.originalCents??Math.round(base.price*100),totalCents:Math.round(quote.price*100),processingFeeCents:quote.processingFee?.feeCents||0,coupon:quote.coupon});
}
if(b.action==='waiver_status'){
 const first=String(b.firstName||'').trim(),last=String(b.lastName||'').trim(),dob=String(b.dateOfBirth||'');
 const number=String(b.memberNumber||'').trim().toUpperCase(),email=String(b.email||'').trim().toLowerCase();
 const validDob=/^\d{4}-\d{2}-\d{2}$/.test(dob)&&!Number.isNaN(Date.parse(dob))&&new Date(dob).toISOString().slice(0,10)===dob;
 if(!validEmail(email)||(dob&&!validDob)||first.length>100||last.length>100||
    (number?!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(number):(!first||!last||!validDob)))return reply({signed:false});
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('waiver-lookup:'+owner+':'+tokenHash(ip),30))return reply({error:'Too many waiver checks. Please try again later.'},429);
 const document=publicWaiverDocument(config);
 const signed=await getPool().query(
  `SELECT w.id FROM participation_waivers w
   JOIN businesses biz ON biz.id=w.business_id
   JOIN customer_booking_ids c ON c.id=w.customer_id AND c.business_id=biz.id
   WHERE biz.owner_id=$1 AND lower(trim(c.email))=$2
    AND (($3<>'' AND c.member_number=$3) OR ($3='' AND lower(trim(c.first_name||' '||c.last_name))=lower($4)))
    AND ($5::date IS NULL OR c.date_of_birth=$5)
    AND w.document_version=ANY($6::text[])
    AND ($7::text IS NULL OR w.document_hash=$7 AND w.document->>'category'=$8)
    AND w.deleted_at IS NULL LIMIT 1`,
  [owner,email,number,(first+' '+last).replace(/\s+/g,' '),dob||null,acceptedWaiverVersions(config),
   config.categoryWaiver?.enabled===true?document.hash:null,('category' in document?document.category:null)]);
 return reply({signed:!!signed.rows[0]});
}
if(b.action==='waiver_records'){
 if(isPublic)return reply({error:'Not permitted.'},403);
 const records=await getPool().query('SELECT w.* FROM participation_waivers w JOIN businesses biz ON biz.id=w.business_id WHERE biz.owner_id=$1 AND (w.deleted_at IS NOT NULL)=$2 ORDER BY w.signed_at DESC LIMIT 2000',[owner,b.deleted===true]);
 return reply({waivers:records.rows});
}
if(b.action==='delete_archived_occurrence'){
 if(isPublic||isTeam)return reply({error:'Action not permitted.'},403);
 const client=await getPool().connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
  const row=(await client.query('SELECT data FROM settings WHERE owner=$1 FOR UPDATE',[owner])).rows[0];
  const saved=JSON.parse(row.data);
  saved.archivedOccurrences=(saved.archivedOccurrences||[]).filter((s:any)=>s.id!==b.sessionId||s.date!==b.date);
  await client.query('UPDATE settings SET data=$1 WHERE owner=$2',[JSON.stringify(saved),owner]);
  await client.query('COMMIT');
  return reply({ok:true});
 }catch(error){await client.query('ROLLBACK');throw error;}finally{client.release();}
}
if(b.action==='session_full'){
 if(isPublic||isTeam)return reply({error:'Action not permitted.'},403);
 return reply(await setSessionFullForOwner({owner,input:b}));
}
if(b.action==='settings'){const c=cleanRemovedBookableSessions(config,b.config);
 validateCategoryWaiverSettings(c);
 if(c?.waiverLegalReview!=null){const review=c.waiverLegalReview;
  if(typeof review!=='object'||![WAIVER_VERSION,LEGACY_WAIVER_VERSION,'participation-2'].includes(review.version)||typeof review.reference!=='string'||review.reference.length>200||typeof review.reviewedAt!=='string'||review.reviewedAt&&!/^\d{4}-\d{2}-\d{2}$/.test(review.reviewedAt)||review.reviewedAt>new Date().toISOString().slice(0,10))throw Error('Enter a valid current waiver legal-review reference and date.');
 }

 if(c?.theme!==undefined&&c.theme!==null){if(!themeIsValid(c.theme))throw Error('Choose valid theme colors and fonts.');c.theme=resolveTheme(c.theme);}
 validateBookingFields(c?.bookingCustomFields||[],c?.bookingPushFields||['customerName','services','date']);
 validateRegistrationQuestions(c);
 validateBlockouts(c);
 validatePageContent(c);
 validateApprovalVisibleFields(c);
 for(const field of ['bookingEyebrow','bookingHeadline','bookingDescription','bookingPolicyTitle','bookingPaymentNote','bookingMembershipTitle','bookingMembershipDescription','bookingMembershipButton','bookingOwnerLoginLabel']){
  if(c?.[field]!==undefined&&(typeof c[field]!=='string'||c[field].length>300))throw Error('Booking page text must be at most 300 characters.');
 }
 if(c?.bookingInterval!==undefined&&![5,10,15,20,30,60].includes(c.bookingInterval))throw Error('Choose a valid booking interval.');
 if(c?.bookingShowMembership!==undefined&&typeof c.bookingShowMembership!=='boolean')throw Error('Invalid membership visibility setting.');
 if(!c||!Array.isArray(c.staff)||!Array.isArray(c.services)||c.staff.length>100||c.services.length>150)throw Error('Check team and service catalog.');
 // Team capacity is enforced inside the same advisory-locked transaction as
 // subscription entitlements and admin-approved per-business extra seats.
 if(new Set(c.staff.map((p:any)=>p.id)).size!==c.staff.length||new Set(c.services.map((p:any)=>p.id)).size!==c.services.length)throw Error('Duplicate service or team IDs.');
 if(!c.staff.every((p:any)=>typeof p.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=100&&typeof p.role==='string'&&p.role.length<=100&&Array.isArray(p.services)&&p.services.every((id:any)=>c.services.some((v:any)=>v.id===id))))throw Error('Check team members and assigned services.');
 if(!c.services.every((p:any)=>typeof p.id==='string'&&/^[a-zA-Z0-9_-]{1,80}$/.test(p.id)&&typeof p.name==='string'&&p.name.trim()&&p.name.length<=100&&typeof p.category==='string'&&p.category.trim()&&p.category.length<=60))throw Error('Check service types and names.');
 for(const id of (Array.isArray(config.staff)?config.staff:[]).filter((p:any)=>!c.staff.some((q:any)=>q.id===p.id)).map((p:any)=>p.id)){const pending=await db().prepare("SELECT 1 FROM appointments WHERE owner=? AND staff=? AND date>=? AND status NOT IN ('Cancelled','No-show','Completed') LIMIT 1").bind(owner,id,today()).first();if(pending)throw Error('Cancel or complete future bookings before removing this team member.');}
if((c.city!==undefined&&(typeof c.city!=='string'||c.city.length>80))||(c.region!==undefined&&(typeof c.region!=='string'||c.region.length>80))||(typeof c.address!=='string'||c.address.length>350||/[<>\u0000-\u001f]/.test(c.address)))throw Error('Check business address and location.');
if(!c?.name?.trim()||c.name.length>100||!Array.isArray(c.services)||!Array.isArray(c.staff)||!Number.isInteger(c.open)||!Number.isInteger(c.close)||c.open<0||c.close>24||c.open>=c.close||!Number.isInteger(c.buffer)||c.buffer<0||c.buffer>60||c.buffer%15!==0||!Number.isFinite(c.tax)||c.tax<0||c.tax>20)throw Error('Check business name, whole-hour opening times, 15-minute buffer and tax.');if(!c.staff.every((m:any)=>(m.notificationEmail===undefined||m.notificationEmail===''||validEmail(m.notificationEmail))&&(m.notificationPhone===undefined||m.notificationPhone===''||validE164(m.notificationPhone))))throw Error('Team notification contacts require valid email and phone in +1XXXXXXXXXX format.');
 if(c.bookingNotifyOwnerEmail!==undefined&&c.bookingNotifyOwnerEmail!==''&&!validEmail(c.bookingNotifyOwnerEmail))throw Error('Enter a valid owner notification email.');
 if(c.bookingNotifyOwnerPhone!==undefined&&c.bookingNotifyOwnerPhone!==''&&!validE164(c.bookingNotifyOwnerPhone))throw Error('Owner SMS phone must include country code (example: +18135550123).');
 if((c.bookingNotifyEmail!==undefined&&typeof c.bookingNotifyEmail!=='boolean')||(c.bookingNotifySms!==undefined&&typeof c.bookingNotifySms!=='boolean'))throw Error('Invalid notification channels.');
 if(c.processingFeeEnabled!==undefined&&typeof c.processingFeeEnabled!=='boolean'||c.processingFeeBps!==undefined&&(!Number.isInteger(c.processingFeeBps)||c.processingFeeBps<0||c.processingFeeBps>10000)||c.processingFeeEnabled===true&&processingFeeRate(c)===0)throw Error('Enter a processing fee between 0.01% and 100%.');
 if(c.dailyPaymentReminders!==undefined&&typeof c.dailyPaymentReminders!=='boolean')throw Error('Invalid daily payment reminder setting.');
 if(c.bookingApprovalEnabled&&(c.bookingNotifyEmail===true||c.bookingNotifySms===true)){
  const reviewer=c.bookingApprovalReviewer||'owner',member=c.staff.find((m:any)=>m.id===reviewer);
  const recipient=reviewer==='owner'?{email:c.bookingNotifyOwnerEmail||((await db().prepare('SELECT email FROM users WHERE id=?').bind(owner).first<{email:string}>())?.email||''),phone:c.bookingNotifyOwnerPhone||''}:member?{email:member.notificationEmail||'',phone:member.notificationPhone||''}:{email:'',phone:''};
  if(c.bookingNotifyEmail===true&&!validEmail(recipient.email))throw Error('Add a valid email for the selected booking reviewer.');
  if(c.bookingNotifySms===true&&!validE164(recipient.phone))throw Error('Add a phone in +1XXXXXXXXXX format for the selected booking reviewer.');
 }
 if(c.bookingApprovalEnabled!==undefined&&typeof c.bookingApprovalEnabled!=='boolean')throw Error('Invalid booking approval toggle.');
 if(c.bookingApprovalReviewer!==undefined&&c.bookingApprovalReviewer!=='owner'&&!c.staff.some((s:any)=>s.id===c.bookingApprovalReviewer))throw Error('Choose the owner or an existing team member to review requests.');
 if(c.services.some((service:any)=>service.requiresApproval!==undefined&&typeof service.requiresApproval!=='boolean'))throw Error('Service approval preference must be a checkbox value.');
 if(c.services.some((service:any)=>service.hiddenFromClients!==undefined&&typeof service.hiddenFromClients!=='boolean'))throw Error('Service visibility must be a checkbox value.');
 if(c.services.some((service:any)=>service.scheduledSessionsOnly!==undefined&&typeof service.scheduledSessionsOnly!=='boolean'))throw Error('Choose a valid scheduled dates setting.');
 if(c.services.some((service:any)=>service.requiresWaiver!==undefined&&typeof service.requiresWaiver!=='boolean'))throw Error('Service waiver preference must be a checkbox value.');
 validateTeamBookingPolicy(c);
 validateServicePaymentOptions(c);
 if(c.servicesDescription!==undefined&&(typeof c.servicesDescription!=='string'||!c.servicesDescription.trim()||c.servicesDescription.trim().length>600))throw Error('Describe your services in 1–600 characters.');
 validateBookableSessions(c);
for(const s of c.services){if(!validSlotCapacity(s.maxSlots??1))throw Error('Service slots must be between 1 and 20.');if(s.shareTeamSlots!==undefined&&typeof s.shareTeamSlots!=='boolean')throw Error('Choose a valid team slot sharing option.');}
 for(const s of c.services)if(!s.name||s.price<0||!Number.isFinite(s.price)||!validDuration(s))throw Error('Enter a valid service duration (minutes, hours, days, weeks, months or years); prices cannot be negative.');const pool=getPool(),client=await pool.connect();
try{
 await client.query('BEGIN');
 await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
 const persisted=(await client.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0];
 const oldConfig=persisted?JSON.parse(persisted.data):config;
 const productCount=Number((await client.query('SELECT count(*)::int AS count FROM business_products WHERE business_id=(SELECT id FROM businesses WHERE owner_id=$1) AND archived=false',[owner])).rows[0].count);
 if(Number(c.teamSessionRevision||0)!==Number(oldConfig.teamSessionRevision||0))throw Error('Team sessions changed while these settings were open. Refresh the owner dashboard before saving.');
 c.archivedOccurrences=archiveRemovedSessions(oldConfig,c);
 c.fullSessionIds=cleanRemovedBookableSessions(oldConfig,{...c,fullSessionIds:oldConfig.fullSessionIds||[]}).fullSessionIds||[]; // Only the immediate owner calendar action changes session closure.
 c.teamTimeOff=oldConfig.teamTimeOff||[]; // Calendar-managed time off cannot be overwritten by stale settings drafts.
 for(const block of c.teamTimeOff){for(let d=Date.parse(block.from);d<=Date.parse(block.to);d+=86400000){const date=new Date(d).toISOString().slice(0,10);if(sessionsForDate(c,date,block.staff).some((s:any)=>overlaps(block.start,block.end-block.start,s.start,s.duration+(c.buffer||0))))throw Error('A session overlaps saved team time off. Edit the block or choose another session time.');}}
 await assertWaiverAuthority(client,req,oldConfig,c);
 const planRow=(await client.query(
  "SELECT s.plan_code,s.status,(SELECT COUNT(*)::int FROM business_team_seat_requests r WHERE r.business_id=b.id AND r.status='approved') AS approved_seats FROM businesses b LEFT JOIN business_subscriptions s ON s.business_id=b.id WHERE b.owner_id=$1",
  [owner])).rows[0];
 const overrideResult=await client.query("SELECT limits FROM business_entitlement_overrides WHERE business_id=(SELECT id FROM businesses WHERE owner_id=$1)",[owner]);
 const individualLimits=overrideResult.rows[0]?.limits||{};
 const effectiveCap=Number.isInteger(individualLimits.bookableStaff)?individualLimits.bookableStaff:bookableTeamLimit(planRow?.plan_code,planRow?.status,planRow?.approved_seats||0);
 // Enforce paid-tier benefits on the server, using the subscription DB row,
 // never a client-submitted plan label. Existing items remain editable on downgrade.
 if(Object.keys(individualLimits).length){
  const base=planEntitlements(planRow?.plan_code,planRow?.status);
  for(const [field,key] of [['services','services'],['bookingCustomFields','bookingFields'],['bookableSessions','sessionSeries']] as const){
   const limit=Number.isInteger(individualLimits[key])?individualLimits[key]:base.limits[key];
   const oldIds=new Set((oldConfig[field]||[]).map((x:any)=>x.id));
   const newRows=c[field]||[];
   if(newRows.length+(key==='services'?productCount:0)>limit&&newRows.some((x:any)=>!oldIds.has(x.id)))throw Error('Individual business allowance exceeded for '+key+'. Services and products share the catalog allowance.');
  }
 }else checkSubscriptionLimits(planRow,oldConfig,c,productCount);
 const oldTeam=Array.isArray(oldConfig.staff)?oldConfig.staff:[];
 if(c.staff.length>effectiveCap&&c.staff.some((member:any)=>!oldTeam.some((previous:any)=>previous.id===member.id)))
  throw Error('Team member limit reached. Submit an ad hoc extra team member request in Settings → Team members and wait for platform administrator approval.');
 const reservationRows=(await client.query(
  "SELECT date,staff,start,duration,data,status FROM appointments WHERE owner=$1 AND status NOT IN ('Cancelled','No-show') AND data LIKE '%sessionId%'",
  [owner])).rows;
 validateExistingSessionReservations(oldConfig,c,reservationRows);

 const existingSchedules=(await client.query(
  "SELECT id,date,staff,start,duration,status,data FROM appointments WHERE owner=$1 AND status NOT IN ('Cancelled','No-show')",
  [owner])).rows;
 // Any generated occurrence must not overlap an existing ordinary booking or
 // a different booked group session. Reservations on edited series are already
 // protected by validateExistingSessionReservations.
 const cache=new Map();
 for(const a of existingSchedules){
  const key=a.date+'|'+a.staff;
  if(!cache.has(key))cache.set(key,sessionsForDate(c,a.date,a.staff));
  const ownSessionId=appointmentData(a).sessionId;
  if(cache.get(key).some((session:any)=>
    ownSessionId!==session.id&&overlaps(
      session.start,session.duration+c.buffer,
      Number(a.start),Number(a.duration)+c.buffer)))
    throw Error('A scheduled or recurring session overlaps an existing confirmed appointment for the selected team member.');
 }
 if(JSON.stringify(oldConfig.categoryWaiver||null)!==JSON.stringify(c.categoryWaiver||null))await client.query('INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,$4,$5)',[crypto.randomUUID(),owner,new Date().toISOString(),'category_waiver_review',JSON.stringify({category:c.categoryWaiver?.category,enabled:c.categoryWaiver?.enabled,review:c.categoryWaiver?.review||null})]);
 if(JSON.stringify(oldConfig.waiverLegalReview||null)!==JSON.stringify(c.waiverLegalReview||null))await client.query('INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,$4,$5)',[crypto.randomUUID(),owner,new Date().toISOString(),'waiver_legal_review',JSON.stringify({review:c.waiverLegalReview||null})]);
 await stopRemovedTeamWorkspaces(client,owner,oldTeam,c.staff);
 await client.query('INSERT INTO settings(owner,data) VALUES($1,$2) ON CONFLICT(owner) DO UPDATE SET data=excluded.data',[owner,JSON.stringify(c)]);
 await client.query('UPDATE businesses SET name=$1,city=COALESCE($2,city),region=COALESCE($3,region),description=COALESCE($8,description),business_model=COALESCE($5,business_model),brand_primary=COALESCE($6,brand_primary),brand_background=COALESCE($7,brand_background),updated_at=now() WHERE owner_id=$4',
  [c.name,typeof c.city==='string'?c.city:null,typeof c.region==='string'?c.region:null,owner,typeof c.business_model==='string'?c.business_model:null,c.theme?.colors?.button||null,c.theme?.colors?.page||null,typeof c.servicesDescription==='string'?c.servicesDescription.trim():null]);
 await client.query('INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,$4,$5) ON CONFLICT DO NOTHING',
  [crypto.randomUUID(),owner,new Date().toISOString(),'settings','{}']);
 await client.query('COMMIT');
} catch(error){await client.query('ROLLBACK');throw error;} finally {client.release();}
return reply({ok:true});}
if(b.action==='registration_code_request'){
 const email=String(b.email||'').trim().toLowerCase();
 if(!validEmail(email))return reply({error:'Enter a valid email address.'},400);
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('registration-code-ip:'+owner+':'+tokenHash(ip),8)||!await takeLimit('registration-code-email:'+owner+':'+tokenHash(email),3))return reply({error:'Too many requests. Try again later.'},429);
 if(!deliveryProviderStatus().emailConfigured)return reply({error:'Email verification is currently unavailable. Please contact the business.'},503);
 const code=String(randomInt(0,1000000)).padStart(6,'0'),hash=tokenHash(owner+':'+email+':'+code);
 const sent=await sendNotificationChannel('email',email,{subject:'Registration verification code — '+config.name,text:'Your '+config.name+' registration verification code is '+code+'. It expires in 10 minutes. If you did not request this, ignore this message.'},undefined,undefined,{ownerId:owner,clientEmail:true});
 if(sent.status!=='submitted')return reply({error:'Unable to send verification email. Please try again later.'},503);
 await db().prepare("INSERT INTO registration_email_codes(owner_id,email_hash,code_hash,expires_at,attempts) VALUES(?,?,?,NOW()+INTERVAL '10 minutes',0) ON CONFLICT(owner_id,email_hash) DO UPDATE SET code_hash=EXCLUDED.code_hash,expires_at=EXCLUDED.expires_at,attempts=0").bind(owner,tokenHash(email),hash).first();
 return reply({ok:true,message:'If this email can receive messages, a verification code has been sent.'});
}
if(b.action==='registration_email_lookup'){
 const email=String(b.email||'').trim().toLowerCase(),code=String(b.code||'').trim();
 if(!validEmail(email)||!/^[0-9]{6}$/.test(code))return reply({error:'Enter your email and six-digit code.'},400);
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('registration-lookup:'+owner+':'+tokenHash(ip),20))return reply({error:'Too many attempts. Try again later.'},429);
 const row=await db().prepare("SELECT code_hash,attempts FROM registration_email_codes WHERE owner_id=? AND email_hash=? AND expires_at>NOW()").bind(owner,tokenHash(email)).first<any>();
 if(!row||row.attempts>=5||row.code_hash!==tokenHash(owner+':'+email+':'+code)){
  await db().prepare("UPDATE registration_email_codes SET attempts=attempts+1 WHERE owner_id=? AND email_hash=?").bind(owner,tokenHash(email)).first();
  return reply({error:'Invalid or expired verification code.'},403);
 }
 await db().prepare('DELETE FROM registration_email_codes WHERE owner_id=? AND email_hash=?').bind(owner,tokenHash(email)).first();
 const requests=(await db().prepare('SELECT id,status,date,start_minute,details,appointment_id FROM booking_requests WHERE owner_id=? ORDER BY created_at DESC LIMIT 500').bind(owner).all()).results as any[];
 const appointments=(await db().prepare('SELECT id,status,date,start,data FROM appointments WHERE owner=? ORDER BY date DESC LIMIT 500').bind(owner).all()).results as any[];
 const matches:any[]=[],seen=new Set<string>();
 for(const r of requests){
  let d:any={};try{d=JSON.parse(r.details||'{}');}catch{}
  if(String(d.customerEmail||d.email||'').trim().toLowerCase()!==email)continue;
  const a=appointments.find(x=>x.id===r.appointment_id);
  matches.push({reference:r.id,date:a?.date||r.date,start:a?.start??r.start_minute,status:a?.status||({pending:'Awaiting approval',approved:'Confirmed',declined:'Declined',cancelled:'Cancelled'} as any)[r.status]||r.status,service:Array.isArray(d.services)?d.services.join(', '):'Session'});
  if(a)seen.add(a.id);
 }
 for(const a of appointments){
  if(seen.has(a.id))continue;
  let d:any={};try{d=JSON.parse(a.data||'{}');}catch{}
  if(String(d.email||d.customerEmail||'').trim().toLowerCase()!==email)continue;
  matches.push({reference:a.id,date:a.date,start:a.start,status:a.status,service:Array.isArray(d.services)?d.services.join(', '):'Session'});
 }
 return reply({ok:true,registrations:matches.slice(0,100)});
}
if(b.action==='request_reschedule_link'){
 const memberNumber=String(b.memberNumber||'').trim().toUpperCase(),bookingId=String(b.bookingId||'').trim();
 if(!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(memberNumber)||!/^[a-zA-Z0-9_-]{1,100}$/.test(bookingId))throw Error('Check your client ID and select an upcoming session.');
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('reschedule-ip:'+owner+':'+tokenHash(ip),6)||!await takeLimit('reschedule-booking:'+owner+':'+tokenHash(bookingId),3))
  return reply({error:'Too many requests. Try again later.'},429);
 const pool=getPool();
 const row=await rescheduleBookingRecord(pool,{owner,bookingId});
 const message='If this appointment is eligible, a private reschedule link will be sent to the email on the booking.';
 if(!row||!rescheduleEligible(row)||String(row.data.memberNumber||'').toUpperCase()!==memberNumber)return reply({ok:true,message});
 const email=String(row.data.email||row.data.customerEmail||'').trim();
 if(!validEmail(email))return reply({error:'No email is on file for this booking. Contact the business to reschedule.'},400);
 const business=(await pool.query("SELECT id,name,slug FROM businesses WHERE owner_id=$1 AND status='active'",[owner])).rows[0];
 if(!business)throw Error('Business is unavailable.');
 const link=await createRescheduleLink(pool,{owner,bookingId,slug:business.slug,origin:trustedOrigin(req)});
 const sent=await sendNotificationChannel('email',email,{subject:'Reschedule your appointment — '+business.name,
  text:'Use this private link to pick a new time: '+link,
  actions:[{label:'Reschedule appointment',url:link}]},undefined,undefined,{businessId:business.id,kind:'transactional-client'});
 if(sent.status!=='submitted')return reply({error:'Unable to send the reschedule email. Try again or contact the business.'},503);
 return reply({ok:true,message});
}
if(b.action==='registration_latest_status'){
 const memberNumber=String(b.memberNumber||'').trim().toUpperCase();
 if(!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(memberNumber))return reply({error:'Enter your client membership ID.'},400);
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('latest-status-ip:'+owner+':'+tokenHash(ip),8)||!await takeLimit('latest-status-member:'+owner+':'+tokenHash(memberNumber),8))return reply({error:'Too many searches. Try again later.'},429);
 if(b.historyOnly===true){
  const {past}=await memberSessionStatus(getPool(),owner,memberNumber,config,new Date(),{allPast:true});
  return reply({ok:true,history:past});
 }
 const sessions=await memberSessionStatus(getPool(),owner,memberNumber,config);
 if(b.membershipOnly===true)return reply({ok:true,sessions,membership:await memberIdMembershipSummary(getPool(),owner,memberNumber)});
 const requests=(await db().prepare('SELECT status,date,details,appointment_id FROM booking_requests WHERE owner_id=? ORDER BY created_at DESC LIMIT 500').bind(owner).all()).results as any[];
 const appointments=(await db().prepare('SELECT id,status,date,data FROM appointments WHERE owner=? ORDER BY date DESC LIMIT 500').bind(owner).all()).results as any[];
 const match=(d:any)=>String(d.memberNumber||'').trim().toUpperCase()===memberNumber;
 const results:{date:string;status:string;service:string;serviceType:string;appointmentId?:string}[]=[];
 for(const r of requests){
  let d:any={};try{d=JSON.parse(r.details||'{}');}catch{}
  if(!match(d))continue;
  const a=appointments.find(x=>x.id===r.appointment_id);
  results.push({...publicBookingServiceSummary(a?.data||d,config),date:a?.date||r.date,status:a?.status||({pending:'Awaiting approval',approved:'Confirmed',accepted:'Confirmed',declined:'Declined',cancelled:'Cancelled'} as Record<string,string>)[r.status]||r.status,appointmentId:a?.id});
 }
 for(const a of appointments){
  let d:any={};try{d=JSON.parse(a.data||'{}');}catch{}
  if(!match(d))continue;
  if(!results.some(x=>x.appointmentId===a.id))results.push({...publicBookingServiceSummary(d,config),date:a.date,status:a.status,appointmentId:a.id});
 }
 results.sort((a,b)=>b.date.localeCompare(a.date));
 const membership=await memberIdMembershipSummary(getPool(),owner,memberNumber);
 const latest=results[0];
 const payment=latest?(latest.appointmentId?await registrationPaymentSummary(getPool(),owner,latest.appointmentId):{state:latest.status==='Awaiting approval'?'awaiting_approval':'unavailable'}):null;
 return reply({ok:true,sessions,latest:latest?{date:latest.date,status:latest.status,service:latest.service,serviceType:latest.serviceType}:null,membership,payment});
}
if(b.action==='verify_registration'){
 const reference=String(b.reference||'').trim(),email=String(b.email||'').trim().toLowerCase();
 if(!/^[0-9a-f]{8}-[0-9a-f-]{27,36}$/i.test(reference)||!validEmail(email))return reply({error:'Enter a valid booking reference and email address.'},400);
 const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim();
 if(!await takeLimit('verify:'+owner+':'+tokenHash(ip),12))return reply({error:'Too many verification attempts. Try again later.'},429);
 const request=await db().prepare('SELECT status,date,staff_id,start_minute,details,appointment_id FROM booking_requests WHERE owner_id=? AND id=?').bind(owner,reference).first<any>();
 const appointment=await db().prepare('SELECT id,status,date,staff,start,data FROM appointments WHERE owner=? AND id=?').bind(owner,reference).first<any>();
 let record=appointment,details:any={};
 if(request){
  try{details=JSON.parse(request.details||'{}');}catch{}
  if(!record&&request.appointment_id)record=await db().prepare('SELECT id,status,date,staff,start,data FROM appointments WHERE owner=? AND id=?').bind(owner,request.appointment_id).first<any>();
 }
 if(record){try{const d=JSON.parse(record.data||'{}');if(!request)details=d;}catch{}}
 if(!details.email||String(details.email).trim().toLowerCase()!==email)return reply({error:'No matching registration was found. Check the reference and email.'},404);
 const status=record?String(record.status):request?.status==='approved'?'Confirmed':request?.status==='declined'?'Declined':request?.status==='cancelled'?'Cancelled':'Awaiting approval';
 const date=record?.date||request?.date,start=record?.start??request?.start_minute,staff=record?.staff||request?.staff_id;
 return reply({ok:true,status,date,start,staff,service:Array.isArray(details.services)?details.services.join(', '):'Session',reference});
}
if(b.action==='session_calendar'){
 const dates=bookingDateRange(b.date,b.view);
 const clock=easternClock();
 const lastFuture=new Date(Date.now()+366*86400000).toISOString().slice(0,10);
 const appointments=(await db().prepare("SELECT id,date,staff,start,duration,status,data FROM appointments WHERE owner=? AND date>=? AND date<=? AND status NOT IN ('Cancelled','No-show')").bind(owner,dates[0],dates[dates.length-1]).all()).results as any[];
 const reservations=(await db().prepare('SELECT date,staff,minute,appointment FROM slots WHERE owner=? AND date>=? AND date<=?').bind(owner,dates[0],dates[dates.length-1]).all()).results as any[];
 return reply({timezone:'America/New_York',days:dates.map((date:string)=>{
  if(date<clock.date||date>lastFuture)return {date,sessions:[]};
  const appointmentsForDay=appointments.filter(a=>a.date===date);
  const availabilityByHostAndService=new Map<string,ReturnType<typeof computeDayAvailability>>();
  const entries=sessionsForDate(config,date,undefined).flatMap((session:any)=>{
   const service=config.services.find((item:any)=>item.id===session.service&&item.hiddenFromClients!==true);
   const qualified=config.staff.some((item:any)=>item.id===session.staff&&item.services.includes(session.service));
   if(!service||!qualified||date===clock.date&&session.start<=clock.minutes||isBlocked(config,date,session.staff,session.start,session.duration+(config.buffer||0)))return [];
   const key=JSON.stringify([session.staff,session.service]);
   let available=availabilityByHostAndService.get(key);
   if(!available){
    available=computeDayAvailability({config,date,staff:session.staff,services:[service],appointments:appointmentsForDay,
     reservedSlots:reservations.filter(slot=>slot.date===date&&slot.staff===session.staff),today:clock.date,nowMinutes:clock.minutes,capacityOpen:serviceCapacityOpen});
    availabilityByHostAndService.set(key,available);
   }
   const remaining=available.sessions.find(row=>row.id===session.id)?.remaining??0;
   return [{id:session.id,start:session.start,service:session.service,...publicSessionTeam(config,session),name:service.name,capacity:session.capacity,remaining,duration:session.duration}];
  }).sort((a,b)=>a.start-b.start);
  return {date,sessions:entries};
 })});
}
if(b.action==='calendar'){
 if(isPublic)b.staff=publicBookingStaff(config,b);
 if(!Array.isArray(b.services)||b.services.length===0||b.services.length>10||!b.services.every((id:unknown)=>typeof id==='string'))
  throw Error('Choose services for the calendar.');
 const services=config.services.filter((s:any)=>b.services.includes(s.id)&&(!isPublic||s.hiddenFromClients!==true));
 if(services.length!==b.services.length||!services.every((s:any)=>isCalendarUnit(s.durationUnit||'minutes')))
  throw Error('Choose valid appointment services.');
 const staff=config.staff.find((x:any)=>x.id===b.staff);
 if(!staff||!services.every((s:any)=>staff.services.includes(s.id)))throw Error('Choose a qualified team member.');
 const days=bookingDateRange(b.date,b.view);
 const appointments=(await db().prepare(
  "SELECT id,date,staff,start,duration,status,data FROM appointments WHERE owner=? AND date>=? AND date<=? AND status NOT IN ('Cancelled','No-show')"
 ).bind(owner,days[0],days[days.length-1]).all()).results as any[];
 const reservations=(await db().prepare(
  "SELECT date,minute,appointment FROM slots WHERE owner=? AND staff=? AND date>=? AND date<=?"
 ).bind(owner,b.staff,days[0],days[days.length-1]).all()).results as any[];
 const clock=easternClock();
 const now=clock.minutes,current=clock.date;
 const lastFuture=new Date(Date.now()+366*86400000).toISOString().slice(0,10);
 return reply({timezone:'America/New_York',days:days.map((date:string)=>{
  if(date<current||date>lastFuture)return {date,available:0,sessions:[]};
  const result=computeDayAvailability({config,date,staff:b.staff,services,
   appointments:appointments.filter((a:any)=>a.date===date),
   reservedSlots:reservations.filter((x:any)=>x.date===date),
   today:current,nowMinutes:now,capacityOpen:serviceCapacityOpen});
  return {date,available:result.slots.length,sessions:result.sessions};
 })});
}
async function customerAccess(bookingId:string){const token=randomBytes(32).toString('hex');await getPool().query("INSERT INTO customer_booking_access(token_hash,owner_id,booking_id) VALUES($1,$2,$3)",[tokenHash(token),owner,bookingId]);return token;}
if(b.action==='availability'||b.action==='book'){const pastOverride=pastSessionOverride({...b,duration:Array.isArray(b.services)?config.services.filter((s:any)=>b.services.includes(s.id)).reduce((n:number,s:any)=>n+s.duration,0):0},{isPublic,isTeam});if(isPublic)b.staff=publicBookingStaff(config,b);if(!Array.isArray(b.services)||b.services.length>10||!b.services.every((id:unknown)=>typeof id==='string'))throw Error('Choose valid services.');const services=config.services.filter((s:any)=>b.services.includes(s.id)&&(!isPublic||s.hiddenFromClients!==true));if(!services.length||services.length!==b.services.length)throw Error('Choose valid services.');if(!services.every((s:any)=>isCalendarUnit(s.durationUnit||'minutes')&&Number.isInteger(s.duration)&&s.duration>=15&&s.duration<=480))throw Error('Term services are tracked as enrollments, not scheduled as same-day appointments. Contact the business to enroll.');if(isPublic&&b.action==='book'&&b.paymentChoice!==undefined&&(!['online','onsite'].includes(b.paymentChoice)||!servicePaymentOptions(services)[b.paymentChoice==='online'?'online':'onsite']))throw Error('Choose a payment option offered by all selected services.');const staff=config.staff.find((s:any)=>s.id===b.staff);if(!staff||!services.every((s:any)=>staff.services.includes(s.id)))throw Error('Choose a qualified team member.');if(!/^\d{4}-\d{2}-\d{2}$/.test(b.date)||new Date(b.date+'T12:00:00Z').toISOString().slice(0,10)!==b.date||(!pastOverride&&b.date<today())||b.date>new Date(Date.now()+366*86400000).toISOString().slice(0,10))throw Error('Choose a date in the next year.');const duration=services.reduce((a:number,s:any)=>a+s.duration,0);
if(b.nextPeriod===true)throw Error('Refresh the booking form. Use the player card to carry an unused credit forward.');
if(b.applyPastMembership===true&&(!pastOverride||!String(b.memberNumber||'').trim()))throw Error('Past membership deduction requires an owner past booking and Membership / Client ID.');
const occupied=(await db().prepare('SELECT minute,appointment FROM slots WHERE owner=? AND date=? AND staff=?')
 .bind(owner,b.date,b.staff).all()).results;
const sameDay=(await db().prepare(
 "SELECT id,staff,start,duration,status,data FROM appointments WHERE owner=? AND date=? AND status NOT IN ('Cancelled','No-show')"
).bind(owner,b.date).all()).results as any[];
const clock=easternClock();
const availability=computeDayAvailability({config,date:b.date,staff:b.staff,services,
 appointments:sameDay,reservedSlots:occupied,today:pastOverride?'0000-01-01':clock.date,
 nowMinutes:clock.minutes,capacityOpen:serviceCapacityOpen});
if(isPublic&&b.sessionId){
 const target=availability.sessions.find((s:any)=>s.id===b.sessionId);
 availability.slots=target?availability.slots.filter((start:number)=>start===target.start):[];
 availability.sessionAvailability=Object.fromEntries(Object.entries(availability.sessionAvailability).filter(([,value]:any)=>value.id===b.sessionId));
 availability.sessions=target?[target]:[];availability.firstAvailable=availability.slots[0]??null;
}
if(pastOverride){availability.slots=availability.slots.filter((start:number)=>b.date<clock.date||start+duration<=clock.minutes);availability.firstAvailable=availability.slots[0]??null;availability.earliestStart=null;}
const available=availability.slots;
if(b.action==='availability')return reply({slots:available,sessionAvailability:availability.sessionAvailability,
 sessions:availability.sessions,earliestStart:availability.earliestStart,firstAvailable:availability.firstAvailable,timezone:'America/New_York',duration,price:services.reduce((a:number,s:any)=>a+s.price,0)});
if(b.key){
 const prior=await db().prepare('SELECT id,data,status FROM appointments WHERE owner=? AND id=?').bind(owner,b.key).first<{id:string;data:string;status:string}>();
 const pending=prior||team?null:await db().prepare('SELECT id,status,appointment_id,details FROM booking_requests WHERE owner_id=? AND id=?').bind(owner,b.key).first<{id:string;status:string;appointment_id:string|null;details:string}>();
 if(prior||pending){
  const saved=JSON.parse(prior?.data||pending?.details||'{}');
  if(isPublic&&(String(saved.email??saved.customerEmail).trim().toLowerCase()!==String(b.email).trim().toLowerCase()||saved.dateOfBirth!==b.dateOfBirth||(saved.name??saved.customerName)!==String(b.name).trim()))throw Error('Booking reference does not match your details.');
  return reply({ok:true,id:prior?.id||pending?.id,pending:pending?.status==='pending',status:prior?.status||pending?.status||'confirmed',membershipUsage:saved.pastMembershipOverride?{alreadyDeducted:true,remaining:saved.pastMembershipOverride.remaining??null}:null,appointmentId:pending?.appointment_id,waiverFollowup:saved.waiverFollowup||null,chargedPrice:saved.price??saved.quotedPrice,membershipCovered:saved.membershipCovered,memberNumber:saved.memberNumber,customerToken:await customerAccess(String(prior?.id||pending?.id))});
 }
}
const pastRosterId=pastOverride&&typeof b.sessionId==='string'&&b.sessionId?b.sessionId:null;
const bookedSession=selectedSession(config,b.date,b.staff,services,b.start,pastRosterId);
if(pastRosterId&&!bookedSession)return reply({error:'This session changed or was removed. Reopen it from Schedule.'},409);
if(b.expectedPrice!==services.reduce((a:number,s:any)=>a+s.price,0)||b.expectedDuration!==duration)return reply({error:'Service prices or durations changed. Refresh the booking page and review your booking again.'},409);if(!pastRosterId&&!available.includes(b.start))return reply({error:(availability.sessionAvailability as Record<number,{remaining:number}>)[b.start]?.remaining===0?SESSION_FULL_MESSAGE:'That time is no longer available. Please choose another.'},409);if(typeof b.name!=='string'||typeof b.email!=='string'||b.name.length>100||b.email&&(!/^\S+@\S+\.\S+$/.test(b.email)||b.email.length>200))throw Error('Enter valid contact details.');if(!isPublic&&(!b.name.trim()||!b.email))throw Error('Enter a name and valid email.');let verifiedMembership:any=null;if(isPublic){
 if(b.notMember!==true){
  const number=String(b.memberNumber||'').trim().toUpperCase();
  if(!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(number))throw Error('Enter your client membership ID or choose N/A.');
  const member=await db().prepare("SELECT m.billing_type,m.package_valid_days,m.carry_credit_out,m.carry_sessions_out,m.weekly_limit_override,m.credit_period_start,m.credit_period_end,m.paused_credit_until,m.customer_name,m.date_of_birth,m.status,m.sessions_included,m.sessions_used,m.paid_through,m.initial_paid_at,m.billing_start_override,p.weekly_sessions,p.credit_eligibility FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id JOIN businesses biz ON biz.id=m.business_id WHERE biz.owner_id=? AND m.member_number=? ORDER BY CASE WHEN m.status='active' THEN 0 ELSE 1 END,m.updated_at DESC,m.id LIMIT 1").bind(owner,number).first() as any;
  const customer=await db().prepare("SELECT c.first_name,c.last_name,c.date_of_birth FROM customer_booking_ids c JOIN businesses biz ON biz.id=c.business_id WHERE biz.owner_id=? AND c.member_number=?").bind(owner,number).first() as any;
  const profile=!member&&!customer?await db().prepare('SELECT name,date_of_birth FROM business_client_profiles WHERE owner=? AND member_number=? AND deleted_at IS NULL AND archived=FALSE').bind(owner,number).first() as any:null;
  if(!member&&!customer&&!profile)throw Error('Membership ID was not found for this business.');
  const expectedName=String(member?.customer_name||profile?.name||[customer?.first_name,customer?.last_name].join(' ')).trim().replace(/\s+/g,' ').toLowerCase();
  if(expectedName!==String(b.name||'').trim().replace(/\s+/g,' ').toLowerCase())throw Error('Membership ID does not match the booking name.');
  const storedDob=member?.date_of_birth||customer?.date_of_birth||profile?.date_of_birth;
  if(storedDob&&new Date(storedDob).toISOString().slice(0,10)!==String(b.dateOfBirth||''))throw Error('Membership ID and birth date do not match.');
  verifiedMembership=member;
 }
 if(b.notMember!==true&&b.notMember!==false)throw Error('Select N/A if you are not a member.');
}
if(isPublic)validateStandardRegistration(config,'booking',b,selectedSession(config,b.date,b.staff,services,b.start)?.id||null,services.map((s:any)=>s.id));
const customAnswers=sanitizeBookingAnswers(registrationQuestions(config,'booking',bookedSession?.id||null,services.map((s:any)=>s.id)).filter((f:any)=>!f.standard),b.customAnswers);
let issuedMemberNumber=String(b.memberNumber||'').trim().toUpperCase();
const ownerClientId=!isPublic&&!isTeam&&!!issuedMemberNumber;
if(pastOverride||ownerClientId)issuedMemberNumber=resolveOwnerBookingMember(b,await loadOwnerMemberRoster(getPool(),owner));
// Owner-created future bookings use the same membership coverage as client bookings.
// Past visits use the explicit, atomic owner credit override instead.
if(ownerClientId&&!pastOverride)verifiedMembership=await db().prepare("SELECT m.billing_type,m.package_valid_days,m.carry_credit_out,m.carry_sessions_out,m.weekly_limit_override,m.credit_period_start,m.credit_period_end,m.paused_credit_until,m.status,m.sessions_included,m.sessions_used,m.paid_through,m.initial_paid_at,m.billing_start_override,p.weekly_sessions,p.credit_eligibility FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id JOIN businesses biz ON biz.id=m.business_id WHERE biz.owner_id=? AND m.member_number=? ORDER BY CASE WHEN m.status='active' THEN 0 ELSE 1 END,m.updated_at DESC,m.id LIMIT 1").bind(owner,issuedMemberNumber).first();

if(isPublic&&b.firstName&&b.lastName&&b.dateOfBirth){
 const dob=String(b.dateOfBirth||''),firstName=String(b.firstName||'').trim(),lastName=String(b.lastName||'').trim();
 if(!/^\d{4}-\d{2}-\d{2}$/.test(dob)||Number.isNaN(Date.parse(dob))||new Date(dob).toISOString().slice(0,10)!==dob||!firstName||!lastName)throw Error('First name, last name, and valid date of birth are required.');
 const pool=getPool(),client=await pool.connect();
 try{
  await client.query('BEGIN');
  const business=(await client.query("SELECT id,brand_primary,brand_background FROM businesses WHERE owner_id=$1 AND status='active'",[owner])).rows[0];
  if(!business)throw Error('Business not found.');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[business.id+':member-id-allocation']);
  const normalizedName=(firstName+' '+lastName).trim().replace(/\s+/g,' ').toLowerCase();
  if(b.notMember===false&&normalizedName!==String(b.name).trim().replace(/\s+/g,' ').toLowerCase())throw Error('Enter the saved first and last name for this client ID.');
  if(b.notMember!==false){
   const existing=(await client.query("SELECT member_number FROM customer_booking_ids WHERE business_id=$1 AND member_identity_key(first_name||' '||last_name,date_of_birth)=member_identity_key($2,$3::date) LIMIT 1",[business.id,firstName+' '+lastName,dob])).rows[0];
   const member=existing||(await client.query("SELECT member_number FROM customer_memberships WHERE business_id=$1 AND member_identity_key(customer_name,date_of_birth)=member_identity_key($2,$3::date) LIMIT 1",[business.id,firstName+' '+lastName,dob])).rows[0];
   issuedMemberNumber=member?.member_number||await issueMemberId(client,{businessId:business.id,name:firstName+' '+lastName,firstName,lastName,dateOfBirth:dob});
  }
  if(!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(issuedMemberNumber))throw Error('This legacy ID requires business review before booking.');
  const registrationIdentity=await memberRegistrationIdentity(client,business.id,issuedMemberNumber);
  const savedBookingId=(await client.query('SELECT id FROM customer_booking_ids WHERE business_id=$1 AND member_number=$2',[business.id,issuedMemberNumber])).rows[0];
  if(!savedBookingId){
   await client.query("INSERT INTO customer_booking_ids(business_id,first_name,last_name,email,date_of_birth,phone,member_number,registration_identity) VALUES($1,$2,$3,$4,$5::date,$6,$7,$8::uuid)",[business.id,firstName,lastName,String(b.email).trim().toLowerCase(),dob,String(b.phone||'').slice(0,40),issuedMemberNumber,registrationIdentity]);
  }
  // Attach first bookings to the directory and keep linked profiles on their existing client ID.
  const contactEmail=String(b.email).trim().toLowerCase();
  const contactPhone=String(b.phone||'').trim().slice(0,40);
  const priorProfile=(await client.query(
   "SELECT id,member_number FROM business_client_profiles WHERE owner=$1 AND deleted_at IS NULL AND (member_number=$2 OR (member_number IS NULL AND lower(trim(name))=$3 AND (lower(trim(email))=$4 OR (phone<>'' AND phone=$5)) AND (date_of_birth IS NULL OR date_of_birth=$6::date))) ORDER BY CASE WHEN member_number=$2 THEN 0 ELSE 1 END,created_at ASC LIMIT 1 FOR UPDATE",
   [owner,issuedMemberNumber,normalizedName,contactEmail,contactPhone,dob]
  )).rows[0];
  if(priorProfile?.member_number){
   await client.query("UPDATE business_client_profiles SET date_of_birth=COALESCE(date_of_birth,$2::date),phone=CASE WHEN trim(phone)='' THEN $3 ELSE phone END,archived=FALSE,updated_at=now() WHERE owner=$1 AND id=$4",[owner,dob,contactPhone,priorProfile.id]);
  }else if(priorProfile){
   await client.query("UPDATE business_client_profiles SET member_number=$1,date_of_birth=COALESCE(date_of_birth,$2::date),phone=CASE WHEN trim(phone)='' THEN $3 ELSE phone END,archived=FALSE,updated_at=now(),registration_identity=COALESCE(registration_identity,$5::uuid) WHERE id=$4",[issuedMemberNumber,dob,contactPhone,priorProfile.id,registrationIdentity]);
  }else{
   await client.query("INSERT INTO business_client_profiles(id,owner,name,email,phone,notes,import_columns,member_number,date_of_birth,registration_identity) VALUES($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9::date,$10::uuid)",
    [crypto.randomUUID(),owner,firstName+' '+lastName,contactEmail,contactPhone,'First online booking',JSON.stringify(customAnswers),issuedMemberNumber,dob,registrationIdentity]);
  }
  await ensureParticipationWaiver(client,{businessId:business.id,memberNumber:issuedMemberNumber,config,services,input:b.waiver,email:b.email,primary:business.brand_primary,background:business.brand_background,audit:{ip:(req.headers.get('x-forwarded-for')||'').split(',').at(-1)?.trim(),userAgent:req.headers.get('user-agent')||''}});
  await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}
if(isPublic&&b.firstName&&b.lastName&&!b.dateOfBirth){
 const firstName=String(b.firstName||'').trim(),lastName=String(b.lastName||'').trim();
 const client=await getPool().connect();
 try{
  await client.query('BEGIN');
  const business=(await client.query("SELECT id,brand_primary,brand_background FROM businesses WHERE owner_id=$1 AND status='active'",[owner])).rows[0];
  if(!business)throw Error('Business not found.');
  issuedMemberNumber=await issueMemberId(client,{businessId:business.id,name:firstName+' '+lastName,firstName,lastName,dateOfBirth:null,requested:issuedMemberNumber,registrationIdentity:typeof b.key==='string'?b.key:crypto.randomUUID()});
  await ensureMemberBookingIdentity(client,{businessId:business.id,ownerId:owner,firstName,lastName,email:b.email,phone:b.phone,dateOfBirth:null,memberNumber:issuedMemberNumber,registrationIdentity:await memberRegistrationIdentity(client,business.id,issuedMemberNumber),customAnswers,source:'First online booking'});
  await ensureParticipationWaiver(client,{businessId:business.id,memberNumber:issuedMemberNumber,config,services,input:b.waiver,email:b.email,primary:business.brand_primary,background:business.brand_background});
  await client.query('COMMIT');
 }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
}

const membershipCreditAllowed=(bookedSession?bookedSession.membershipCreditAllowed!==false:services.every((service:any)=>service.membershipCreditAllowed!==false))&&(!verifiedMembership||membershipAllows(verifiedMembership.credit_eligibility,{serviceIds:services.map((s:any)=>s.id),sessionId:bookedSession?.id,seriesId:bookedSession?.seriesId}));const membershipCovered=!!verifiedMembership&&membershipBookingActive(verifiedMembership,b.date)&&membershipCreditAllowed&&membershipAllows(verifiedMembership.credit_eligibility,{serviceIds:services.map((s:any)=>s.id),sessionId:bookedSession?.id,seriesId:bookedSession?.seriesId});
if(membershipCreditAllowed && awaitingMembershipRenewal(verifiedMembership,b.date))return reply({error:renewalBookingMessage},409);
if(b.expectedMembershipCoverage===true&&!membershipCovered&&!pastOverride)return reply({error:'Membership coverage changed. Review your membership before booking.'},409);
const id=typeof b.key==='string'&&/^[0-9a-f-]{36}$/.test(b.key)?b.key:crypto.randomUUID();const data:any={name:b.name.trim()||'Guest',firstName:isPublic?String(b.firstName||'').trim():undefined,lastName:isPublic?String(b.lastName||'').trim():undefined,dateOfBirth:isPublic||ownerClientId?String(b.dateOfBirth||''):undefined,email:b.email,phone:String(b.phone||'').slice(0,40),services:services.map((s:any)=>s.name),price:membershipCovered?0:services.reduce((a:number,s:any)=>a+s.price,0),membershipCovered,membershipCreditAllowed,channel:isPublic?'Online booking':b.channel==='Booking portal'?'Booking portal':'Front desk',created:new Date().toISOString()};data.paymentChoice=team?'onsite':isPublic?b.paymentChoice:undefined;if(team)data.paymentPolicy='onsite_only';data.paymentLines=services.map((s:any)=>({id:s.id,name:s.name,type:'service',price:s.price,qty:1}));data.serviceIds=services.map((s:any)=>s.id);data.customAnswers=customAnswers;data.memberNumber=isPublic||pastOverride||ownerClientId?issuedMemberNumber||null:null;data.policyAccepted=isPublic?b.policyAccepted===true:null;data.policyAcceptedAt=isPublic?new Date().toISOString():null;data.customFieldLabels=Object.fromEntries((config.bookingCustomFields||[]).map((field:any)=>[field.id,field.label]));data.customFieldTypes=Object.fromEntries((config.bookingCustomFields||[]).map((field:any)=>[field.id,field.type]));if(bookedSession)data.sessionId=bookedSession.id;if(pastOverride)data.pastSessionOverride={...pastOverride,owner,recordedAt:new Date().toISOString()};data.hostTeamIds=bookedSession?sessionTeamDefaults(config,bookedSession):[b.staff];
 if(isPublic&&requiresBookingApproval(services)){
  const approval={reviewer:approvalSettings(config).reviewer};
  const business=await db().prepare("SELECT id FROM businesses WHERE owner_id=? AND status='active'").bind(owner).first<{id:string}>();
  if(!business)return reply({error:'Business is not active.'},403);
  const details={paymentChoice:data.paymentChoice,hostTeamIds:data.hostTeamIds,membershipCovered,membershipCreditAllowed,paymentLines:data.paymentLines,memberNumber:issuedMemberNumber,firstName:String(b.firstName||'').trim(),lastName:String(b.lastName||'').trim(),dateOfBirth:String(b.dateOfBirth||''),...bookingRequestDetail({services,staff:b.staff,date:b.date,start:b.start,duration,buffer:config.buffer,name:b.name,email:b.email,phone:String(b.phone||''),price:data.price,reviewer:approval.reviewer}),customAnswers,customFieldLabels:data.customFieldLabels,customFieldTypes:data.customFieldTypes,policyAccepted:true,policyAcceptedAt:data.policyAcceptedAt,sessionId:bookedSession?.id||null};
  let bookingReceipt:any=null;
  const submissionClient=await getPool().connect();
  try{
   await submissionClient.query('BEGIN');
   await submissionClient.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
   const latestSettings=(await submissionClient.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0];
   const latestConfig=latestSettings?JSON.parse(latestSettings.data):config;
   await assertBookingWaiver(submissionClient,{owner,config:latestConfig,serviceIds:services.map((s:any)=>s.id),memberNumber:issuedMemberNumber});
   if(await sessionIsFull(submissionClient,{owner,config:latestConfig,date:b.date,staff:b.staff,services,start:b.start})){
    await submissionClient.query('ROLLBACK');return reply({error:SESSION_FULL_MESSAGE},409);
   }
   if(membershipCovered)await assertWeeklyMembershipBooking(submissionClient,{owner,memberNumber:issuedMemberNumber,date:b.date,excludeIds:[id]});
   const discount=bookingFee(await bookingDiscount(submissionClient,{businessId:business.id,services,code:b.couponCode,membershipCovered}),processingFeeRate(latestConfig));
   if((discount.processingFee?.feeCents||0)!==(b.expectedFeeCents??0))throw Error('The processing fee changed. Refresh and review the new total.');
   Object.assign(data,discount);Object.assign(details,{quotedPrice:discount.price,paymentLines:discount.paymentLines,coupon:discount.coupon,processingFee:discount.processingFee});
   await submissionClient.query('INSERT INTO booking_requests(id,business_id,owner_id,date,staff_id,start_minute,duration,details,reviewer) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9)',[id,business.id,owner,b.date,b.staff,b.start,duration,JSON.stringify(details),approval.reviewer]);
   bookingReceipt=await queueBookingReceipt(submissionClient,{owner,bookingId:id,date:b.date,start:b.start,duration,staff:b.staff,data,origin:trustedOrigin(req),pending:true});
   await submissionClient.query('COMMIT');
  }catch(error){await submissionClient.query('ROLLBACK');if((error as {code?:string}).code!=='23505')throw error;return reply({ok:true,id,pending:true});}finally{submissionClient.release();}
  try{await pushBookingRequest(id);}catch(e){console.error('Web Push dispatch failed for request',id);}
  let delivery:any={email:'not_requested',sms:'not_requested'};
  try{delivery=await notifyBookingRequest({requestId:id,origin:trustedOrigin(req)});}
  catch(error){console.error('Booking notification dispatch error for request',id);delivery={email:config.bookingNotifyEmail===true?'failed':'not_requested',sms:config.bookingNotifySms===true?'failed':'not_requested'};}
  return reply({ok:true,id,memberNumber:issuedMemberNumber,customerToken:await customerAccess(id),pending:true,status:'pending',chargedPrice:data.price,membershipCovered,bookingReceipt,clientReceiptEmail:'queued',notificationDelivery:delivery,message:'Booking request received, awaiting approval. The appointment is not confirmed until accepted.'});
 }
 let bookingReceipt:any=null,membershipUsage:any=null;
 try{const confirmed=await confirmBooking({ownerNotificationOrigin:!isPublic&&!isTeam?trustedOrigin(req):null,weeklyOverride:!isPublic&&!isTeam&&b.weeklyOverride===true,applyPastMembership:b.applyPastMembership===true,expectedFeeCents:isPublic?b.expectedFeeCents:undefined,rosterWaiverEmail:!isPublic&&!isTeam&&bookedSession&&typeof b.rosterWaiverEmail==='boolean'?b.rosterWaiverEmail:undefined,pastRosterId,owner,services,staff:b.staff,date:b.date,start:b.start,duration,buffer:config.buffer,id,data,teamAccountId:team?.id,teamNotificationOrigin:team?trustedOrigin(req):null,submissionOrigin:isPublic?trustedOrigin(req):null,couponCode:isTeam?undefined:b.couponCode});bookingReceipt=(confirmed as any).bookingReceipt||null;membershipUsage=(confirmed as any).membershipUsage||null;}
 catch(error){return reply({error:(error as Error).message},(error as {status?:number}).status||409);}
 await db().batch([audit('booking',{appointment:id,...(pastOverride?{pastSessionOverride:pastOverride,sessionDate:b.date,recordedBy:owner}:{})})]);
 return reply({ok:true,id,memberNumber:issuedMemberNumber,customerToken:await customerAccess(id),pending:false,status:membershipUsage?'Checked in':'confirmed',chargedPrice:data.price,membershipCovered:data.membershipCovered,membershipUsage,waiverFollowup:data.waiverFollowup||null,bookingReceipt,clientReceiptEmail:bookingReceipt?'queued':null});}
if(b.action==='deleteAppointments'){
 if(isPublic||isTeam)return reply({error:'Owner access required.'},403);
 const ids=Array.isArray(b.ids)?b.ids:[];
 if(b.all||ids.length!==1||typeof ids[0]!=='string'||!ids[0]||ids[0].length>=120)return reply({error:'Select one calendar appointment to delete.'},400);
 try{
  return reply(await deleteScheduleBooking(getPool(),{owner,id:ids[0],bookingRequest:b.bookingRequest===true}));
 }catch(error){return reply({error:(error as Error).message},409);}
}
if(b.action==='status'){
 if(b.nextPeriod===true)throw Error('Refresh the schedule. Use the player card to carry an unused credit forward.');
 if(!['Checked in','Cancelled','No-show'].includes(b.status))throw Error('Invalid status');
 if(typeof b.id!=='string'||!b.id)throw Error('Invalid appointment.');
 const client=await getPool().connect();
 try{
  await client.query('BEGIN');
  const result=await changeAppointmentStatus(client,{
   owner,appointmentId:b.id,status:b.status,weeklyOverride:!isPublic&&!isTeam&&b.weeklyOverride===true,
   source:!isPublic&&!isTeam?'owner':undefined,
   ledgerId:crypto.randomUUID(),
   eventId:typeof b.key==='string'&&/^[0-9a-f-]{36}$/.test(b.key)?b.key:crypto.randomUUID(),
   createdAt:new Date().toISOString()
  });
  if(result.notFound){await client.query('ROLLBACK');return reply({error:'Appointment not found'},404);}
  await client.query('COMMIT');
  return reply(result);
 }catch(error){await client.query('ROLLBACK');throw error;}
 finally{client.release();}
}
if(b.action==='sale'){if(!Array.isArray(b.items)||!b.items.length&&!b.bookingId)throw Error('Add items to checkout.');const lines=b.items.map((l:any)=>{const item=[...config.services.map((s:any)=>({...s,type:'service',cost:null})),...config.products.map((p:any)=>({...p,type:'product'}))].find((x:any)=>x.id===l.id);if(!item||!Number.isInteger(l.qty)||l.qty<1||l.qty>50)throw Error('Invalid checkout item.');return {...item,qty:l.qty};});if(b.bookingId!==undefined&&b.bookingId!==''&&(typeof b.bookingId!=='string'||!/^[-a-f0-9]{36}$/i.test(b.bookingId)))throw Error('Invalid booking reference.');return reply(await recordCashSale(getPool(),{owner,eventId:typeof b.key==='string'&&/^[0-9a-f-]{36}$/i.test(b.key)?b.key:crypto.randomUUID(),bookingId:b.bookingId||null,memberNumber:String(b.memberNumber||'').trim().toUpperCase()||null,lines,taxRate:config.tax,feeRate:processingFeeRate(config),expectedTotalCents:b.expectedTotalCents,onsiteConfirmed:!!b.bookingId}));}
if(b.action==='handoff'){if(!String(b.message||'').trim())throw Error('Enter a message');await db().batch([audit('handoff',{message:String(b.message).slice(0,2000),status:'Open'})]);return reply({ok:true});}return reply({error:'Unknown action'},400);
}catch(e){return reply({error:(e as Error).message==='AUTH_REQUIRED'?'Please sign in.':((e as {code?:string}).code?'Unable to save right now. Please try again.':(e as Error).message)||'Unable to save. Please try again.'},(e as Error).message==='AUTH_REQUIRED'?401:400);}}

async function takeLimit(key:string,max:number){const row=await db().prepare("INSERT INTO public_limits(key,count,window_start) VALUES(?,1,now()) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN public_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE public_limits.count+1 END,window_start=CASE WHEN public_limits.window_start<now()-interval '15 minutes' THEN now() ELSE public_limits.window_start END RETURNING count").bind(key).first<{count:number}>();return !!row&&row.count<=max;}
export async function publicGet(req:Request){try{const {config,owner}=await context(req,true);const merchant=await getPool().query('SELECT a.charges_enabled,a.onboarding_complete FROM merchant_accounts a JOIN businesses b ON b.id=a.business_id WHERE b.owner_id=$1',[owner]);const canPay=paymentConfigured()&&merchant.rows[0]?.charges_enabled===true&&merchant.rows[0]?.onboarding_complete===true;const brand=await db().prepare('SELECT slug,brand_primary,brand_background,business_model FROM businesses WHERE owner_id=?').bind(owner).first<{slug:string;brand_primary:string;brand_background:string;business_model:string}>();return reply({config:{waiver:publicWaiverDocument(config,brand?.brand_primary,brand?.brand_background),canPay,slug:brand?.slug,brand_primary:brand?.brand_primary,brand_background:brand?.brand_background,business_model:brand?.business_model,theme:config.theme||null,processingFeeBps:processingFeeRate(config),name:config.name,tagline:config.tagline,address:config.address,phone:config.phone,timezone:config.timezone,open:config.open,close:config.close,buffer:config.buffer,bookingInterval:config.bookingInterval||15,policy:config.policy,bookingEyebrow:config.bookingEyebrow,bookingHeadline:config.bookingHeadline,bookingDescription:config.bookingDescription,bookingHeaderNote:config.bookingHeaderNote,bookingPolicyTitle:config.bookingPolicyTitle,bookingPaymentNote:config.bookingPaymentNote,bookingMembershipTitle:config.bookingMembershipTitle,bookingMembershipDescription:config.bookingMembershipDescription,bookingMembershipButton:config.bookingMembershipButton,bookingOwnerLoginLabel:config.bookingOwnerLoginLabel,pageContent:config.pageContent||{},bookingShowMembership:config.bookingShowMembership!==false,bookingApprovalEnabled:config.bookingApprovalEnabled===true,hideTeamNames:config.hideTeamNames===true,...publicRegistrationSettings(config),bookableSessions:(config.bookableSessions||[]).filter((session:any)=>config.services.some((s:any)=>s.id===session.service&&s.hiddenFromClients!==true)).map(({defaultTeamIds,trackSessionHost,...session}:any)=>session),bookingCustomFields:(config.bookingCustomFields||[]).map((f:any)=>({id:f.id,label:f.label,type:f.type,required:f.required,forms:f.forms,sessionIds:f.sessionIds,serviceIds:f.serviceIds,options:f.type==='select'?f.options:[]})),services:config.services.filter((s:any)=>s.hiddenFromClients!==true).map((s:any)=>({id:s.id,name:s.name,defaultStaffId:s.defaultStaffId||'',category:s.category,duration:s.duration,durationValue:s.durationValue??s.duration,durationUnit:s.durationUnit||'minutes',maxSlots:s.maxSlots??1,shareTeamSlots:s.shareTeamSlots===true,price:s.price,description:s.description,paymentOptions:s.paymentOptions||'both',requiresApproval:s.requiresApproval!==false,questionRequired:s.questionRequired,requiresWaiver:s.requiresWaiver===true,scheduledSessionsOnly:s.scheduledSessionsOnly===true,membershipCreditAllowed:s.membershipCreditAllowed!==false})),staff:publicTeamMembers(config)}});}catch{return reply({error:'Online booking is temporarily unavailable. Please contact the business.'},503);}}
