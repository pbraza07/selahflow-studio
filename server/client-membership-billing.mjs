import {changeMembershipPause} from './membership-pause.mjs';
import {randomUUID,createHash} from 'node:crypto';
import {invoiceSubscriptionId,paymentConfigured,stripeApi} from './membership-payments.mjs';
import {assertTestPayment,checkoutUrl} from './stripe-checkout.mjs';
import {sendNotificationChannel,validEmail} from './notification-delivery.mjs';

const ref=value=>typeof value==='string'?value:value?.id;
const validRef=(value,prefix)=>typeof value==='string'&&new RegExp('^'+prefix+'_[a-zA-Z0-9_]+$').test(value);
const get={method:'GET'};
const version='2026-11-18.endive';
const signableStatuses=new Set(['active','trialing','past_due','unpaid','incomplete','paused']);
const invoiceOpen=(invoice,member)=>invoice?.status==='open'&&invoice.attempted===true&&
 invoice.collection_method==='charge_automatically'&&invoice.currency==='usd'&&invoice.amount_remaining>0&&
 ref(invoice.customer)===member.stripe_customer_id&&invoiceSubscriptionId(invoice)===member.stripe_subscription_id;
const memberScope=`SELECT m.*,b.owner_id,b.name AS business_name,b.slug,a.external_account_id
 FROM customer_memberships m JOIN businesses b ON b.id=m.business_id AND b.status='active'
 JOIN merchant_accounts a ON a.business_id=b.id AND a.provider='stripe'
 WHERE m.id=$1 AND m.billing_type='membership'`;

async function withTransaction(pool,callback){
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  const result=await callback(db);
  await db.query('COMMIT');
  return result;
 }catch(error){await db.query('ROLLBACK');throw error;}
 finally{db.release();}
}

async function stripeScope(member,api){
 const account=member?.stripe_account_id;
 if(!validRef(account,'acct')||account!==member.external_account_id||
    !validRef(member.stripe_customer_id,'cus')||!validRef(member.stripe_subscription_id,'sub'))
  throw Error('Stripe billing is unavailable for this membership.');
 const stripe=async(path,options={})=>{
  const result=await api(path,{...options,apiVersion:version,account});
  if(Array.isArray(result?.data))result.data.forEach(item=>assertTestPayment(item));
  else assertTestPayment(result);
  return result;
 };
 const sub=await stripe('subscriptions/'+member.stripe_subscription_id,get);
 if(sub.id!==member.stripe_subscription_id||ref(sub.customer)!==member.stripe_customer_id||
    sub.metadata?.membership_id!==member.id||sub.metadata?.selahflow_business_id!==member.business_id)
  throw Error('Stripe could not verify the membership billing account.');
 return {stripe,sub,customerId:member.stripe_customer_id};
}

function assertCard(card,customerId,id){
 if(card.id!==id||card.type!=='card'||ref(card.customer)!==customerId||!card.card)
  throw Error('Choose a card saved for this Stripe customer.');
}

async function completeUpdate(db,member,update,session,scope){
 if(update.completed_at||update.retired_at||session.status!=='complete')return;
 const {stripe,sub,customerId}=scope;
 if(!signableStatuses.has(sub.status))return;
 assertTestPayment(session);
 if(session.id!==update.stripe_session_id||session.mode!=='setup'||session.client_reference_id!==member.id||ref(session.customer)!==customerId||
    session.metadata?.selahflow_membership_card_update!==update.id||
    !validRef(ref(session.setup_intent),'seti'))throw Error('Stripe could not verify this card update.');
 const intent=await stripe('setup_intents/'+ref(session.setup_intent),get);
 const method=ref(intent.payment_method);
 if(intent.status!=='succeeded'||ref(intent.customer)!==customerId||
    intent.metadata?.selahflow_membership_card_update!==update.id||!validRef(method,'pm'))
  throw Error('Stripe is still verifying this card update.');
 assertCard(await stripe('payment_methods/'+method,get),customerId,method);
 await stripe('subscriptions/'+sub.id,{idempotencyKey:'membership-card-update-'+update.id,params:{default_payment_method:method}});
 await db.query('UPDATE membership_card_updates SET completed_at=now() WHERE id=$1 AND completed_at IS NULL',[update.id]);
}

