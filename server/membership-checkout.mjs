import {processingFeeQuote,processingFeeRate} from './processing-fee.mjs';
import {reserveCommission,attachCommissionSession} from './first-customer-commissions.mjs';
import {checkoutCoupon,checkoutOwnerCoupon} from './business-coupons.mjs';
import {anniversary} from './membership-periods.mjs';
import {createHash} from 'node:crypto';
import {issueMemberId,memberRegistrationIdentity} from './member-id-policy.mjs';
import {ensureMemberBookingIdentity} from './shared-member-identity.mjs';
import {membershipRequestDetails} from './membership-requests.mjs';
import {stripeApi} from './membership-payments.mjs';
import {readyMerchant,assertTestPayment,checkoutUrl} from './stripe-checkout.mjs';

export async function startMembershipCheckout(pool,body,origin,api=stripeApi,{invitedMembershipId=null}={}){
 if(!/^[a-f0-9-]{36}$/i.test(body.requestId||''))throw Error('Invalid request identifier. Refresh and try again.');
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  const business=(await db.query("SELECT b.id,b.owner_id,b.name,b.slug,s.data FROM businesses b LEFT JOIN settings s ON s.owner=b.owner_id WHERE b.slug=$1 AND b.status='active'",[body.slug])).rows[0];
  if(!business)throw Error('Business unavailable.');
  const plan=(await db.query('SELECT * FROM membership_plans WHERE id=$1 AND business_id=$2 AND active=true AND (hidden_from_clients=false OR EXISTS(SELECT 1 FROM customer_memberships m WHERE m.id=$3 AND m.plan_id=membership_plans.id AND m.business_id=membership_plans.business_id)) FOR SHARE',[body.planId,business.id,invitedMembershipId])).rows[0];
  if(!plan)throw Error('Choose an available membership.');
  const oneTime=plan.billing_type==='package';
  if(body.termsAccepted!==true||!oneTime&&body.recurringAccepted!==true)throw Error('Please accept recurring billing and membership terms.');
  const config=typeof business.data==='string'?JSON.parse(business.data):business.data||{};
  const details=membershipRequestDetails(config,body);
  const name=details.name,email=details.email.toLowerCase(),dob=details.dateOfBirth;
  const couponCode=String(body.couponCode||'').trim().toUpperCase();
  // Serialize enrollment for the same identity, including retries with a fresh browser request ID.
  const number=await issueMemberId(db,{businessId:business.id,name,firstName:details.firstName,lastName:details.lastName,dateOfBirth:dob,requested:body.memberNumber,registrationIdentity:details.registrationIdentity||null});
  details.registrationIdentity=await memberRegistrationIdentity(db,business.id,number);
  const fingerprint=createHash('sha256').update(JSON.stringify({plan:plan.id,couponCode,name:name.toLowerCase().replace(/\s+/g,' '),email,dob,...(details.registrationIdentity?{registrationIdentity:details.registrationIdentity}:{})})).digest('hex');
  let member=(await db.query('SELECT * FROM customer_memberships WHERE business_id=$1 AND member_number=$2 FOR UPDATE',[business.id,number])).rows[0];
  // A pending offline registration may transition into Stripe without approval.
  // Only the matching member identity, selected plan and unchanged price qualify.
  const unpaidRegistration=!!(member&&member.status==='pending_payment'&&!member.stripe_signup_fingerprint&&!member.stripe_checkout_session_id&&!member.stripe_account_id);
  if(member&&(member.status!=='pending_payment'||!unpaidRegistration&&member.stripe_signup_fingerprint!==fingerprint))
   throw Error('This client already has a membership or another enrollment. Contact the business to manage it.');
  if(member&&(Number(member.price_cents)!==Number(plan.price_cents)||!unpaidRegistration&&(member.stripe_interval_unit!==plan.interval_unit||Number(member.stripe_sessions_per_period)!==Number(plan.sessions_included))))
   throw Error('This package changed after registration. Contact the business before paying.');
  if(unpaidRegistration&&(member.plan_id!==plan.id||String(member.customer_name).trim().toLowerCase()!==name.trim().toLowerCase()||
    String(member.customer_email).trim().toLowerCase()!==email||(member.date_of_birth?new Date(member.date_of_birth).toISOString().slice(0,10):null)!==dob))
   throw Error('Registration identity or package does not match. Contact the business.');
  const account=await readyMerchant(db,business.id,api);
  if(member&&!unpaidRegistration&&member.stripe_account_id!==account)throw Error('The payment account changed. Contact the business.');
  if(unpaidRegistration){
   await db.query("UPDATE customer_memberships SET stripe_account_id=$1,stripe_signup_fingerprint=$2,stripe_interval_unit=$3,stripe_sessions_per_period=$4,updated_at=now() WHERE id=$5 AND business_id=$6 AND status='pending_payment' AND stripe_account_id=''",[account,fingerprint,plan.interval_unit,plan.sessions_included,member.id,business.id]);
   member={...member,stripe_account_id:account,stripe_signup_fingerprint:fingerprint,stripe_interval_unit:plan.interval_unit,stripe_sessions_per_period:plan.sessions_included};
  }
  if(!member){
   const labels=details.fieldLabels||{};
   member=(await db.query("INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,status,stripe_account_id,price_cents,date_of_birth,customer_phone,registration_answers,registration_field_labels,member_number,stripe_sessions_per_period,stripe_signup_fingerprint,stripe_interval_unit,registration_identity) VALUES($1,$2,$3,$4,$5,'pending_payment',$6,$7,$8::date,$9,$10::jsonb,$11::jsonb,$12,$13,$14,$15,$16::uuid) RETURNING *",[body.requestId,business.id,plan.id,name,email,account,plan.price_cents,dob,details.phone,JSON.stringify(details.customAnswers||{}),JSON.stringify(labels),number,plan.sessions_included,fingerprint,plan.interval_unit,details.registrationIdentity||null])).rows[0];
  }
  // Direct Stripe signups get the same Unique ID and directory record as
  // first-time booking and unpaid membership registration, before checkout.
  await ensureMemberBookingIdentity(db,{businessId:business.id,ownerId:business.owner_id,
   firstName:details.firstName,lastName:details.lastName,email,dateOfBirth:dob,
   phone:details.phone,registrationIdentity:details.registrationIdentity||null,memberNumber:number,customAnswers:details.customAnswers,
   source:'Membership signup · secure checkout'});
  if(member?.stripe_checkout_session_id){
   const previous=await api('checkout/sessions/'+member.stripe_checkout_session_id,{method:'GET',account});assertTestPayment(previous);
   if(previous.status==='open'){await db.query('COMMIT');return {checkoutUrl:checkoutUrl(previous)};}
   if(previous.status!=='expired'){await db.query('COMMIT');return {returnUrl:origin+'/membership/'+business.slug+'?checkout=success&session_id='+encodeURIComponent(previous.id)};}
  }
  const coupon=member.owner_coupon?await checkoutOwnerCoupon(member.owner_coupon,member,account,api):await checkoutCoupon(db,business.id,couponCode,Number(member.price_cents),account,api);
  {
   const originalCents=Number(member.price_cents);
   const snapshot=coupon?{code:coupon.code,originalCents,discountCents:originalCents-coupon.total,totalCents:coupon.total,duration:coupon.duration}:null;
   await db.query('UPDATE customer_memberships SET applied_coupon=$1::jsonb WHERE business_id=$2 AND id=$3',[snapshot?JSON.stringify(snapshot):null,business.id,member.id]);
  }
  const feeRate=processingFeeRate(config);
  const regular=processingFeeQuote(Number(member.price_cents),feeRate);
  const first=processingFeeQuote(coupon?.total??Number(member.price_cents),feeRate);
  const renewal=coupon?.duration==='forever'?first:regular;
  if(feeRate&&(body.expectedTotalCents!==first.totalCents||!oneTime&&body.expectedRenewalCents!==renewal.totalCents))
   throw Error('The membership total changed. Refresh and review the fees before continuing.');
  const count=Number(plan.interval_count)||1;
  let anchor=null;if(member.billing_start_override){const start=new Date((member.billing_start_override instanceof Date?member.billing_start_override.toISOString():String(member.billing_start_override)).slice(0,10)+'T12:00:00Z');let n=1;while(anniversary(start,n)<=new Date())n++;anchor=Math.floor(anniversary(start,n).getTime()/1000);}
  const commission=await reserveCommission(db,{businessId:business.id,kind:'membership',memberNumber:number,sourceId:member.id,account,grossCents:first.totalCents,eligibleCents:first.subtotalCents},api);
  const initialPayment=oneTime||!!commission||member.stripe_initial_checkout_mode==='payment';
  if(initialPayment&&!oneTime&&!member.stripe_renewal_product_id){const product=await api('products',{account,idempotencyKey:'membership-renewal-product-'+member.id,params:{name:business.name+' · '+plan.name,'metadata[membership_id]':member.id}});if(!/^prod_[A-Za-z0-9]+$/.test(product.id||''))throw Error('Stripe renewal product unavailable.');member.stripe_renewal_product_id=product.id;}
  let stripeCoupon=coupon?.stripe_coupon_id;
  const subscriptionCents=feeRate?renewal.totalCents:Number(member.price_cents);
  if(feeRate){
   stripeCoupon=null;
   const reduction=subscriptionCents-first.totalCents;
   if(!initialPayment&&reduction>0){
    const adjusted=await api('coupons',{account,idempotencyKey:'membership-fee-discount-'+member.id+'-'+reduction,params:{currency:'usd',amount_off:reduction,duration:'once',name:coupon.code}});
    if(!adjusted.id)throw Error('Stripe could not apply this discount.');
    stripeCoupon=adjusted.id;
   }
  }
  const params={
   mode:'subscription','allowed_payment_method_types[0]':'card','line_items[0][quantity]':'1',
   'line_items[0][price_data][currency]':'usd','line_items[0][price_data][unit_amount]':String(subscriptionCents),
   'line_items[0][price_data][recurring][interval]':member.stripe_interval_unit,'line_items[0][price_data][recurring][interval_count]':String(count),
   ...(stripeCoupon?{'discounts[0][coupon]':stripeCoupon}:{}),
   
   'line_items[0][price_data][product_data][name]':business.name+' · '+plan.name,
   ...(feeRate?{'line_items[0][price_data][product_data][description]':'Total includes the processing fee for all payment methods.'}:{}),
   ...(email?{customer_email:email}:{}),client_reference_id:member.id,
   'metadata[membership_id]':member.id,'metadata[selahflow_business_id]':business.id,
   'subscription_data[metadata][membership_id]':member.id,'subscription_data[metadata][selahflow_business_id]':business.id,
   'payment_method_collection':coupon?.total===0&&coupon?.duration==='forever'?'if_required':'always',success_url:origin+'/membership/'+business.slug+'?checkout=success&session_id={CHECKOUT_SESSION_ID}',
   cancel_url:origin+'/membership/'+business.slug+'?checkout=cancelled'
  };
  if(initialPayment){
   if(feeRate){
    delete params['discounts[0][coupon]'];
    params['line_items[0][price_data][unit_amount]']=String(first.subtotalCents);
    if(first.feeCents)Object.assign(params,{
     'line_items[1][quantity]':1,'line_items[1][price_data][currency]':'usd',
     'line_items[1][price_data][unit_amount]':first.feeCents,'line_items[1][price_data][product_data][name]':'Processing fee'
    });
   }
   for(const key of Object.keys(params))if(key.startsWith('subscription_data[')||key.includes('[recurring]')||key==='payment_method_collection')delete params[key];
   Object.assign(params,{mode:'payment',customer_creation:'always','payment_intent_data[setup_future_usage]':'off_session',
    'metadata[membership_initial]':'true','payment_intent_data[metadata][membership_id]':member.id,'payment_intent_data[metadata][selahflow_business_id]':business.id,
    'custom_text[submit][message]':'You authorize '+business.name+' to save this card for recurring membership payments of $'+(renewal.totalCents/100).toFixed(2)+' every '+count+' '+member.stripe_interval_unit+'(s), starting after the initial paid period, until cancelled through the business. No second payment is due today.',
    ...(commission?{'payment_intent_data[application_fee_amount]':commission.fee_cents,'metadata[commission_claim_id]':commission.id}:{})});
  }
  if(oneTime){
   delete params['payment_intent_data[setup_future_usage]'];
   params['metadata[one_time_package]']='true';
   params['custom_text[submit][message]']='One-time service package payment. No automatic renewal. '+(member.package_valid_days?'Use sessions within '+member.package_valid_days+' days after payment.':'Session credits remain until used.');
  }
  if(oneTime&&coupon?.total===0){
   for(const key of Object.keys(params))if(key.startsWith('payment_intent_data['))delete params[key];
   params['custom_text[submit][message]']='Free service package. No payment or subscription. '+(member.package_valid_days?'Use sessions within '+member.package_valid_days+' days after activation.':'Session credits remain until used.');
  }
  const session=await api('checkout/sessions',{account,idempotencyKey:'membership-'+member.id+'-'+(member.stripe_checkout_session_id||'initial'),params});
  assertTestPayment(session);const url=checkoutUrl(session);
  await attachCommissionSession(db,commission,session);
  await db.query('UPDATE customer_memberships SET stripe_initial_checkout_mode=$1,stripe_renewal_product_id=$2,stripe_renewal_coupon_id=$3,stripe_recurring_authorized_at=CASE WHEN billing_type=\'package\' THEN NULL ELSE COALESCE(stripe_recurring_authorized_at,now()) END WHERE id=$4 AND business_id=$5',[initialPayment?'payment':'subscription',member.stripe_renewal_product_id||null,!feeRate&&coupon?.duration==='forever'?coupon.stripe_coupon_id:null,member.id,business.id]);
  await db.query('UPDATE customer_memberships SET stripe_checkout_session_id=$1,stripe_interval_count=$4,first_invoice_cents=$5,renewal_invoice_cents=$6,updated_at=now() WHERE id=$2 AND business_id=$3',[session.id,member.id,business.id,count,first.totalCents,renewal.totalCents]);
  await db.query('COMMIT');return {checkoutUrl:url};
 }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
}
