import {carryoverBookingWindow,reservedCarryoverCredits} from '../../../../server/membership-weekly.mjs';
import {currentProfileQuestions} from '../../../../server/current-profile-questions.mjs';
import {registrationAnswerRows} from '../../../../server/client-registration-fields.mjs';
import {getPool} from '../../../../server/database.mjs';
import {tokenHash,validOrigin} from '../../../../server/security.mjs';
import {restoreCurrentProfileAnswers,restoredContact} from '../../../../server/returning-member-prefill.mjs';
import {hasUsableMembership,remainingMembershipSessions} from '../../../../server/member-badge-state.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};

export async function POST(req:Request){
 if(!validOrigin(req))return Response.json({error:'Invalid origin.'},{status:403,headers});
 try{
  const raw=await req.text();
  if(raw.length>1500)return Response.json({error:'Invalid lookup request.'},{status:400,headers});
  const body=JSON.parse(raw);
  if(!body||typeof body!=='object'||Array.isArray(body))return Response.json({error:'Invalid lookup request.'},{status:400,headers});
  const slug=String(body.slug||'').trim();
  const memberNumber=String(body.memberNumber||'').trim().toUpperCase();
  const dob=String(body.dateOfBirth||'');
  if(!/^[a-z0-9][a-z0-9-]{1,58}[a-z0-9]$/.test(slug)
   ||!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(memberNumber)
   ||dob&&(!/^\d{4}-\d{2}-\d{2}$/.test(dob)||Number.isNaN(Date.parse(dob))||new Date(dob).toISOString().slice(0,10)!==dob))
   return Response.json({error:'Enter a valid Membership ID.'},{status:400,headers});

  const db=getPool();
  const business=(await db.query("SELECT id,owner_id FROM businesses WHERE slug=$1 AND status='active' LIMIT 1",[slug])).rows[0];
  if(!business)return Response.json({error:'Business not found.'},{status:404,headers});
  // ID-only form recovery is explicitly supported. Responses remain scoped to
  // one active business and allowlisted form fields, with IP/member throttles.
  const ip=(req.headers.get('x-forwarded-for')||'unknown').split(',').at(-1)!.trim().slice(0,128);
  for(const [key,maximum] of [
   ['member-prefill-ip:'+business.id+':'+tokenHash(ip),15],
   ['member-prefill-id:'+business.id+':'+tokenHash(memberNumber),10]
  ] as const){
   const limits=await db.query(
    "INSERT INTO public_limits(key,count,window_start) VALUES($1,1,now()) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN public_limits.window_start<now()-interval '15 minutes' THEN 1 ELSE public_limits.count+1 END,window_start=CASE WHEN public_limits.window_start<now()-interval '15 minutes' THEN now() ELSE public_limits.window_start END RETURNING count",
    [key]
   );
   if(Number(limits.rows[0]?.count)>maximum)
    return Response.json({error:'Too many lookup attempts. Please try again later.'},{status:429,headers});
  }

  const [member,booking,membership,profileIdentity]=await Promise.all([
   db.query("SELECT created_at,registration_field_labels,customer_name,customer_email,customer_phone,registration_answers,member_number,date_of_birth::text AS dob,status,sessions_included,sessions_used FROM customer_memberships WHERE business_id=$1 AND member_number=$2 AND ($3::date IS NULL OR date_of_birth=$3::date) ORDER BY created_at DESC",[business.id,memberNumber,dob||null]),
   db.query("SELECT first_name||' '||last_name AS customer_name,email AS customer_email,phone AS customer_phone,member_number,date_of_birth::text AS dob FROM customer_booking_ids WHERE business_id=$1 AND member_number=$2 AND ($3::date IS NULL OR date_of_birth=$3::date) LIMIT 1",[business.id,memberNumber,dob||null])
   ,db.query("SELECT p.credit_eligibility,p.name AS membership_name,m.id,m.business_id,m.member_number,m.carry_credit_out,m.carry_sessions_out,m.status,m.sessions_included,m.sessions_used,m.paid_through,m.initial_paid_at,m.billing_type,m.package_valid_days,m.weekly_limit_override,m.credit_period_start,m.credit_period_end,m.paused_credit_until,m.billing_start_override,p.weekly_sessions FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id WHERE m.business_id=$1 AND m.member_number=$2 AND ($3::date IS NULL OR m.date_of_birth=$3::date) ORDER BY CASE WHEN m.status='active' THEN 0 ELSE 1 END,m.updated_at DESC LIMIT 1",[business.id,memberNumber,dob||null]),
   db.query("SELECT name AS customer_name,email AS customer_email,phone AS customer_phone,member_number,date_of_birth::text AS dob,registration_answers FROM business_client_profiles WHERE owner=$1 AND member_number=$2 AND deleted_at IS NULL AND archived=false AND ($3::date IS NULL OR date_of_birth=$3::date) LIMIT 1",[business.owner_id,memberNumber,dob||null])
  ]);
  const identity=member.rows[0]||booking.rows[0]||profileIdentity.rows[0];
  if(!identity)return Response.json({error:'No registration found for this Membership ID at this business. Check the ID or contact the business.'},{status:404,headers});
  const profile=(await db.query(
   "SELECT name,first_name,last_name,email,phone,import_columns,registration_answers,registration_field_labels,updated_at FROM business_client_profiles WHERE owner=$1 AND deleted_at IS NULL AND (member_number=$2 OR (member_number IS NULL AND lower(trim(name))=lower(trim($3)) AND lower(trim(email))=lower(trim($4)))) ORDER BY CASE WHEN member_number=$2 THEN 0 ELSE 1 END,created_at DESC LIMIT 1",
   [business.owner_id,memberNumber,identity.customer_name,identity.customer_email]
  )).rows[0]||{};
  const [appointment,request,settings]=await Promise.all([
   db.query("SELECT data FROM appointments WHERE owner=$1 AND data::jsonb->>'memberNumber'=$2 ORDER BY COALESCE(data::jsonb->>'created','') DESC,date DESC,start DESC",[business.owner_id,memberNumber]),
   db.query("SELECT details,created_at FROM booking_requests WHERE business_id=$1 AND details::jsonb->>'memberNumber'=$2 ORDER BY created_at DESC",[business.id,memberNumber]),
   db.query("SELECT data FROM settings WHERE owner=$1 LIMIT 1",[business.owner_id])
  ]);
  let config:any={};
  try{config=JSON.parse(settings.rows[0]?.data||'{}');}catch{}
  let latestAppointment:any={};
  try{const value=appointment.rows[0]?.data;latestAppointment=typeof value==='string'?JSON.parse(value):value||{};}catch{}
  let latestRequest:any={};
  try{const value=request.rows[0]?.details;latestRequest=typeof value==='string'?JSON.parse(value):value||{};}catch{}
  const appointedAt=Date.parse(String(latestAppointment.created||''));
  const requestedAt=Date.parse(String(request.rows[0]?.created_at||''));
  const latest=Number.isFinite(requestedAt)&&(!Number.isFinite(appointedAt)||requestedAt>appointedAt)?latestRequest:latestAppointment;
  const backup=latest===latestRequest?latestAppointment:latestRequest;
  const fields=Array.isArray(config.bookingCustomFields)?config.bookingCustomFields:[];
  const asObject=(value:any)=>{try{return typeof value==='string'?JSON.parse(value):value||{};}catch{return {};}};
  const history=[...appointment.rows.map((r:any)=>{const d=asObject(r.data);return {submittedAt:d.created,answers:registrationAnswerRows(d.customAnswers,d.customFieldLabels,fields)};}),...request.rows.map((r:any)=>{const d=asObject(r.details);return {submittedAt:r.created_at,answers:registrationAnswerRows(d.customAnswers,d.customFieldLabels,fields)};})];
  history.push({submittedAt:null,answers:registrationAnswerRows(profile.import_columns,profile.registration_field_labels,fields)});
  const rows=currentProfileQuestions({history,registrationAnswers:profile.registration_answers,registrationFieldLabels:profile.registration_field_labels,profileUpdatedAt:profile.updated_at,membershipAnswerSources:member.rows.map((m:any)=>({at:m.created_at,rows:registrationAnswerRows(m.registration_answers,m.registration_field_labels,fields)}))},fields);
  const customAnswers=restoreCurrentProfileAnswers(fields,Object.fromEntries(rows.map(row=>[row.id,row.value])));
  const contact=restoredContact(
   identity,profile,
   Object.keys(latest).length?latest:backup
  );
  const membershipRow=membership.rows[0]||null;
  const sessionsIncluded=membershipRow?Number(membershipRow.sessions_included):0;
  const sessionsUsed=membershipRow?Number(membershipRow.sessions_used):0;
  const sessionsLeft=membershipRow&&(membershipRow.status!=='paused'||hasUsableMembership(membershipRow))
   ?remainingMembershipSessions(sessionsIncluded,sessionsUsed):0;
  const membershipCovered=!!membershipRow&&hasUsableMembership(membershipRow);
  const carryover=carryoverBookingWindow(membershipRow);
  const carryoverAvailable=carryover?Math.max(0,carryover.count-await reservedCarryoverCredits(db,{owner:business.owner_id,member:membershipRow,window:carryover})):0;
  return Response.json({...contact,dateOfBirth:String(identity.dob||''),memberNumber,customAnswers,membership:membershipRow?{creditEligibility:membershipRow.credit_eligibility,name:membershipRow.membership_name,status:membershipRow.status,sessionsIncluded,sessionsUsed,sessionsLeft,membershipCovered,pastCreditAvailable:membershipCovered&&!!membershipRow.initial_paid_at,bookingEligibility:{carry_credit_out:carryover?carryoverAvailable>0:membershipRow.carry_credit_out,carry_sessions_out:carryover?carryoverAvailable:membershipRow.carry_sessions_out,status:membershipRow.status,paused_credit_until:membershipRow.paused_credit_until,sessions_included:sessionsIncluded,sessions_used:sessionsUsed,paid_through:membershipRow.paid_through,initial_paid_at:membershipRow.initial_paid_at,billing_type:membershipRow.billing_type,package_valid_days:membershipRow.package_valid_days,weekly_limit_override:membershipRow.weekly_limit_override,credit_period_start:membershipRow.credit_period_start,credit_period_end:membershipRow.credit_period_end,billing_start_override:membershipRow.billing_start_override,weekly_sessions:membershipRow.weekly_sessions}}:null,membershipCovered},{headers});
 }catch(error){
  console.error('Member prefill lookup failed:',error);
  return Response.json({error:'Saved client details are temporarily unavailable. Please retry.'},{status:503,headers});
 }
}
