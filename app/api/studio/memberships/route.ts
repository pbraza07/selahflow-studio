import {processingFeeQuote,processingFeeRate} from '../../../../server/processing-fee.mjs';
import {setMembershipCarryover} from '../../../../server/membership-carryover.mjs';
import {assignOwnerCoupon} from '../../../../server/business-coupons.mjs';
import {deletionErrorMessage} from '../../../../server/deletion-error.mjs';
import {reconcileMembershipPayment} from '../../../../server/membership-reconciliation.mjs';
import {membershipInvitationSummary} from '../../../../server/membership-invitations.mjs';
import {accrueCashCommission} from '../../../../server/cash-commission-billing.mjs';
import {deleteOwnerMembership} from '../../../../server/owner-membership-deletion.mjs';
import {pastMemberVisits,applyPastMemberCredit} from '../../../../server/past-session-override.mjs';
import {validateWeeklySessions,membershipUsageSummary,assertWeeklyMembershipBooking,recordNonCurrentWeeklyUsage} from '../../../../server/membership-weekly.mjs';
import {applyManualPeriod} from '../../../../server/manual-membership-period.mjs';
import {membershipBillingAction} from '../../../../server/membership-billing-actions.mjs';
import {monthlyPeriod,anniversary,refreshMembershipPeriods} from '../../../../server/membership-periods.mjs';
import {membershipAllows,validateMembershipEligibility,membershipEligibilitySummary} from '../../../../server/membership-eligibility.mjs';
import {membershipRequestDetails,registerMembershipWithoutApproval} from '../../../../server/membership-requests.mjs';
import {issueMemberId,MEMBER_ID_POLICIES} from '../../../../server/member-id-policy.mjs';
import {queueMembershipPaymentEmail} from '../../../../server/membership-payment-emails.mjs';
import {deliveryProviderStatusWithConnection} from '../../../../server/notification-delivery.mjs';
import {customRegistrationFields,validateStandardRegistration} from '../../../../server/registration-questions.mjs';
import {changeMembershipGroup,requireMembershipGroup} from '../../../../server/membership-groups.mjs';
import {validateMembershipBadge} from '../../../../server/membership-badges.mjs';
import {randomUUID,randomInt} from 'node:crypto';
import {sanitizeBookingAnswers} from '../../../../server/booking-custom-fields.mjs';
import {getPool} from '../../../../server/database.mjs';
import {requireOwner} from '../../../../lib/auth';
import {validOrigin,trustedOrigin} from '../../../../server/security.mjs';
import {paymentConfigured,validateMembershipPlan,stripeApi,createStripeMerchantAccount,createStripeOnboardingLink} from '../../../../server/membership-payments.mjs';
import {planEntitlements,activeMembershipLimit} from '../../../../server/plan-entitlements.mjs';
// Manual payment confirmation and session usage are maintained in an auditable ledger.
// Stripe integration remains optional and can be revisited separately.
export const runtime='nodejs';export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store'};
async function ctx(req:Request){
 const owner=await requireOwner(req),pool=getPool();
 const row=(await pool.query("SELECT b.id,b.slug,b.name,b.member_id_policy,s.plan_code,s.status AS subscription_status FROM businesses b JOIN business_subscriptions s ON s.business_id=b.id WHERE b.owner_id=$1 AND b.status='active'",[owner])).rows[0];
 if(!row)throw Error('Business unavailable.');
 return {owner,pool,business:row};
}
function error(err:unknown){
 const deletionMessage=deletionErrorMessage(err);if(deletionMessage)return Response.json({error:deletionMessage},{status:409,headers});
 const msg=(err as Error).message||'Memberships unavailable.';
 return Response.json({error:msg==='AUTH_REQUIRED'?'Please sign in to manage memberships.':msg},
  {status:msg==='AUTH_REQUIRED'?401:/limit|allows up to|only |exceed/i.test(msg)?409:/invalid|enter |choose |required/i.test(msg)?400:503,headers});
}
export async function GET(req:Request){
 try{
  const {pool,business,owner}=await ctx(req);
  await refreshMembershipPeriods(pool,business.id);
  const ids=new URL(req.url).searchParams.get('enrollments')?.split(',').filter(Boolean)??null;
  const [plans,members,merchant,usageCounts,ledger,groups]=await Promise.all([
   pool.query('SELECT reward_every AS "rewardEvery",hidden_from_clients AS "hiddenFromClients",package_valid_days AS "packageValidDays",billing_type AS "billingType",id,name,description,interval_unit AS interval,price_cents AS "priceCents",sessions_included AS "sessionsIncluded",weekly_sessions AS "weeklySessions",group_id AS "groupId",badge,interval_count AS "intervalCount",credit_eligibility AS "creditEligibility",active FROM membership_plans WHERE business_id=$1 ORDER BY display_order,created_at DESC',[business.id]),
   pool.query("SELECT p.reward_every AS \"rewardEvery\",(SELECT count(*)::int FROM available_reward_visits v WHERE v.business_id=m.business_id AND v.membership_id=m.id) AS \"rewardVisits\",m.carry_sessions_out,m.carry_credit_out,m.weekly_limit_override,p.weekly_sessions,m.billing_type,m.id,m.price_cents,m.stripe_account_id,m.customer_name,m.customer_email,m.customer_phone,m.date_of_birth::text AS date_of_birth,m.registration_answers,m.registration_field_labels,m.created_at,m.member_number,m.sessions_included,m.sessions_used,m.plan_id,m.status,m.last_paid_at,m.initial_paid_at,m.billing_start_override,m.credit_period_start,m.credit_period_end,m.stripe_subscription_id,m.stripe_interval_unit,m.stripe_interval_count,m.paid_through,p.name AS plan_name,p.interval_unit FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id WHERE m.business_id=$1 AND ($2::text[] IS NULL OR m.id=ANY($2)) ORDER BY m.created_at DESC LIMIT CASE WHEN $2 IS NULL THEN 200 ELSE NULL END",[business.id,ids]),
   pool.query("SELECT external_account_id,charges_enabled,onboarding_complete FROM merchant_accounts WHERE business_id=$1",[business.id]),
   pool.query("SELECT membership_id,COUNT(*)::int AS recorded_sessions FROM membership_session_ledger WHERE business_id=$1 AND event_type='session_used' GROUP BY membership_id",[business.id]),
   pool.query('SELECT l.membership_id,l.appointment_id,l.event_type,l.session_delta,l.amount_cents,l.created_at,a.status AS appointment_status,a.date AS service_date,a.data::jsonb->\'services\' AS service_names FROM membership_session_ledger l LEFT JOIN appointments a ON a.id=l.appointment_id AND a.owner=(SELECT owner_id FROM businesses WHERE id=l.business_id) WHERE l.business_id=$1 ORDER BY l.created_at DESC',[business.id]),
   pool.query('SELECT id,name,badge FROM membership_groups WHERE business_id=$1 ORDER BY display_order,created_at,id',[business.id])
  ]);
  const settings=(await pool.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0]?.data;
  const catalog=typeof settings==='string'?JSON.parse(settings):settings||{};
  const coupons=(await pool.query('SELECT id,code,description,kind,value,duration,expires_at,active FROM business_coupons WHERE business_id=$1 ORDER BY created_at DESC',[business.id])).rows;
  const invitations=await membershipInvitationSummary(pool,business.id);
  const profiles=(await pool.query('SELECT member_number,registration_answers,registration_field_labels FROM business_client_profiles WHERE owner=$1 AND archived=false AND deleted_at IS NULL',[owner])).rows;
  const account=merchant.rows[0]||{};
  const individual=(await pool.query('SELECT limits FROM business_entitlement_overrides WHERE business_id=$1',[business.id])).rows[0]?.limits||{};
  const benefits=planEntitlements(business.plan_code,business.subscription_status);
  if(Number.isInteger(individual.membershipPlans))benefits.limits.membershipPlans=individual.membershipPlans;
  const emailDelivery=await deliveryProviderStatusWithConnection(pool);
  return Response.json({coupons,invitations,processingFeeBps:processingFeeRate(catalog),businessName:business.name,emailDelivery:{provider:emailDelivery.emailProvider,ready:emailDelivery.emailConfigured},memberIdPolicy:business.member_id_policy,creditOptions:{services:(catalog.services||[]).map((s:any)=>({id:s.id,name:s.name})),sessions:(catalog.bookableSessions||[]).map((s:any)=>({id:s.id,name:((catalog.services||[]).find((v:any)=>v.id===s.service)?.name||'Session')+' · '+s.date+' · '+String(Math.floor(s.start/60)).padStart(2,'0')+':'+String(s.start%60).padStart(2,'0')+(s.repeat?' (recurring series)':'')}))},plans:plans.rows.map((p:any)=>({...p,usageSummary:membershipUsageSummary(p.weeklySessions,p.sessionsIncluded,p.billingType,p.packageValidDays),creditSummary:membershipEligibilitySummary(p.creditEligibility,catalog)})),groups:groups.rows,members:members.rows.map((m:any)=>{const actual=Number(usageCounts.rows.find((u:any)=>u.membership_id===m.id)?.recorded_sessions||0);const plan=plans.rows.find((p:any)=>p.id===m.plan_id);const profile=profiles.find((p:any)=>p.member_number&&p.member_number===m.member_number);return {...m,current_profile_answers:{...m.registration_answers,...(profile?.registration_answers||{})},current_profile_labels:{...m.registration_field_labels,...(profile?.registration_field_labels||{})},badge:plan?.badge||groups.rows.find((g:any)=>g.id===plan?.groupId)?.badge||null,recorded_sessions:actual,history:ledger.rows.filter((e:any)=>e.membership_id===m.id)};}),planBenefits:benefits,
   payments:{configured:paymentConfigured(),connected:!!account.external_account_id,
    ready:paymentConfigured()&&account.charges_enabled===true&&account.onboarding_complete===true}}, {headers});
 }catch(e){return error(e);}
}
export async function POST(req:Request){
 if(!validOrigin(req))return Response.json({error:'Invalid origin.'},{status:403,headers});
 try{
  const {pool,business,owner}=await ctx(req);
  const raw=await req.text();if(raw.length>8000)throw Error('Request too large.');
  const input=JSON.parse(raw);
  if(input.nextPeriod===true)throw Error('Refresh the form and choose credit carryover on the player card.');
  if(input.action==='setCreditCarryover')return Response.json(await setMembershipCarryover(pool,{owner,businessId:business.id,id:input.id,enabled:input.enabled,count:input.count,periodEnd:input.periodEnd}),{headers});
  if(input.action==='redeemVisitReward'){
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
    const member=(await client.query('SELECT p.reward_every FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id WHERE m.id=$1 AND m.business_id=$2 FOR UPDATE OF m,p',[input.id,business.id])).rows[0];
    const visits=(await client.query('SELECT id FROM available_reward_visits WHERE business_id=$1 AND membership_id=$2 ORDER BY id',[business.id,input.id])).rows;
    if(!member?.reward_every||visits.length!==input.expectedVisits||visits.length<member.reward_every)throw Error('Reward balance changed. Refresh before recording a free service.');
    const redemption=randomUUID();
    await client.query('UPDATE membership_session_ledger SET reward_redemption=$1 WHERE business_id=$2 AND membership_id=$3 AND id=ANY($4::text[])',[redemption,business.id,input.id,visits.slice(0,member.reward_every).map((row:{id:string})=>row.id)]);
    await client.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'free_service_redeemed',$4)",[redemption,owner,new Date().toISOString(),JSON.stringify({membershipId:input.id,visits:member.reward_every})]);
    await client.query('COMMIT');return Response.json({ok:true},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='setWeeklyLimitOverride'){
   if(typeof input.id!=='string'||!/^[a-f0-9-]{36}$/i.test(input.id)||typeof input.enabled!=='boolean')throw Error('Choose a valid member and override setting.');
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
    const member=(await client.query('SELECT m.id,m.weekly_limit_override,m.billing_type,p.weekly_sessions FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id WHERE m.id=$1 AND m.business_id=$2 FOR UPDATE OF m',[input.id,business.id])).rows[0];
    if(!member)throw Error('Choose a member from this business.');
    if(input.enabled&&(member.billing_type==='package'||!member.weekly_sessions))throw Error('Choose a membership with a weekly session limit.');
    if(member.weekly_limit_override!==input.enabled){
     await client.query('UPDATE customer_memberships SET weekly_limit_override=$1,updated_at=now() WHERE id=$2 AND business_id=$3',[input.enabled,input.id,business.id]);
     await client.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'membership_weekly_limit_override',$4)",[randomUUID(),owner,new Date().toISOString(),JSON.stringify({businessId:business.id,membershipId:input.id,previous:member.weekly_limit_override,enabled:input.enabled,changedBy:owner})]);
    }
    await client.query('COMMIT');return Response.json({ok:true,weeklyLimitOverride:input.enabled},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(['sendPayment','saveCoupon','deleteCoupon','toggleCoupon','setInitialDate','syncRecurrence'].includes(input.action)){const db=await pool.connect();try{await db.query('BEGIN');await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);const result=await membershipBillingAction(db,{business,owner,input,origin:trustedOrigin(req)});await db.query('COMMIT');return Response.json(result,{headers});}catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}}
  if(input.action==='saveIdPolicy'){
   if(!MEMBER_ID_POLICIES.includes(input.policy))throw Error('Choose a valid membership ID format.');
   await pool.query('UPDATE businesses SET member_id_policy=$1 WHERE id=$2',[input.policy,business.id]);
   return Response.json({ok:true},{headers});
  }
  if(['saveGroup','removeGroup','reorderGroups'].includes(input.action)){
   const client=await pool.connect();try{await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[business.id+':membership-offers']);
    const result=await changeMembershipGroup(client,business.id,input);
    await client.query('COMMIT');return Response.json({ok:true,...result},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='reorderPlans'){
   if(!Array.isArray(input.ids)||input.ids.some((id:any)=>typeof id!=='string')||new Set(input.ids).size!==input.ids.length)throw Error('Invalid package order.');
   const client=await pool.connect();try{await client.query('BEGIN');await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[business.id+':plans']);
    const plans=(await client.query('SELECT id FROM membership_plans WHERE business_id=$1 FOR UPDATE',[business.id])).rows;
    if(plans.length!==input.ids.length||plans.some((p:any)=>!input.ids.includes(p.id)))throw Error('Package list changed. Refresh and try again.');
    for(let i=0;i<input.ids.length;i++)await client.query('UPDATE membership_plans SET display_order=$1 WHERE business_id=$2 AND id=$3',[i,business.id,input.ids[i]]);
    await client.query('COMMIT');return Response.json({ok:true},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='save'||input.action==='toggle'){
   // Serialize membership offer modifications for this business. Quotas are
   // enforced by the server against the persisted plan and existing offers.
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[business.id+':membership-offers']);
    const record=(await client.query(
     'SELECT s.plan_code,s.status FROM business_subscriptions s WHERE s.business_id=$1',
     [business.id])).rows[0];
    const individual=(await client.query('SELECT limits FROM business_entitlement_overrides WHERE business_id=$1',[business.id])).rows[0]?.limits||{};
    const limit=Number.isInteger(individual.membershipPlans)?individual.membershipPlans:activeMembershipLimit(record?.plan_code,record?.status);
    const count=Number((await client.query(
     'SELECT COUNT(*)::int AS count FROM membership_plans WHERE business_id=$1 AND active=TRUE',
     [business.id])).rows[0]?.count||0);
    if(input.action==='save'){
     const plan=validateMembershipPlan(input);const billingType=input.billingType??'membership';const intervalCount=billingType==='package'?1:Number(input.intervalCount??1);if(!Number.isInteger(intervalCount)||intervalCount<1||(intervalCount>12||plan.interval==='year'&&intervalCount>3))throw Error('Choose recurrence every 1 to 12 periods, or 1 to 3 years.');
     const settings=(await client.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0]?.data;
     const eligibility=validateMembershipEligibility(input.creditEligibility,typeof settings==='string'?JSON.parse(settings):settings||{});
     const groupId=await requireMembershipGroup(client,business.id,input.groupId);
     const badge=validateMembershipBadge(input.badge);
     const active=input.active!==false;
     if(input.hiddenFromClients!==undefined&&typeof input.hiddenFromClients!=='boolean')throw Error('Choose a valid client visibility setting.');
     const validDays=input.packageValidDays==null?null:Number(input.packageValidDays);
     if(validDays!==null&&(billingType!=='package'||!Number.isInteger(validDays)||validDays<1||validDays>3650))throw Error('Package validity must be 1 to 3650 days.');
     if(billingType==='package'&&input.weeklySessions!=null)throw Error('Packages use a fixed total session allowance.');
     const weeklySessions=validateWeeklySessions(input.weeklySessions);
     const sessionsIncluded=weeklySessions?weeklySessions*5:Number(input.sessionsIncluded??0);
     if(!Number.isInteger(sessionsIncluded)||sessionsIncluded<(billingType==='package'?1:0)||sessionsIncluded>100000)throw Error('Enter a valid session allowance.');
     const reward=input.rewardEvery??null;
     if(reward!==null&&(!Number.isInteger(reward)||reward<1||reward>10000))throw Error('Enter a reward interval between 1 and 10000 sessions.');
     if(input.id){
      if(!/^[a-f0-9-]{36}$/i.test(input.id))throw Error('Invalid membership offer.');
      const old=(await client.query(
       'SELECT active FROM membership_plans WHERE id=$1 AND business_id=$2 FOR UPDATE',
       [input.id,business.id])).rows[0];
      if(!old)throw Error('Membership offer not found for this business.');
      if(active&&!old.active&&count>=limit)
       throw Error('Your '+planEntitlements(record?.plan_code,record?.status).name+' plan allows up to '+limit+' active customer membership offers. Existing offers are preserved.');
      await client.query(
       'UPDATE membership_plans SET reward_started_at=CASE WHEN $22 AND reward_every IS NULL AND $23::integer IS NOT NULL THEN now() ELSE reward_started_at END,reward_every=CASE WHEN $22 THEN $23 ELSE reward_every END,name=$1,description=$2,interval_unit=$3,price_cents=$4,active=$5,updated_at=now(),sessions_included=$8,group_id=CASE WHEN $10 THEN $9 ELSE group_id END,badge=CASE WHEN $12 THEN $11::jsonb ELSE badge END,credit_eligibility=COALESCE($13::jsonb,credit_eligibility),interval_count=$14,weekly_sessions=CASE WHEN $16 THEN $15 ELSE weekly_sessions END,billing_type=$17,package_valid_days=CASE WHEN $18 THEN $19 ELSE package_valid_days END,hidden_from_clients=CASE WHEN $20 THEN $21 ELSE hidden_from_clients END WHERE id=$6 AND business_id=$7',
       [plan.name,plan.description,plan.interval,plan.price,active,input.id,business.id,sessionsIncluded,groupId,input.groupId!==undefined,badge?JSON.stringify(badge):null,input.badge!==undefined,eligibility?JSON.stringify(eligibility):null,intervalCount,weeklySessions,input.weeklySessions!==undefined,billingType,input.packageValidDays!==undefined,validDays,input.hiddenFromClients!==undefined,input.hiddenFromClients===true,input.rewardEvery!==undefined,reward]);
     }else{
      if(active&&count>=limit)
       throw Error('Your '+planEntitlements(record?.plan_code,record?.status).name+' plan allows up to '+limit+' active customer membership offers. Existing offers are preserved.');
      await client.query(
       'INSERT INTO membership_plans(id,business_id,name,description,interval_unit,price_cents,active,sessions_included,group_id,badge,credit_eligibility,interval_count,weekly_sessions,billing_type,package_valid_days,hidden_from_clients,reward_every,reward_started_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16,$17,now())',
       [randomUUID(),business.id,plan.name,plan.description,plan.interval,plan.price,active,sessionsIncluded,groupId,badge?JSON.stringify(badge):null,JSON.stringify(eligibility||{mode:'all',serviceIds:[],sessionIds:[]}),intervalCount,weeklySessions,billingType,validDays,input.hiddenFromClients===true,reward]);
     }
    }else{
     if(!/^[a-f0-9-]{36}$/i.test(input.id||''))throw Error('Invalid membership offer.');
     const old=(await client.query(
      'SELECT active FROM membership_plans WHERE id=$1 AND business_id=$2 FOR UPDATE',
      [input.id,business.id])).rows[0];
     if(!old)throw Error('Membership offer not found for this business.');
     if(input.active===true&&!old.active&&count>=limit)
      throw Error('Your '+planEntitlements(record?.plan_code,record?.status).name+' plan allows up to '+limit+' active customer membership offers. Existing offers are preserved.');
     await client.query(
      'UPDATE membership_plans SET active=$1,updated_at=now() WHERE id=$2 AND business_id=$3',
      [input.active===true,input.id,business.id]);
    }
    await client.query('COMMIT');
    return Response.json({ok:true,planLimit:limit},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}
   finally{client.release();}
  }
  if(input.action==='checkPayment'){
   if(!/^[a-f0-9-]{36}$/i.test(String(input.id||'')))throw Error('Invalid member.');
   return Response.json(await reconcileMembershipPayment(pool,{businessId:business.id,membershipId:input.id}),{headers});
  }
  if(input.action==='confirmManualPayment'||input.action==='renewMembership'){
   const id=String(input.id||'');
   if(!/^[a-f0-9-]{36}$/i.test(id))throw Error('Invalid member.');
   const requestId=String(input.requestId||'');
   const selectedPlanId=String(input.planId||'');
   if(!/^[a-f0-9-]{36}$/i.test(requestId))throw Error('Invalid payment request.');
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    const member=(await client.query("SELECT m.*,p.interval_unit,p.interval_count,p.sessions_included AS plan_sessions,p.price_cents FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id WHERE m.business_id=$1 AND m.id=$2 FOR UPDATE",[business.id,id])).rows[0];
    if(!member)throw Error('Member not found.');
    if(member.status==='paused')throw Error('Resume this membership before recording payment.');
    if(member.billing_type==='package'&&input.action==='renewMembership')throw Error('One-time packages cannot be renewed as memberships.');
    if(member.stripe_account_id?.startsWith('acct_'))throw Error('Stripe manages this membership payment and renewal. Do not confirm it manually.');
    if(input.action==='renewMembership'&&String(input.memberNumber||'').trim().toUpperCase()!==String(member.member_number||'').toUpperCase())throw Error('Enter the client membership number to renew.');
    if(input.action==='renewMembership'&&member.status!=='active')throw Error('Confirm the initial payment before renewing this membership.');
    if(input.action==='confirmManualPayment'&&member.status==='active')throw Error('This membership is already active. Use Renew to add another package of sessions.');
    if(!member.member_number)throw Error('Assign a member number before confirming payment.');
    const selectedPlan=input.action==='renewMembership'?(await client.query('SELECT id,sessions_included,price_cents,interval_unit,interval_count FROM membership_plans WHERE business_id=$1 AND id=$2 AND active=true',[business.id,selectedPlanId])).rows[0]:null;
    if(input.action==='renewMembership'&&!selectedPlan)throw Error('Choose an available membership package to renew.');
    const credits=Number(selectedPlan?selectedPlan.sessions_included:member.plan_sessions);
    if(!Number.isInteger(credits)||credits<1)throw Error('Membership package must include at least one session.');
    const existing=(await client.query("SELECT 1 FROM membership_session_ledger WHERE business_id=$1 AND membership_id=$2 AND appointment_id=$3 AND event_type='payment_confirmed'",[business.id,id,requestId])).rowCount;
    if(existing){await client.query('COMMIT');return Response.json({ok:true,credited:0,alreadyProcessed:true},{headers});}
    const settings=(await client.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0]?.data;
    const rate=processingFeeRate(typeof settings==='string'?JSON.parse(settings):settings);
    const quote=processingFeeQuote(Number(selectedPlan?.price_cents??member.price_cents),rate);
    if(rate&&input.expectedTotalCents!==quote.totalCents)throw Error('Review the updated membership total before confirming receipt.');
    if(input.action==='confirmManualPayment')await accrueCashCommission(client,{businessId:business.id,kind:'membership',memberNumber:member.member_number,sourceId:member.id,grossCents:quote.totalCents,eligibleCents:quote.subtotalCents});
    const allocation=await applyManualPeriod(client,{member:{...member,business_id:business.id},credits,plan:selectedPlan||member});
    const paymentMethod=input.paymentMethod??'Recorded by the business';
    if(!['Cash','Zelle','Other offline payment','Recorded by the business'].includes(paymentMethod))throw Error('Choose a valid payment method.');
    const paymentId=randomUUID();
    await client.query("INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta,amount_cents) VALUES($1,$2,$3,$4,'payment_confirmed',$5,$6)",[paymentId,business.id,id,requestId,allocation.allocated,quote.totalCents]);
    await client.query('UPDATE customer_memberships SET plan_id=COALESCE($1,plan_id),price_cents=COALESCE($2,price_cents) WHERE business_id=$3 AND id=$4',[selectedPlan?.id||null,selectedPlan?.price_cents??null,business.id,id]);
    await client.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,(SELECT owner_id FROM businesses WHERE id=$2),$3,'membership_payment',$4)",[randomUUID(),business.id,new Date().toISOString(),JSON.stringify({membershipId:id,memberNumber:member.member_number,requestId,paymentMethod,amountCents:quote.totalCents,processingFeeCents:quote.feeCents,renewal:input.action==='renewMembership'})]);
    await queueMembershipPaymentEmail(client,{businessId:business.id,paymentId,paymentMethod,origin:trustedOrigin(req),renewal:input.action==='renewMembership'});
    await client.query('COMMIT');
    return Response.json({ok:true,credited:credits,confirmationEmail:'queued'},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(['pastMemberVisits','applyPastMemberCredit','applyCalendarCredit'].includes(input.action)){
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    let enrollmentId=String(input.id||'');
    const fromCalendar=input.action==='applyCalendarCredit';
    if(fromCalendar){
     const number=String(input.memberNumber||'').trim().toUpperCase();
     if(!number)throw Error('Enter the client’s member ID.');
     const matches=(await client.query("SELECT m.id,p.name FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id WHERE m.business_id=$1 AND m.member_number=$2 AND (m.status='active' OR (m.status='paused' AND m.paused_credit_until>now()) OR EXISTS(SELECT 1 FROM membership_session_ledger l WHERE l.membership_id=m.id AND l.appointment_id=$3 AND l.event_type='session_used')) ORDER BY p.name,m.id",[business.id,number,String(input.appointmentId||'')])).rows;
     if(!matches.length)throw Error('No active membership found for this member ID.');
     if(matches.length>1&&!enrollmentId){await client.query('COMMIT');return Response.json({plans:matches},{headers});}
     enrollmentId=enrollmentId||matches[0].id;
     if(!matches.some((m:{id:string})=>m.id===enrollmentId))throw Error('Select a membership belonging to this member ID.');
    }
    const options={owner,businessId:business.id,id:enrollmentId,linkUnassigned:fromCalendar,appointmentId:String(input.appointmentId||''),reason:input.reason,attendance:input.attendance};
    const result=input.action==='pastMemberVisits'?{visits:await pastMemberVisits(client,options)}:await applyPastMemberCredit(client,options);
    await client.query('COMMIT');return Response.json(result,{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='recordSession'){
   const id=String(input.id||''),appointmentId=String(input.appointmentId||'').trim();
   if(!/^[a-f0-9-]{36}$/i.test(id))throw Error('Choose a member.');
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
    const member=(await client.query('SELECT m.id,m.business_id,m.credit_period_start,m.credit_period_end,m.member_number,m.sessions_included,m.sessions_used,m.status,p.credit_eligibility FROM customer_memberships m JOIN membership_plans p ON p.id=m.plan_id AND p.business_id=m.business_id WHERE m.business_id=$1 AND m.id=$2 FOR UPDATE OF m',[business.id,id])).rows[0];
    if(!member||member.status!=='active'||!member.member_number)throw Error('An active member is required.');
    const visits=(await client.query("SELECT a.id,a.date,a.data FROM appointments a JOIN businesses b ON b.owner_id=a.owner WHERE b.id=$1 AND a.status IN ('Completed','Attended') AND ($2='' OR a.id=$2) ORDER BY a.date ASC",[business.id,appointmentId])).rows;
    const unrecorded=[] as typeof visits;
    for(const v of visits){try{const d=typeof v.data==='string'?JSON.parse(v.data):v.data||{};if(d.membershipCreditAllowed!==false&&membershipAllows(member.credit_eligibility,{serviceIds:d.serviceIds||[],sessionId:d.sessionId})&&String(d.memberNumber||'').toUpperCase()===String(member.member_number).toUpperCase()){const found=await client.query("SELECT 1 FROM membership_session_ledger WHERE business_id=$1 AND appointment_id=$2 AND event_type='session_used'",[business.id,v.id]);if(!found.rowCount)unrecorded.push(v);}}catch{}}
    const selected=unrecorded[0];
    if(!selected)throw Error('No unrecorded completed visits found for this member.');
    const outsideCurrent=!!member.credit_period_start&&!!member.credit_period_end&&(
     selected.date<new Date(member.credit_period_start).toISOString().slice(0,10)||selected.date>=new Date(member.credit_period_end).toISOString().slice(0,10));
    const allowance=await assertWeeklyMembershipBooking(client,{owner,memberNumber:member.member_number,membershipId:id,date:selected.date,
     excludeIds:[selected.id],existingAppointmentId:selected.id,allocateMonth:outsideCurrent});
    if(!(outsideCurrent&&allowance?.monthlyAllocation)&&member.sessions_used>=member.sessions_included)throw Error('No sessions remaining.');
    const info=typeof selected.data==='string'?JSON.parse(selected.data):selected.data||{};
    if(info.memberNumber!==member.member_number)throw Error('Appointment member number does not match.');
    await client.query("INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta) VALUES($1,$2,$3,$4,'session_used',-1)",[randomUUID(),business.id,id,selected.id]);
    if(!await recordNonCurrentWeeklyUsage(client,{member,appointmentId:selected.id,date:selected.date,allocation:allowance?.monthlyAllocation}))await client.query('UPDATE customer_memberships SET sessions_used=sessions_used+1,updated_at=now() WHERE id=$1 AND business_id=$2',[id,business.id]);
    await client.query('COMMIT');return Response.json({ok:true},{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='deleteMember'){
   if(input.confirmPhrase!=='DELETE')throw Error('Type DELETE to confirm membership deletion and cancellation of recurring billing.');
   const id=String(input.id||'');
   if(!/^[a-f0-9-]{36}$/i.test(id))throw Error('Invalid member.');
   const client=await pool.connect();
   try{
    await client.query('BEGIN');
    const removed=await deleteOwnerMembership(client,{owner,businessId:business.id,id,cancelRecurringBilling:true});
    await client.query('COMMIT');
    return Response.json(removed,{headers});
   }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  }
  if(input.action==='assignMember'){
   if(!String(input.firstName||'').trim()||!String(input.lastName||'').trim()||!input.dateOfBirth||!String(input.email||'').trim()){
    const settings=(await pool.query('SELECT data FROM settings WHERE owner=$1',[owner])).rows[0]?.data;
    const config=typeof settings==='string'?JSON.parse(settings):settings||{};
    if(!/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(input.requestId||''))throw Error('Invalid registration reference. Refresh and try again.');
    const details=membershipRequestDetails(config,input);
    const result=await registerMembershipWithoutApproval(pool,{businessId:business.id,ownerId:owner,planId:String(input.planId||''),requestId:input.requestId,details});
    return Response.json(result,{headers});
   }

   const name=String(input.name||'').trim(),email=String(input.email||'').trim().toLowerCase(),planId=String(input.planId||'');
   if(name.length<2||name.length>100||!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))throw Error('Enter a valid member name and email.');
   const phone=String(input.phone||'').trim().slice(0,40);
   const dob=String(input.dateOfBirth||'');
   if(!/^\d{4}-\d{2}-\d{2}$/.test(dob)||!Number.isFinite(Date.parse(dob))||new Date(dob).toISOString().slice(0,10)!==dob||dob>new Date().toISOString().slice(0,10))throw Error('Enter a valid date of birth.');
   const settings=(await pool.query('SELECT data FROM settings WHERE owner=(SELECT owner_id FROM businesses WHERE id=$1)',[business.id])).rows[0]?.data;
   const config=typeof settings==='string'?JSON.parse(settings):settings||{};
   validateStandardRegistration(config,'membership',input);
   const membershipFields=customRegistrationFields(config,'membership');
   const customAnswers=sanitizeBookingAnswers(membershipFields,input.customAnswers||{});
   const fieldLabels=Object.fromEntries(membershipFields.map((field:any)=>[field.id,field.label]));
   const parts=name.split(/\s+/),initials=(parts[0][0]+(parts.length>1?parts[parts.length-1][0]:'X')).toUpperCase().replace(/[^A-Z]/g,'X');
   const plan=(await pool.query('SELECT id,price_cents,sessions_included FROM membership_plans WHERE business_id=$1 AND id=$2',[business.id,planId])).rows[0];
   if(!plan)throw Error('Choose a membership package for this business.');
   // A client has one permanent ID per business, independent of their membership package.
   // Serialize enrollment checks by business and normalized identity to avoid concurrent duplicate IDs.
   const normalizedName=name.normalize('NFKC').trim().replace(/\s+/g,' ').toLowerCase();
   const identityKey=business.id+'|'+normalizedName+'|'+dob;
   const identityLock=await pool.connect();
   try{
    await identityLock.query('BEGIN');
    await identityLock.query('SELECT pg_advisory_xact_lock(hashtext($1),hashtext($2))',[business.id,identityKey]);
    const prior=await identityLock.query("SELECT id,member_number,status,customer_name,customer_email,date_of_birth FROM customer_memberships WHERE business_id=$1 AND ((lower(trim(regexp_replace(customer_name,'\\s+',' ','g')))=$2 AND date_of_birth=$3::date) OR (lower(trim(regexp_replace(customer_name,'\\s+',' ','g')))=$2 AND lower(trim(customer_email))=$4)) ORDER BY created_at ASC NULLS LAST,id ASC LIMIT 1",[business.id,normalizedName,dob,email]);
    if(prior.rows[0]){
     if(input.couponCode)throw Error("This member already exists. Apply the coupon using Send for Payment on their enrollment.");
     if(prior.rows[0].date_of_birth&&new Date(prior.rows[0].date_of_birth).toISOString().slice(0,10)!==dob)throw Error('A member with this name and email already exists with a different birth date. Review the existing profile.');
     await identityLock.query("UPDATE customer_memberships SET customer_phone=CASE WHEN $1<>'' THEN $1 ELSE customer_phone END,registration_answers=CASE WHEN registration_answers='{}'::jsonb THEN $2::jsonb ELSE registration_answers END,registration_field_labels=CASE WHEN registration_field_labels='{}'::jsonb THEN $3::jsonb ELSE registration_field_labels END,updated_at=now() WHERE id=$4 AND business_id=$5",[phone,JSON.stringify(customAnswers),JSON.stringify(fieldLabels),prior.rows[0].id,business.id]);
     await identityLock.query('COMMIT');
     return Response.json({ok:true,existingMember:true,memberNumber:prior.rows[0].member_number,paymentStatus:prior.rows[0].status,message:'This client is already registered. Use their existing membership ID for activation or renewal.'},{headers});
    }
   for(let attempt=0;attempt<1;attempt++){
    const requested=String(input.memberNumber||'').trim().toUpperCase();
    const number=await issueMemberId(identityLock,{businessId:business.id,name,firstName:input.firstName,lastName:input.lastName,dateOfBirth:dob,requested});
    const result=await identityLock.query("INSERT INTO customer_memberships(id,business_id,plan_id,price_cents,customer_name,customer_email,status,stripe_account_id,member_number,sessions_included,sessions_used,date_of_birth,customer_phone,registration_answers,registration_field_labels) VALUES($1,$2,$3,$4,$5,$6,'pending_payment','',$7,$8,0,$9,$10,$11::jsonb,$12::jsonb) ON CONFLICT DO NOTHING RETURNING id,member_number",[randomUUID(),business.id,plan.id,plan.price_cents,name,email,number,0,dob,phone,JSON.stringify(customAnswers),JSON.stringify(fieldLabels)]);
    if(result.rows[0]){
     if(input.couponCode)await assignOwnerCoupon(identityLock,business.id,result.rows[0].id,input.couponCode);
     const matchingProfile=(await identityLock.query(
      "SELECT id FROM business_client_profiles WHERE owner=(SELECT owner_id FROM businesses WHERE id=$1) AND deleted_at IS NULL AND (member_number=$2 OR (member_number IS NULL AND lower(trim(name))=$3 AND lower(trim(email))=$4)) ORDER BY CASE WHEN member_number=$2 THEN 0 ELSE 1 END,created_at ASC LIMIT 1 FOR UPDATE",
      [business.id,number,normalizedName,email]
     )).rows[0];
     if(matchingProfile){
      await identityLock.query("UPDATE business_client_profiles SET member_number=$1,date_of_birth=COALESCE(date_of_birth,$2::date),phone=CASE WHEN trim(phone)='' THEN $3 ELSE phone END,updated_at=now() WHERE id=$4",[number,dob,phone,matchingProfile.id]);
     }else{
      await identityLock.query("INSERT INTO business_client_profiles(id,owner,name,email,phone,notes,import_columns,member_number,date_of_birth) VALUES($1,(SELECT owner_id FROM businesses WHERE id=$2),$3,$4,$5,$6,$7::jsonb,$8,$9::date)",[randomUUID(),business.id,name,email,phone,'Membership registration',JSON.stringify({}),number,dob]);
     }
     await identityLock.query('COMMIT');
     return Response.json({ok:true,memberNumber:number,paymentStatus:'pending_payment'},{headers});
    }
    if(requested)throw Error('This membership number is already in use.');
   }
   throw Error('Unable to allocate a unique membership number.');
   }catch(e){await identityLock.query('ROLLBACK');throw e;}finally{identityLock.release();}
  }
  if(input.action==='updateMember'){
   const id=String(input.id||''),planId=String(input.planId||'');
   const plan=(await pool.query('SELECT id,sessions_included FROM membership_plans WHERE business_id=$1 AND id=$2',[business.id,planId])).rows[0];
   if(!plan)throw Error('Choose a valid membership package.');
   const member=(await pool.query('SELECT id,sessions_used,status FROM customer_memberships WHERE business_id=$1 AND id=$2',[business.id,id])).rows[0];
   if(!member)throw Error('Member not found.');
   if(member.status==='paused')throw Error('Resume the membership before changing its credit allocation.');
   const used=Number(input.sessionsUsed),included=Number(input.sessionsIncluded);
   if(!Number.isInteger(used)||!Number.isInteger(included)||used<0||included<0||included>100000||used>included)throw Error('Enter valid sessions used and included.');
   const updated=await pool.query("UPDATE customer_memberships SET plan_id=$1,sessions_used=$2,sessions_included=$3,updated_at=now() WHERE business_id=$4 AND id=$5 AND status<>'paused' RETURNING id",[planId,used,included,business.id,id]);
   if(!updated.rowCount)throw Error('Membership changed. Refresh before editing credits.');
   return Response.json({ok:true},{headers});
  }
  if(input.action==='connect'){
   if(!paymentConfigured())throw Error('Stripe payments require STRIPE_SECRET_KEY and STRIPE_CONNECT_WEBHOOK_SECRET in the SelahFlow Render environment before enrollment can accept money.');
   const current=(await pool.query('SELECT external_account_id FROM merchant_accounts WHERE business_id=$1',[business.id])).rows[0];
   let accountId=current?.external_account_id;
   if(!accountId){
    const created=await createStripeMerchantAccount(business,input.email);
    accountId=created.id;
    await pool.query("INSERT INTO merchant_accounts(business_id,provider,external_account_id) VALUES($1,'stripe',$2) ON CONFLICT(business_id) DO UPDATE SET external_account_id=excluded.external_account_id",
     [business.id,accountId]);
   }
   const origin=trustedOrigin(req);
   const link=await createStripeOnboardingLink(accountId,
    origin+'/studio/'+business.slug+'?stripe=connected',
    origin+'/studio/'+business.slug+'?stripe=retry');
   return Response.json({url:link.url},{headers});
  }
  if(input.action==='verify'){
   if(!paymentConfigured())throw Error('Stripe payments are not yet configured.');
   const account=(await pool.query('SELECT external_account_id FROM merchant_accounts WHERE business_id=$1',[business.id])).rows[0];
   if(!account?.external_account_id)throw Error('Connect Stripe before verifying payments.');
   const info=await stripeApi('accounts/'+account.external_account_id,{method:'GET'});
   const ready=info.charges_enabled===true&&info.details_submitted===true;
   await pool.query('UPDATE merchant_accounts SET charges_enabled=$1,onboarding_complete=$2,updated_at=now() WHERE business_id=$3',
    [info.charges_enabled===true,info.details_submitted===true,business.id]);
   return Response.json({ok:true,ready},{headers});
  }
  throw Error('Invalid membership action.');
 }catch(e){return error(e);}
}
