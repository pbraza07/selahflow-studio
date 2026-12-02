import {invoiceSubscriptionId,stripeApi} from './membership-payments.mjs';
import {refreshMemberPeriod} from './membership-periods.mjs';

/** Stop automatic collection on invoices already in progress before the pause. */
async function stopInvoiceCollection(stripe,sub,customerId,operationId){
 for(const status of ['open','draft']){
  let cursor='';
  do{
   const page=await stripe('invoices?subscription='+sub.id+'&status='+status+'&limit=100'+(cursor?'&starting_after='+cursor:''),{method:'GET'});
   if(!Array.isArray(page?.data))throw Error('Stripe could not verify existing membership invoices.');
   for(const invoice of page.data){
    if(!/^in_[A-Za-z0-9]+$/.test(invoice.id)||invoiceSubscriptionId(invoice)!==sub.id||
       (invoice.customer?.id??invoice.customer)!==customerId||invoice.status!==status)
     throw Error('Stripe could not verify an invoice for this membership.');
    if(invoice.auto_advance!==false){
     const updated=await stripe('invoices/'+invoice.id,{idempotencyKey:'membership-hold-'+operationId+'-'+invoice.id,params:{auto_advance:false}});
     if(updated.id!==invoice.id||updated.auto_advance!==false)throw Error('Stripe could not stop automatic collection for an existing invoice.');
    }
   }
   if(!page.has_more)break;
   const next=page.data.at(-1)?.id;
   if(!next||next===cursor)throw Error('Stripe could not verify the complete list of invoices.');
   cursor=next;
  }while(true);
 }
}

export async function changeMembershipPause(pool,{owner,id,action,operationId},stripeScope,api=stripeApi){
 const pause=action==='pause';
 const db=await pool.connect();
 try{
  await db.query('BEGIN');
  await db.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
  const member=(await db.query(`SELECT m.*,a.external_account_id
   FROM customer_memberships m JOIN businesses b ON b.id=m.business_id AND b.status='active'
   LEFT JOIN merchant_accounts a ON a.business_id=b.id AND a.provider='stripe'
   WHERE b.owner_id=$1 AND m.id=$2 AND m.billing_type='membership' FOR UPDATE OF m`,[owner,id])).rows[0];
  if(!member)throw Error('Choose a recurring membership from this business.');
  const eventId='membership-pause:'+operationId;
  const prior=(await db.query("SELECT data FROM events WHERE owner=$1 AND id=$2 AND kind='membership_pause'",[owner,eventId])).rows[0];
  if(prior){
   const data=JSON.parse(prior.data);
   if(data.membershipId!==id||data.action!==action)throw Error('Refresh this membership before trying again.');
  }
  if(prior||pause&&member.status==='paused'||!pause&&member.status==='active'){
   await db.query('COMMIT');
   return {ok:true,status:member.status};
  }
  if(pause?!(['active','past_due','expired'].includes(member.status)&&member.initial_paid_at):member.status!=='paused')
   throw Error('This membership cannot be '+(pause?'paused.':'resumed.'));
  if(member.stripe_subscription_id){
   const {stripe,sub,customerId}=await stripeScope(member,api);
   if(!['active','trialing','past_due','unpaid'].includes(sub.status)||sub.cancel_at_period_end||sub.cancel_at)
    throw Error('Stripe cannot '+action+' this subscription. Review its billing status in Stripe.');
   if(pause){
    await stopInvoiceCollection(stripe,sub,customerId,operationId);
    if(sub.pause_collection?.behavior!=='void'||sub.pause_collection.resumes_at){
     const saved=await stripe('subscriptions/'+sub.id,{idempotencyKey:'membership-pause-'+operationId,params:{'pause_collection[behavior]':'void'}});
     if(saved.id!==sub.id||saved.pause_collection?.behavior!=='void'||saved.pause_collection.resumes_at)
      throw Error('Stripe has not confirmed the billing pause.');
    }
    // Catch invoices created between the first invoice scan and the subscription hold.
    await stopInvoiceCollection(stripe,sub,customerId,operationId);
   }else if(sub.pause_collection){
    const saved=await stripe('subscriptions/'+sub.id,{idempotencyKey:'membership-resume-'+operationId,params:{pause_collection:''}});
    if(saved.id!==sub.id||saved.pause_collection)throw Error('Stripe has not confirmed that billing resumed.');
   }
  }else if(member.stripe_account_id?.startsWith('acct_')){
   throw Error('Stripe billing is incomplete for this membership.');
  }
  const now=new Date();
  // A prepaid cycle may have started before the periodic credit refresh ran.
  if(pause&&member.status==='active'&&member.paid_through&&new Date(member.paid_through)>now&&
    member.credit_period_end&&new Date(member.credit_period_end)<=now)await refreshMemberPeriod(db,member,now);
  const status=pause?'paused':member.paid_through&&new Date(member.paid_through)<=now?'expired':'active';
  await db.query("UPDATE customer_memberships SET status=$1,paused_credit_until=CASE WHEN $1='paused' AND paid_through IS NOT NULL THEN LEAST(paid_through,credit_period_end) END,updated_at=now() WHERE business_id=$2 AND id=$3",[status,member.business_id,id]);
  if(status==='active')await refreshMemberPeriod(db,{...member,status});
  await db.query("INSERT INTO events(id,owner,created,kind,data) VALUES($1,$2,$3,'membership_pause',$4)",
   [eventId,owner,new Date().toISOString(),JSON.stringify({membershipId:id,action,status})]);
  await db.query('COMMIT');
  return {ok:true,status};
 }catch(error){await db.query('ROLLBACK');throw error;}
 finally{db.release();}
}
