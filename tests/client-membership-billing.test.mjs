import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {manageMembershipBilling,applyMembershipCardUpdate} from '../server/client-membership-billing.mjs';

test('owner-scoped Stripe card setup, default update, removal, and failed invoice retry',async()=>{
 const pg=new PGlite();
 try{
  for(const file of (await readdir(new URL('../migrations/',import.meta.url))).filter(name=>name.endsWith('.sql')).sort())
   await pg.exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
  await pg.exec(`
   INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','fixture'),('other','other@example.test','fixture');
   INSERT INTO businesses(id,owner_id,slug,name) VALUES('business','owner','test-club','Test Club');
   INSERT INTO merchant_accounts(business_id,provider,external_account_id) VALUES('business','stripe','acct_connected');
   INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit) VALUES('plan','business','Monthly',15000,'month');
   INSERT INTO customer_memberships(id,business_id,plan_id,stripe_account_id,customer_name,customer_email,member_number,price_cents,stripe_customer_id,stripe_subscription_id)
    VALUES('member','business','plan','acct_connected','Fixture Client','client@example.test','FC1001',15000,'cus_customer','sub_membership');
  `);
  const db={query:(sql,values)=>pg.query(sql,values),release(){}},pool={connect:async()=>db};
  const subscription={id:'sub_membership',customer:'cus_customer',metadata:{membership_id:'member',selahflow_business_id:'business'},
   status:'past_due',default_payment_method:'pm_first',latest_invoice:'in_overdue'};
  const customer={id:'cus_customer',invoice_settings:{default_payment_method:'pm_first'}};
  const invoice={id:'in_overdue',customer:'cus_customer',status:'open',attempted:true,amount_remaining:15000,collection_method:'charge_automatically',currency:'usd',parent:{subscription_details:{subscription:'sub_membership'}}};
  const card=(id,last4,customer='cus_customer')=>({id,type:'card',customer,card:{brand:'visa',last4,exp_month:6,exp_year:2030,fingerprint:'private'}});
  const cards=[card('pm_first','4242'),card('pm_second','4444'),card('pm_foreign','1111','cus_other')];
  let session,intent,emails=0,retries=0,capability='restricted';
  const api=async(path,{method,account,params}={})=>{
   if(path.startsWith('core/accounts/')){
    assert.equal(account,undefined);
    return {id:'acct_connected',configuration:{merchant:{capabilities:{card_payments:{status:capability}}}}};
   }
   assert.equal(account,'acct_connected');
   if(path==='subscriptions/sub_membership'){
    if(method!=='GET')subscription.default_payment_method=params.default_payment_method;
    return {...subscription,livemode:false};
   }
   if(path.startsWith('subscriptions?'))return {data:[subscription],has_more:false,livemode:false};
   if(path.startsWith('invoices?'))return {data:[invoice],has_more:false,livemode:false};
   if(path==='customers/cus_customer'){
    if(method!=='GET')customer.invoice_settings.default_payment_method=params['invoice_settings[default_payment_method]'];
    return {...customer,livemode:false};
   }
   if(path.startsWith('payment_methods?'))return {data:cards,livemode:false};
   if(path==='invoices/in_overdue')return {...invoice,livemode:false};
   if(path==='invoices/in_overdue/pay'){
    retries++;assert.equal(params.payment_method,subscription.default_payment_method);
    invoice.status='paid';return {...invoice,livemode:false};
   }
   if(path==='checkout/sessions'){
    assert.equal(params.mode,'setup');assert.equal(params.customer,'cus_customer');
    assert.equal(params['allowed_payment_method_types[0]'],'card');
    const id=params['metadata[selahflow_membership_card_update]'];
    session={id:'cs_test_setup',status:'open',mode:'setup',customer:params.customer,client_reference_id:'member',setup_intent:'seti_update',
     metadata:{selahflow_membership_card_update:id},url:'https://checkout.stripe.com/c/pay/test',livemode:false};
    intent={id:'seti_update',status:'succeeded',customer:params.customer,metadata:session.metadata,payment_method:'pm_second',livemode:false};
    return session;
   }
   if(path==='checkout/sessions/cs_test_setup')return session;
   if(path==='setup_intents/seti_update')return intent;
   if(path.startsWith('payment_methods/')){
    const entry=cards.find(item=>item.id===path.split('/')[1]);
    if(path.endsWith('/detach'))entry.customer=null;
    return {...entry,livemode:false};
   }
   throw Error('Unexpected test path '+path);
  };
  const send=async(channel,destination,message)=>{
   emails++;assert.equal(channel,'email');assert.equal(destination,'client@example.test');
   assert.equal(message.actions[0].url,session.url);return {status:'submitted'};
  };
  const call=(action,extra={})=>manageMembershipBilling(pool,{owner:'owner',id:'member',action,
   origin:'https://selahflow.example',operationId:'fixture-operation',...extra},api,send);
  await assert.rejects(call('view',{owner:'other'}),/unavailable/);
  const initial=await call('view');
  assert.equal(initial.cards.length,2);assert.equal(initial.cards[0].last4,'4242');
  assert.equal(initial.cards[0].isDefault,true);assert.equal(initial.cards[0].year,2030);
  assert.doesNotMatch(JSON.stringify(initial),/fingerprint|cus_customer/);
  await assert.rejects(call('default',{method:'pm_foreign'}),/saved for this Stripe customer/);
  await assert.rejects(call('remove',{method:'pm_first'}),/replace the default/i);
  assert.deepEqual(await call('send'),{ok:true});assert.equal(emails,1);
  assert.equal((await call('view')).linkOpen,true);
  session.status='complete';
  await applyMembershipCardUpdate(db,{businessId:'business',account:'acct_connected',session},api);
  const synced=await call('view');
  assert.ok(synced.updatedAt);assert.equal(synced.cards.find(c=>c.isDefault).last4,'4444');
  await applyMembershipCardUpdate(db,{businessId:'business',account:'acct_connected',session},api);
  await call('remove',{method:'pm_first'});
  assert.equal(customer.invoice_settings.default_payment_method,'pm_second');
  assert.equal((await call('view')).cards.length,1);
  await assert.rejects(call('retry',{invoiceId:'in_overdue',amountDue:1}),/outstanding invoice changed/i);
  assert.equal(retries,0);
  await assert.rejects(call('retry',{invoiceId:'in_overdue',amountDue:15000}),/verify card payments/);
  capability='active';
  assert.deepEqual(await call('retry',{invoiceId:'in_overdue',amountDue:15000}),{ok:true,paid:true});
  await assert.rejects(call('retry',{invoiceId:'in_overdue',amountDue:15000}),/No failed membership invoice/);
  assert.equal(retries,1);
 }finally{await pg.close();}
});
