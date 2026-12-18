import {currentProfileQuestions} from '../../../../server/current-profile-questions.mjs';
import {attachCardPayments} from '../../../../server/client-card-payments.mjs';
import {loadMembershipAttendance,membershipAttendanceBreakdown} from '../../../../server/membership-attendance.mjs';
import {clientCardBalance} from '../../../../server/client-card-balance.mjs';
import {deletionErrorMessage} from '../../../../server/deletion-error.mjs';
import {updateClientProfile,clientProfileEditToken} from '../../../../server/update-client-profile.mjs';
import {allBookingStatusRows} from '../../../../server/booking-status.mjs';
import {decorateBookingTimeline} from '../../../../server/booking-timeline.mjs';
import {deleteOwnerClient} from '../../../../server/owner-client-deletion.mjs';
import {issueMemberId,birthdateMemberId,memberRegistrationIdentity} from '../../../../server/member-id-policy.mjs';
import {replaceLegacyMemberId} from '../../../../server/replace-legacy-member-id.mjs';
import {randomUUID} from 'node:crypto';
import {getPool} from '../../../../server/database.mjs';
import {requireOwner} from '../../../../lib/auth';
import {validOrigin} from '../../../../server/security.mjs';
import {buildClientDirectory,clientWorkbookSheets,pendingBookingAsAppointment} from '../../../../server/client-history.mjs';
import {applyClientProfiles,findClientForEdit,sameClientContact,validateClientInput} from '../../../../server/client-profile-logic.mjs';
import {createClientXlsx} from '../../../../server/client-xlsx.mjs';
import {businessExportSheets} from '../../../../server/business-export.mjs';
import {resolveTheme} from '../../../../server/themes.mjs';
import {registrationAnswerRows,dateOnly} from '../../../../server/client-registration-fields.mjs';
import {customRegistrationFields,validateStandardRegistration} from '../../../../server/registration-questions.mjs';
import {sanitizeBookingAnswers} from '../../../../server/booking-custom-fields.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const noStore={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
const validId=(id:unknown)=>typeof id==='string'&&/^[a-f0-9-]{32,36}$/i.test(id);
const membershipClientId=(id:unknown)=>typeof id==='string'&&/^membership-[a-f0-9-]{36}$/i.test(id);
const validClientId=(id:unknown)=>validId(id)||membershipClientId(id);
async function businessFor(owner: string,db:{query:(sql:string,values:unknown[])=>Promise<{rows:any[]}>}){
 const result=await db.query(
  "SELECT b.id,b.slug,b.name,b.status,b.brand_primary,b.brand_background,s.data AS settings_data FROM businesses b JOIN settings s ON s.owner=b.owner_id WHERE b.owner_id=$1",
  [owner]);
 const business=result.rows[0];
 if(!business||business.status!=='active')throw new Error('BUSINESS_UNAVAILABLE');
 return business;
}
async function directory(owner:string,db:{query:(sql:string,values:unknown[])=>Promise<{rows:any[]}>},settings:Record<string,unknown>){
 const [appointments,profiles,requests,payments,clientEvents,attendance]=await Promise.all([
  db.query('SELECT id,date,start,duration,staff,status,data FROM appointments WHERE owner=$1 ORDER BY date DESC,start DESC',[owner]),
  db.query('SELECT id,source_key,anchor_appointment_id,name,email,phone,notes,owner_notes,archived,import_columns,registration_answers,registration_field_labels,member_number,date_of_birth,deleted_at,first_name,last_name,previous_member_numbers,updated_at,registration_identity FROM business_client_profiles WHERE owner=$1 ORDER BY created_at,id',[owner]),
  db.query("SELECT id,date,staff_id,start_minute,duration,details,status,created_at,reviewed_at,appointment_id FROM booking_requests WHERE owner_id=$1 ORDER BY created_at DESC",[owner]),
  db.query('SELECT p.booking_id,p.status,p.paid_at FROM booking_payments p JOIN businesses b ON b.id=p.business_id WHERE b.owner_id=$1',[owner]),
  db.query("SELECT kind,created,data FROM events WHERE owner=$1 AND kind IN ('status','cash_sale')",[owner]),
  loadMembershipAttendance(db,owner)
 ]);
 const derived=buildClientDirectory([...decorateBookingTimeline(appointments.rows,requests.rows,payments.rows,clientEvents.rows),...requests.rows.filter((r:any)=>!r.appointment_id&&['pending','declined'].includes(r.status)).map(pendingBookingAsAppointment)],settings,owner);
 const combined=applyClientProfiles(derived,profiles.rows);
 const fields=Array.isArray(settings.bookingCustomFields)?settings.bookingCustomFields:[];
 const members=(await db.query("SELECT (SELECT count(*)::int FROM membership_payment_invitations i WHERE i.business_id=m.business_id AND i.membership_id=m.id AND i.status='submitted') AS emails_submitted,m.weekly_limit_override,m.carry_sessions_out,m.carry_credit_out,m.billing_type,m.monthly_sessions,m.stripe_sessions_per_period,m.initial_paid_at,m.billing_start_override,m.credit_period_start,m.credit_period_end,m.paused_credit_until,p.weekly_sessions,m.id,m.customer_name,m.customer_email,m.customer_phone,m.date_of_birth::text AS date_of_birth,m.registration_answers,m.registration_field_labels,m.created_at,m.last_paid_at,m.paid_through,m.stripe_subscription_id,m.stripe_customer_id,m.stripe_account_id,m.stripe_interval_unit,m.stripe_interval_count,m.renewal_invoice_cents,m.owner_coupon,m.applied_coupon,m.first_invoice_cents,m.price_cents,m.sessions_included,m.sessions_used,m.member_number,m.status,p.name AS membership_name,p.interval_unit,COALESCE(p.badge,g.badge) AS membership_badge FROM customer_memberships m JOIN businesses b ON b.id=m.business_id JOIN membership_plans p ON p.id=m.plan_id LEFT JOIN membership_groups g ON g.id=p.group_id AND g.business_id=m.business_id WHERE b.owner_id=$1 ORDER BY m.created_at DESC",[owner])).rows;
 const at=new Date();
 const balances=new Map(members.map((m:any)=>{
  const debits=attendance.byMembership.get(m.id)||[];
  const balance=clientCardBalance(m,at,debits);
  return [m.id,{...balance,attendance:membershipAttendanceBreakdown(balance,debits)}] as const;
 }));
 const planNames=new Map(members.map((m:any)=>[m.id,m.membership_name as string]));
 const memberData=(m:any,client:any={})=>{
  const balance=balances.get(m.id)!;
  const legacy=client.notes==='Membership registration'&&m.registration_answers&&Object.keys(m.registration_answers).length===0?client.importColumns||{}:{};
  const submitted=Object.keys(m.registration_answers||{}).length?m.registration_answers:legacy;
  return {
   memberNumber:m.member_number||client.memberNumber,
   membershipCoupon:(()=>{const coupon=m.applied_coupon||m.owner_coupon;if(!coupon?.code)return null;
    const base=Number(m.price_cents);
    const amount=coupon.discountCents??(m.first_invoice_cents!=null?base-Number(m.first_invoice_cents):Math.min(base,coupon.kind==='percent'?Math.round(base*Number(coupon.value)/100):Number(coupon.value)));
    return {code:coupon.code,discountAmountUSD:amount/100,duration:coupon.duration};})(),
   membershipName:m.membership_name,membershipStatus:m.status,membershipBadge:m.membership_badge||null,
   membershipRegistration:{name:m.customer_name,firstName:String(m.customer_name||'').trim().split(/\s+/)[0]||'',lastName:String(m.customer_name||'').trim().split(/\s+/).slice(1).join(' '),email:m.customer_email,phone:m.customer_phone||'',dateOfBirth:dateOnly(m.date_of_birth),memberNumber:m.member_number||''},
   membershipAnswers:registrationAnswerRows(submitted,m.registration_field_labels,fields),
   membershipDetails:{billingType:m.billing_type,registeredAt:m.created_at,paidThrough:dateOnly(m.paid_through),lastPaidAt:m.last_paid_at,
    interval:m.interval_unit,priceCents:Number(m.price_cents)||0,
    sessionsIncluded:balance.total,sessionsUsed:balance.used},
   dateOfBirth:client.dateOfBirth||dateOnly(m.date_of_birth),
   phone:client.phone||m.customer_phone||''
  };
 };
 const profileSources=new Map(profiles.rows.map(p=>[p.id,p.source_key]));
 const belongsToClient=(m:any,c:any)=>{
  if(m.member_number&&c.memberNumber)return m.member_number===c.memberNumber;
  if(c.id==='membership-'+m.id||profileSources.get(c.id)==='membership-'+m.id)return true;
  return !!m.customer_email&&m.customer_email.trim().toLowerCase()===c.email?.trim().toLowerCase()&&m.customer_name?.trim().toLowerCase()===c.name?.trim().toLowerCase();
 };
 const clients=combined.clients.map((c:any)=>{
  const m=members.find((x:any)=>belongsToClient(x,c));
  return m?{...c,...memberData(m,c)}:c;
 });
 for(const m of members){
  const virtualId='membership-'+m.id;
  const profile=profiles.rows.find((p:any)=>p.source_key===virtualId||(m.member_number&&p.member_number===m.member_number));
  // A membership without appointments is still a client card. Its persisted
  // profile is the source of truth when the owner archives/restores it.
  if(profile?.archived&&!profile.deleted_at)continue;
  if(!clients.some((c:any)=>belongsToClient(m,c)))
   clients.push({id:profile?.id||virtualId,name:m.customer_name,email:m.customer_email,bookedSessions:0,attendedSessions:0,attendanceDays:[],serviceTypes:[],serviceNames:[],latestDate:'',history:[],firstBooking:null,latestBookingAnswers:[],...memberData(m)});
 }
 const mail=await db.query("SELECT msg.booking_id,msg.status,msg.updated_at FROM booking_client_messages msg JOIN appointments a ON a.id=msg.booking_id WHERE a.owner=$1 AND msg.channel='email' AND msg.event_type='payment_link'",[owner]);
 const bookingMail=new Map(mail.rows.map(row=>[row.booking_id,row]));
 for(const c of clients){
  for(const visit of c.history){
   const email=bookingMail.get(visit.id);
   if(email)Object.assign(visit,{paymentEmailStatus:email.status,paymentEmailAt:email.updated_at});
   const debits=visit.bookingRequest?[]:attendance.byAppointment.get(visit.id)||[];
   const credits=debits.map(debit=>{
    const charged=debit.usage_period_start?new Date(debit.usage_period_start):null;
    const balance=balances.get(debit.membership_id);
    const scope=balance?.recurring&&charged?(charged.getTime()===new Date(balance.periodStart??0).getTime()?'Current period':'Another period'):'';
    return {plan:planNames.get(debit.membership_id)||'',periodStart:charged?.toISOString().slice(0,10)||null,scope};
   });
   Object.assign(visit,{membershipCredits:credits});
  }
  const enrollments=members.filter((m:any)=>belongsToClient(m,c));
  (c as any).currentQuestions=currentProfileQuestions({...c,membershipAnswerSources:enrollments.map((m:any)=>({at:m.created_at,rows:memberData(m,c).membershipAnswers}))},fields);
  (c as any).balances=enrollments.map((m:any)=>({...balances.get(m.id)!,periodAttended:(()=>{
    const balance=balances.get(m.id)!;
    if(!balance.recurring||!balance.periodStart||!balance.periodEnd)return null;
    const start=new Date(balance.periodStart).toISOString().slice(0,10),end=balance.periodEnd.slice(0,10);
    return c.history.filter((visit:{date:string;attended:boolean;sample?:boolean})=>visit.attended&&!visit.sample&&visit.date>=start&&visit.date<end).length;
   })(),canPause:m.billing_type==='membership'&&(m.status==='paused'||(
    !!m.initial_paid_at&&['active','past_due','expired'].includes(m.status)&&
    (!!m.stripe_subscription_id&&!!m.stripe_customer_id||!m.stripe_account_id?.startsWith('acct_')))),stripeBilling:!!m.stripe_subscription_id&&!!m.stripe_customer_id&&m.billing_type==='membership',billingAmount:Number(m.renewal_invoice_cents??m.price_cents)||0,billingInterval:m.stripe_interval_unit||m.interval_unit,billingIntervalCount:Number(m.stripe_interval_count)||1,weeklySessions:m.weekly_sessions,weeklyOverride:m.weekly_limit_override,carryCreditCount:m.carry_sessions_out,carryCredit:m.carry_credit_out}));
  (c as any).enrollmentIds=enrollments.map((m:any)=>m.id);
  (c as any).paymentEmails=enrollments.reduce((sum:number,m:any)=>sum+Number(m.emails_submitted||0),0);
  (c as any).membershipCoupons=enrollments
   .flatMap((m:any)=>{const coupon=memberData(m).membershipCoupon;return coupon?[{...coupon,membershipId:m.id,planName:m.membership_name}]:[];});
  (c as any).editToken=clientProfileEditToken(c);
 }
 return {derived,bookings:allBookingStatusRows(derived),profiles:profiles.rows,clients,formFields:fields.map((f:any)=>({id:f.id,label:f.label,type:f.type,options:Array.isArray(f.options)?f.options:[]})),registrationConfig:{bookingStandardFields:settings.bookingStandardFields,bookingQuestionOrder:settings.bookingQuestionOrder,bookingCustomFields:settings.bookingCustomFields},archived:combined.archived.filter((c:{id:string})=>!profiles.rows.some((p:any)=>p.id===c.id&&p.deleted_at))};
}
function failure(error:unknown){
 const deletionMessage=deletionErrorMessage(error);if(deletionMessage)return Response.json({error:deletionMessage},{status:409,headers:noStore});
 const message=(error as Error).message||'Client operation could not be completed.';
 const status=message==='AUTH_REQUIRED'?401:message==='BUSINESS_UNAVAILABLE'?403:
  /already exists|another client|restore this client|changed|no longer|not found|cancel .*subscription|expire .*checkout|currently being sent|confirm permanent|removed list/i.test(message)?409:
  /enter |choose |invalid |exceed|cannot |required|requires review|client name|identity unavailable|unique id|supplied membership ID|booking field answer|first and last|profile question|imported|birth date/i.test(message)?400:503;
 return Response.json({error:status===503?'Client operation could not be completed.':message==='AUTH_REQUIRED'?'Sign in to manage your clients.':message==='BUSINESS_UNAVAILABLE'?'Business workspace unavailable.':message},{status,headers:noStore});
}
export async function GET(req:Request){
 try{
  const owner=await requireOwner(req);
  const pool=getPool(),business=await businessFor(owner,pool);
  const settings=JSON.parse(business.settings_data||'{}');
  const db=await pool.connect();
  let snapshot;
  try{
   await db.query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
   snapshot=await directory(owner,db,settings);
   await db.query('COMMIT');
  }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
  const {clients,bookings,archived,formFields,registrationConfig}=snapshot;
  const url=new URL(req.url);
  if(url.searchParams.get('export')!=='xlsx'){
   await attachCardPayments(pool,{...business,owner_id:owner},clients);
   const permanentDeletions=(await pool.query('SELECT id,deleted_at FROM client_deletion_audit WHERE business_id=$1 ORDER BY deleted_at DESC',[business.id])).rows;
   return Response.json({clients,bookings,archived,permanentDeletions,formFields,registrationConfig,total:clients.length},{headers:noStore});
  }
  const id=url.searchParams.get('clientId');
  if(id&&!validClientId(id))return Response.json({error:'Invalid client.'},{status:400,headers:noStore});
  const selected=id?clients.filter(c=>c.id===id):clients;
  if(id&&!selected.length)return Response.json({error:'This client is not in the current business.'},{status:404,headers:noStore});
  const theme=resolveTheme(settings.theme,business.brand_primary,business.brand_background);
  const fullBusiness=url.searchParams.get('scope')==='business'&&!id;
  const sheets=clientWorkbookSheets(selected);
  if(fullBusiness)sheets.push(...await businessExportSheets(pool,owner,business,settings));
  const xlsx=createClientXlsx(sheets,theme.colors);
  const slug=String(business.slug||'business').replace(/[^a-zA-Z0-9_-]/g,'').slice(0,48);
  const suffix=id?'client-'+id.slice(0,10):fullBusiness?'business':'all-clients';
  const date=new Date().toISOString().slice(0,10);
  return new Response(new Uint8Array(xlsx),{headers:{
   ...noStore,'Content-Type':'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
   'Content-Disposition':'attachment; filename="SelahFlow-'+slug+'-'+suffix+'-'+date+'.xlsx"'
  }});
 }catch(error){return failure(error);}
}
export async function POST(req:Request){
 if(!validOrigin(req))return Response.json({error:'Invalid request origin.'},{status:403,headers:noStore});
 let raw='';
 try{
  raw=await req.text();
  if(raw.length>60000)throw Error('Client request exceeds the allowed size.');
  const body=JSON.parse(raw);
  if(!['create','update','archive','restore','deleteArchived','delete','replaceLegacyId','saveNote','deleteNote'].includes(body?.action))throw Error('Invalid client action.');
  const owner=await requireOwner(req),pool=getPool(),db=await pool.connect();
  try{
   await db.query('BEGIN');
   await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':clients']);
   const business=await businessFor(owner,db);
   const settings=JSON.parse(business.settings_data||'{}');
   const result=await directory(owner,db,settings);
   const id=body.clientId;
   const selected=validClientId(id)?result.clients.find(c=>c.id===id):null;
   const archived=validId(id)?result.archived.find(c=>c.id===id):null;
   const profile=validId(id)?result.profiles.find(p=>p.id===id):null;
   const client=selected||archived;
   let responseId=id;
   if(body.action==='saveNote'||body.action==='deleteNote'){
    const adding=body.action==='saveNote';
    const noteId=body.noteId;
    if(typeof noteId!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(noteId))throw Error('Invalid note ID.');
    if(adding&&(typeof body.note!=='string'||!body.note.trim()||body.note.length>1000))throw Error('Enter a note of up to 1,000 characters.');
    const savedProfile=profile||result.profiles.find(p=>p.source_key===id);
    const card=selected||result.clients.find(c=>c.id===savedProfile?.id);
    if(!validClientId(id)||!card||savedProfile?.archived||savedProfile?.deleted_at)throw Error('This client no longer exists. Refresh your directory.');
    responseId=savedProfile?.id||id;
    const existing=savedProfile?.owner_notes||[];
    const saved=existing.find((note:{id:string})=>note.id===noteId);
    const text=adding?body.note.trim():'';
    if(adding&&saved&&saved.text!==text)throw Error('This note changed. Add it again as a new note.');
    const notes=adding?(saved?existing:[{id:noteId,text,createdAt:new Date().toISOString()},...existing]):existing.filter((note:{id:string})=>note.id!==noteId);
    if(savedProfile&&(adding?!saved:!!saved)){
     const updated=(await db.query('UPDATE business_client_profiles SET owner_notes=$3::jsonb WHERE owner=$1 AND id=$2 AND NOT archived AND deleted_at IS NULL RETURNING id',[owner,responseId,JSON.stringify(notes)])).rows[0];
     if(!updated)throw Error('This client no longer exists. Refresh your directory.');
    }else if(adding&&!savedProfile){
     responseId=randomUUID();
     await db.query(`INSERT INTO business_client_profiles
      (id,owner,source_key,anchor_appointment_id,name,email,phone,date_of_birth,member_number,first_name,last_name,registration_identity,owner_notes)
      VALUES($1,$2,$3,$4,$5,$6,$7,$8::date,$9,$10,$11,$12::uuid,$13::jsonb)`,
      [responseId,owner,id,card.history?.at(-1)?.id||null,card.name,card.email||'',card.phone||'',card.dateOfBirth||null,card.memberNumber||null,card.firstName||'',card.lastName||'',card.memberNumber?await memberRegistrationIdentity(db,business.id,card.memberNumber):null,JSON.stringify(notes)]);
    }
    await db.query('COMMIT');
    return Response.json({ok:true,clientId:responseId,ownerNotes:notes},{headers:noStore});
   }else if(body.action==='replaceLegacyId'){
    if(!selected||body.oldMemberNumber!==selected.memberNumber)throw Error('This registration changed. Refresh before continuing.');
    const replacement=await replaceLegacyMemberId(db,{owner,businessId:business.id,client:selected});
    await db.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'member_id_replaced',$4)",[randomUUID(),owner,new Date().toISOString(),JSON.stringify(replacement)]);
   }else if(body.action==='update'){
    if(!selected)throw Error('This client was changed or no longer exists. Refresh your directory.');
    responseId=(await updateClientProfile(db,{owner,businessId:business.id,selected,profile,clients:result.clients,config:settings,input:body})).clientId;
   }else if(body.action==='create'){
    validateStandardRegistration(settings,'booking',body);
    const input=validateClientInput({...body,name:(String(body.firstName||'').trim()+' '+String(body.lastName||'').trim()).trim()});
    const dateOfBirth=String(body.dateOfBirth||'');
    if(dateOfBirth&&(!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth)||!Number.isFinite(Date.parse(dateOfBirth))||new Date(dateOfBirth).toISOString().slice(0,10)!==dateOfBirth||dateOfBirth>new Date().toISOString().slice(0,10)))throw Error('Enter a valid date of birth.');
    const requested=String(body.memberNumber||'').trim().toUpperCase();
    const registrationIdentity=dateOfBirth?null:randomUUID();
    const memberNumber=await issueMemberId(db,{businessId:business.id,name:input.name,firstName:body.firstName,lastName:body.lastName,dateOfBirth,registrationIdentity,requested:dateOfBirth&&requested===birthdateMemberId(input.name,dateOfBirth,body.firstName,body.lastName)?'':requested});
    const fields=customRegistrationFields(settings,'booking',null,[]);
    const registrationAnswers=sanitizeBookingAnswers(fields,body.customAnswers||{});
    const registrationFieldLabels=Object.fromEntries(fields.map((field:any)=>[field.id,field.label]));
    const duplicate=result.clients.find(c=>c.id!==id&&sameClientContact(c,input));
    if(duplicate)throw Error('Another client with that same name and email or phone already exists. Edit that client instead.');
    const removed=result.archived.find(c=>sameClientContact(c,input));
    if(removed)throw Error('This client was previously removed. Restore this client from the Removed clients section.');
    responseId=randomUUID();
    await db.query('INSERT INTO business_client_profiles(id,owner,name,email,phone,notes,member_number,date_of_birth,registration_answers,registration_field_labels,first_name,last_name,registration_identity) VALUES($1,$2,$3,$4,$5,$6,$7,$8::date,$9::jsonb,$10::jsonb,$11,$12,$13::uuid)',
     [responseId,owner,input.name,input.email,input.phone,input.notes,memberNumber||null,dateOfBirth||null,JSON.stringify(registrationAnswers),JSON.stringify(registrationFieldLabels),String(body.firstName).trim(),String(body.lastName).trim(),await memberRegistrationIdentity(db,business.id,memberNumber)]);
   }else if(body.action==='archive'){
    if(!selected||profile?.deleted_at)throw Error('Select an active client to move to Deleted clients.');
    if(profile)await db.query('UPDATE business_client_profiles SET archived=TRUE,updated_at=now() WHERE owner=$1 AND id=$2',[owner,id]);
    else{
     responseId=randomUUID();
     await db.query('INSERT INTO business_client_profiles(id,owner,source_key,anchor_appointment_id,name,email,phone,date_of_birth,member_number,registration_identity,archived) VALUES($1,$2,$3,$4,$5,$6,$7,$8::date,$9,$10::uuid,TRUE)',[responseId,owner,id,selected.history?.[0]?.id||null,selected.name,selected.email||'',selected.phone||'',selected.dateOfBirth||null,selected.memberNumber||null,selected.memberNumber?await memberRegistrationIdentity(db,business.id,selected.memberNumber):null]);
    }
   }else if(body.action==='delete'){
    await deleteOwnerClient(db,{owner,businessId:business.id,client,clientId:id,confirmPhrase:body.confirmPhrase});
   }else if(body.action==='deleteArchived'){
    const ids=body.clientIds;
    if(!Array.isArray(ids)||ids.length<1||ids.length>2000||ids.some((value:unknown)=>!validId(value))||new Set(ids).size!==ids.length)throw Error('Select valid removed clients.');
    if(body.confirmPhrase!=='DELETE REMOVED CLIENTS')throw Error('Enter DELETE REMOVED CLIENTS to confirm.');
    if(ids.some((value:string)=>result.clients.some((item:{id:string})=>item.id===value)))throw Error('One or more selected clients are not in the removed list.');
    for(const value of ids){
     const saved=result.profiles.find((p:any)=>p.id===value);
     const history=result.derived.filter((c:any)=>saved&&(c.id===saved?.source_key||c.history?.some((r:any)=>r.id===saved?.anchor_appointment_id)||saved?.member_number&&c.memberNumber===saved.member_number||sameClientContact(c,saved))).flatMap((c:any)=>c.history||[]);
     const removed=result.archived.find((c:any)=>c.id===value);
     await deleteOwnerClient(db,{owner,businessId:business.id,clientId:value,confirmPhrase:'DELETE CLIENT',client:removed?{...removed,memberNumber:saved?.member_number,dateOfBirth:dateOnly(saved?.date_of_birth),history}:null});
    }
    responseId='deleted';
   }else if(body.action==='restore'){
    if(!profile||!profile.archived||!archived)throw Error('Removed client not found.');
    const duplicate=result.clients.find(c=>sameClientContact(c,profile));
    if(duplicate)throw Error('Another client with that name and contact already exists.');
    await db.query('UPDATE business_client_profiles SET archived=FALSE,updated_at=now() WHERE owner=$1 AND id=$2',[owner,id]);
   }
   await db.query('COMMIT');
   return Response.json({ok:true,clientId:responseId},{headers:noStore});
  }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
 }catch(error){return failure(error);}
}