export async function applyMembershipCardUpdate(db,{businessId,account,session},api=stripeApi){
 const candidate=(await db.query('SELECT membership_id FROM membership_card_updates WHERE business_id=$1 AND stripe_session_id=$2',[businessId,session.id])).rows[0];
 if(!candidate)return;
 const member=(await db.query(memberScope+' AND m.business_id=$2 AND m.stripe_account_id=$3 FOR UPDATE OF m',[candidate.membership_id,businessId,account])).rows[0];
 if(!member)return;
 const update=(await db.query('SELECT * FROM membership_card_updates WHERE membership_id=$1 AND stripe_session_id=$2',[member.id,session.id])).rows[0];
 if(!update||update.completed_at||update.retired_at)return;
 const scope=await stripeScope(member,api);
 await completeUpdate(db,member,update,session,scope);
}

export async function manageMembershipBilling(pool,{owner,id,action,method,origin,operationId,invoiceId,amountDue},api=stripeApi,send=sendNotificationChannel){
 if(action==='pause'||action==='resume')return changeMembershipPause(pool,{owner,id,action,operationId},stripeScope,api);
 if(!paymentConfigured()&&api===stripeApi)throw Error('Stripe membership billing is unavailable.');
 const result=await withTransaction(pool,async db=>{
  const member=(await db.query(memberScope+' AND b.owner_id=$2 FOR UPDATE OF m',[id,owner])).rows[0];
  const scope=await stripeScope(member,api);
  const {stripe,customerId}=scope;
  const initial=scope.sub;
  const update=(await db.query('SELECT * FROM membership_card_updates WHERE membership_id=$1 AND retired_at IS NULL ORDER BY created_at DESC LIMIT 1',[id])).rows[0];
  let openSession,completedAt=update?.completed_at;
  if(update&&!completedAt&&signableStatuses.has(initial.status)){
   openSession=await stripe('checkout/sessions/'+update.stripe_session_id,get);
   if(openSession.status==='complete'){
    await completeUpdate(db,member,update,openSession,scope);
    completedAt=(await db.query('SELECT completed_at FROM membership_card_updates WHERE id=$1',[update.id])).rows[0]?.completed_at;
   }
  }
  if(action==='send'){
   if(!signableStatuses.has(initial.status))throw Error('This Stripe subscription can no longer be updated.');
   if(!validEmail(member.customer_email))throw Error('Add a valid email to this membership before sending a link.');
   let session=openSession?.status==='open'?openSession:null;
   if(!session){
    const updateId=randomUUID();
    const tag=createHash('sha256').update(updateId).digest('hex').slice(0,8).replace(/[0-9]/g,n=>String.fromCharCode(103+Number(n)));
    session=await stripe('checkout/sessions',{idempotencyKey:'membership-card-setup-'+updateId,params:{
     mode:'setup',currency:'usd','allowed_payment_method_types[0]':'card',customer:customerId,client_reference_id:id,
     success_url:origin+'/'+member.slug+'?cardUpdate=complete',cancel_url:origin+'/'+member.slug,
     expires_at:Math.floor(Date.now()/1000)+3600,integration_identifier:'selahflow_member_card_'+tag,
     'metadata[selahflow_membership_card_update]':updateId,
     'setup_intent_data[metadata][selahflow_membership_card_update]':updateId,
     'custom_text[submit][message]':'Save this payment method for future membership payments with '+member.business_name+'.'
    }});
    checkoutUrl(session);
    await db.query('INSERT INTO membership_card_updates(id,business_id,membership_id,stripe_session_id) VALUES($1,$2,$3,$4)',[updateId,member.business_id,id,session.id]);
   }
   return {mail:{sessionId:session.id,url:checkoutUrl(session),businessId:member.business_id,email:member.customer_email,business:member.business_name}};
  }
  const sub=completedAt&&!update?.completed_at?await stripe('subscriptions/'+initial.id,get):initial;
  const customer=await stripe('customers/'+customerId,get);
  if(customer.id!==customerId||customer.deleted===true)throw Error('Stripe customer is unavailable.');
  const subscriptionDefault=ref(sub.default_payment_method);
  const customerDefault=ref(customer.invoice_settings?.default_payment_method);
  const currentDefault=subscriptionDefault||customerDefault;
  if(action==='default'||action==='remove'){
   if(!signableStatuses.has(sub.status))throw Error('This Stripe subscription can no longer be updated.');
   assertCard(await stripe('payment_methods/'+method,get),customerId,method);
   if(action==='default'){
    if(openSession?.status==='open'){
     await stripe('checkout/sessions/'+openSession.id+'/expire',{idempotencyKey:'membership-card-expire-'+openSession.id});
     await db.query('UPDATE membership_card_updates SET retired_at=now() WHERE id=$1',[update.id]);
    }
    await stripe('subscriptions/'+sub.id,{idempotencyKey:'membership-default-'+operationId,params:{default_payment_method:method}});
   }else{
    if(method===currentDefault)throw Error('Replace the default card before removing it.');
    const subscriptions=await stripe('subscriptions?customer='+customerId+'&status=all&limit=100',get);
    const invoices=await stripe('invoices?customer='+customerId+'&status=open&limit=100',get);
    if(subscriptions.has_more||invoices.has_more||
       subscriptions.data.some(s=>signableStatuses.has(s.status)&&ref(s.default_payment_method)===method)||
       invoices.data.some(i=>ref(i.default_payment_method)===method))
     throw Error('This card may still be in use by another subscription or invoice. Review it in Stripe first.');
    if(method===customerDefault){
     if(!validRef(subscriptionDefault,'pm'))throw Error('Set a replacement default card before removing this card.');
     const replacement=await stripe('payment_methods/'+subscriptionDefault,get);
     assertCard(replacement,customerId,subscriptionDefault);
     await stripe('customers/'+customerId,{idempotencyKey:'membership-customer-default-'+operationId,
      params:{'invoice_settings[default_payment_method]':subscriptionDefault}});
    }
    await stripe('payment_methods/'+method+'/detach',{idempotencyKey:'membership-card-remove-'+operationId});
   }
   return {ok:true};
  }
  const latest=ref(sub.latest_invoice);
  const invoice=validRef(latest,'in')?await stripe('invoices/'+latest,get):null;
  const canRetry=member.status!=='paused'&&!sub.pause_collection&&sub.status!=='paused'&&invoiceOpen(invoice,member);
  if(action==='retry'){
   if(!canRetry||!signableStatuses.has(sub.status)||!validRef(currentDefault,'pm'))throw Error('No failed membership invoice with a saved payment method is ready to retry.');
   if(invoice.id!==invoiceId||invoice.amount_remaining!==amountDue)throw Error('The outstanding invoice changed. Refresh billing before retrying.');
   const accountId=member.stripe_account_id;
   const account=await api('core/accounts/'+accountId+'?include%5B0%5D=configuration.merchant',
    {method:'GET',namespace:'v2',apiVersion:version});
   if(account.id!==accountId||account.configuration?.merchant?.capabilities?.card_payments?.status!=='active')
    throw Error('Stripe must verify card payments for this business before retrying the invoice.');
   const paid=await stripe('invoices/'+invoice.id+'/pay',{idempotencyKey:'membership-retry-'+invoice.id+'-'+operationId,params:{payment_method:currentDefault,off_session:true}});
   return {ok:true,paid:paid.status==='paid'};
  }
  const saved=await stripe('payment_methods?customer='+customerId+'&type=card&limit=100',get);
  const cards=(saved.data||[]).filter(card=>ref(card.customer)===customerId&&card.type==='card'&&card.card).map(card=>({
   id:card.id,brand:card.card.brand,last4:card.card.last4,month:card.card.exp_month,year:card.card.exp_year,
   isDefault:card.id===currentDefault,canRemove:card.id!==currentDefault
  }));
  return {cards,canManage:signableStatuses.has(sub.status),canRetry:canRetry&&validRef(currentDefault,'pm'),
   amountDue:canRetry?invoice.amount_remaining:null,invoiceId:canRetry?invoice.id:null,updatedAt:completedAt||null,linkOpen:openSession?.status==='open'};
 });
 if(!result.mail)return result;
 const {mail}=result;
 const delivery=await send('email',mail.email,{
  subject:'Update your membership payment method',
  text:'Use this secure Stripe link to update the card for your '+mail.business+' membership. The link is valid until the Stripe session expires. Stripe will not charge you for updating your card.',
  actions:[{label:'Update payment method',url:mail.url}],
  idempotencyKey:'member-card-update-'+mail.sessionId+'-'+operationId,trackAmbiguous:true
 },undefined,undefined,{businessId:mail.businessId,kind:'transactional-client'});
 if(delivery.status!=='submitted')throw Error(delivery.status==='unknown'?'Email delivery could not be confirmed. Check with the client before resending.':'The secure link could not be emailed. Check the membership email and sender connection.');
 return {ok:true};
}
