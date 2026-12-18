import {invoicePaidThrough,stripeApi} from './membership-payments.mjs';
import {assertTestPayment,applyMembershipInvoice} from './stripe-checkout.mjs';
import {completeInitialMembershipCheckout} from './membership-initial-payment.mjs';
import {refreshMemberPeriod} from './membership-periods.mjs';

async function reconcileSubscription(db,member,subscriptionId,customerId,api,renewalOnly){
 const account=member.stripe_account_id,businessId=member.business_id;
 const sub=await api('subscriptions/'+encodeURIComponent(subscriptionId),{method:'GET',account});assertTestPayment(sub);
 if(sub.id!==subscriptionId||sub.customer!==customerId||sub.metadata?.membership_id!==member.id||
    sub.metadata?.selahflow_business_id!==businessId)throw Error('Stripe subscription does not match this membership.');
 if(typeof sub.latest_invoice!=='string'||renewalOnly&&(sub.status!=='active'||sub.pause_collection))return false;
 const invoice=await api('invoices/'+encodeURIComponent(sub.latest_invoice)+'?expand[]=amount_paid_off_stripe',{method:'GET',account});assertTestPayment(invoice);
 if(invoice.id!==sub.latest_invoice||invoice.customer!==sub.customer)throw Error('Stripe invoice does not match this membership.');
 if(renewalOnly&&(invoice.billing_reason!=='subscription_cycle'||new Date(invoicePaidThrough(invoice)||0)<=new Date()))return false;
 return applyMembershipInvoice(db,businessId,account,invoice,sub);
}

/** Verify an existing enrollment; never create a charge or substitute a manual receipt. */
export async function reconcileMembershipPayment(pool,{businessId,membershipId,renewalOnly=false},api=stripeApi){
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  const member=(await db.query('SELECT * FROM customer_memberships WHERE business_id=$1 AND id=$2 FOR UPDATE',[businessId,membershipId])).rows[0];
  if(!member)throw Error('Member not found.');
  if(renewalOnly&&(!['active','expired','past_due'].includes(member.status)||member.billing_type!=='membership'||
     !member.stripe_subscription_id||!member.stripe_customer_id||
     member.paid_through&&new Date(member.paid_through)>new Date())){
   await db.query('COMMIT');
   return {ok:true,verified:false,status:member.status,credited:0,sessionsLeft:0};
  }
  if(!member.stripe_account_id?.startsWith('acct_'))throw Error('This membership has no Stripe payment to verify.');
  let confirmed=false;
  if(member.billing_type==='membership'&&member.stripe_subscription_id&&member.stripe_customer_id){
   confirmed=await reconcileSubscription(db,member,member.stripe_subscription_id,member.stripe_customer_id,api,renewalOnly);
  }else{
   if(!member.stripe_checkout_session_id)throw Error('This membership has no Stripe checkout to verify.');
   const account=member.stripe_account_id;
   const checkout=await api('checkout/sessions/'+encodeURIComponent(member.stripe_checkout_session_id),{method:'GET',account});assertTestPayment(checkout);
   if(checkout.id!==member.stripe_checkout_session_id||checkout.client_reference_id!==member.id||checkout.metadata?.membership_id!==member.id||checkout.metadata?.selahflow_business_id!==businessId)throw Error('Stripe checkout does not match this membership.');
   if(checkout.status!=='complete')throw Error('Checkout is not complete. Ask the client to finish their existing checkout, then check again.');
   if(checkout.mode==='payment')confirmed=await completeInitialMembershipCheckout(db,{businessId,account,session:checkout},api);
   else if(checkout.mode==='subscription'&&typeof checkout.subscription==='string'){
    if(member.stripe_subscription_id&&member.stripe_subscription_id!==checkout.subscription)throw Error('Stripe subscription does not match this membership.');
    confirmed=await reconcileSubscription(db,member,checkout.subscription,checkout.customer,api,false);
   }
  }
  if(!confirmed&&!renewalOnly)throw Error('Stripe has not confirmed an eligible payment or free activation. No payment was recorded.');
  const current=confirmed?await refreshMemberPeriod(db,(await db.query('SELECT * FROM customer_memberships WHERE business_id=$1 AND id=$2',[businessId,membershipId])).rows[0]):member;
  await db.query('COMMIT');
  return {ok:true,verified:confirmed,status:current.status,credited:Math.max(0,current.sessions_included-member.sessions_included),sessionsLeft:Math.max(0,current.sessions_included-current.sessions_used)};
 }catch(e){await db.query('ROLLBACK');throw e;}finally{db.release();}
}


/** Recover paid renewals if the provider webhook was delayed or missed. */
export async function reconcileDueMembershipRenewals(pool,{after='',limit=10}={},api=stripeApi){
 const rows=(await pool.query(`
  SELECT m.id,m.business_id FROM customer_memberships m
  JOIN businesses b ON b.id=m.business_id AND b.status='active'
  WHERE m.id>$1 AND m.billing_type='membership' AND m.status IN ('active','expired','past_due')
   AND left(m.stripe_account_id,5)='acct_' AND m.stripe_customer_id IS NOT NULL
   AND m.stripe_subscription_id IS NOT NULL AND (m.paid_through IS NULL OR m.paid_through<=now())
  ORDER BY m.id LIMIT $2`,[after,limit])).rows;
 let recovered=0,failed=0;
 for(const row of rows){
  try{
   const result=await reconcileMembershipPayment(pool,{businessId:row.business_id,membershipId:row.id,renewalOnly:true},api);
   if(result.verified&&result.status==='active')recovered++;
  }catch{failed++;}
 }
 return {next:rows.length===limit?rows.at(-1).id:'',recovered,failed};
}
