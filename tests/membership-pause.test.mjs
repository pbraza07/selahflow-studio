import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import ts from 'typescript';
import {manageMembershipBilling} from '../server/client-membership-billing.mjs';
import {changeAppointmentStatus} from '../server/appointment-membership-usage.mjs';
import {membershipBookingActive} from '../server/membership-weekly.mjs';
import {recordMembershipPaidPeriod} from '../server/stripe-checkout.mjs';

test('owner can pause and resume Stripe and offline memberships while preserving credits and records',async()=>{
 const pg=new PGlite();
 try{
  const dir=new URL('../migrations/',import.meta.url);
  for(const file of (await readdir(dir)).filter(name=>name.endsWith('.sql')).sort())await pg.exec(await readFile(new URL(file,dir),'utf8'));
  await pg.exec(`
   INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','test'),('other','other@example.test','test');
   INSERT INTO businesses(id,owner_id,slug,name) VALUES('business','owner','example','Example');
   INSERT INTO merchant_accounts(business_id,provider,external_account_id) VALUES('business','stripe','acct_Example');
   INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit,sessions_included) VALUES('plan','business','Training',10000,'month',10);
   INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit,sessions_included,billing_type) VALUES('package-plan','business','Package',10000,'month',10,'package');
   INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,price_cents,stripe_account_id,
    stripe_subscription_id,stripe_customer_id,member_number,billing_type,status,sessions_included,sessions_used,initial_paid_at,
    credit_period_start,credit_period_end,paid_through,stripe_sessions_per_period)
   VALUES ('online','business','plan','Stripe Member','stripe@example.test',10000,'acct_Example','sub_Example','cus_Example','SM1001','membership','active',10,3,
    now()-interval '5 days',now()-interval '5 days',now()+interval '25 days',now()+interval '25 days',10),
   ('offline','business','plan','Offline Member','offline@example.test',10000,'manual',NULL,NULL,'OM1001','membership','active',10,2,
    now()-interval '5 days',now()-interval '5 days',now()+interval '25 days',now()+interval '25 days',10),
   ('package','business','package-plan','Package Client','package@example.test',10000,'manual',NULL,NULL,'PC1001','package','active',10,0,
    now()-interval '5 days',NULL,NULL,NULL,0);
   INSERT INTO appointments(id,owner,date,start,duration,staff,status,data)
   VALUES ('covered','owner',current_date::text,600,60,'coach','Confirmed','{"memberNumber":"SM1001","membershipCovered":true}');
  `);
  const db={query:async(sql,values)=>{const r=await pg.query(sql,values);return {...r,rowCount:r.rows.length||r.affectedRows||0};},release(){}};
  const pool={...db,connect:async()=>db};
  const subscription={id:'sub_Example',customer:'cus_Example',status:'active',pause_collection:null,
   latest_invoice:'in_Open',default_payment_method:'pm_Default',metadata:{membership_id:'online',selahflow_business_id:'business'}};
  const invoices=['open','draft'].map(status=>({id:status==='open'?'in_Open':'in_Draft',status,auto_advance:true,
   customer:'cus_Example',attempted:true,amount_remaining:10000,collection_method:'charge_automatically',currency:'usd',
   parent:{subscription_details:{subscription:subscription.id}}}));
  let writes=0,failPause=true;
  const api=async(path,{method,account,params}={})=>{
   assert.equal(account,'acct_Example');
   if(path==='subscriptions/sub_Example'){
    if(method!=='GET'){
     if(failPause)throw Error('Stripe temporarily unavailable.');
     subscription.pause_collection=params.pause_collection===''?null:{behavior:params['pause_collection[behavior]'],resumes_at:null};
     writes++;
    }
    return {...subscription};
   }
   if(path.startsWith('invoices?')){
    const status=new URLSearchParams(path.split('?')[1]).get('status');
    return {data:invoices.filter(i=>i.status===status),has_more:false};
   }
   if(path.startsWith('invoices/in_')){
    const invoice=invoices.find(i=>'invoices/'+i.id===path);
    assert.ok(invoice,'Must never initiate payment while paused');
    if(params)invoice.auto_advance=params.auto_advance;
    return {...invoice};
   }
   if(path==='customers/cus_Example')return {id:'cus_Example'};
   if(path.startsWith('payment_methods?'))return {data:[]};
   throw Error('Unexpected request '+path);
  };
  const call=(action,extra={})=>manageMembershipBilling(pool,{owner:'owner',id:'online',action,operationId:randomUUID(),...extra},api);
  const read=id=>db.query('SELECT * FROM customer_memberships WHERE id=$1',[id]).then(r=>r.rows[0]);
  await assert.rejects(call('pause',{owner:'other'}),/this business/);
  await assert.rejects(call('pause',{id:'package'}),/recurring membership/);
  await assert.rejects(call('pause'),/temporarily unavailable/);
  assert.equal((await read('online')).status,'active');
  failPause=false;
  const operationId=randomUUID();
  assert.deepEqual(await call('pause',{operationId}),{ok:true,status:'paused'});
  assert.equal(subscription.pause_collection.behavior,'void');
  assert.ok(invoices.every(i=>i.auto_advance===false));
  const paused=await read('online');
  assert.equal(paused.sessions_used,3);
  assert.equal(membershipBookingActive(paused,new Date().toISOString().slice(0,10)),false);
  assert.equal((await call('view')).canRetry,false);
  await assert.rejects(call('retry',{invoiceId:'in_Open',amountDue:10000}),/No failed membership invoice/);
  await db.query('BEGIN');
  await assert.rejects(changeAppointmentStatus(db,{owner:'owner',appointmentId:'covered',status:'Checked in',ledgerId:'debit',eventId:'check-in'}),/Resume this membership/);
  await db.query('ROLLBACK');
  assert.equal((await db.query("SELECT status FROM appointments WHERE id='covered'")).rows[0].status,'Confirmed');
  await recordMembershipPaidPeriod(db,{businessId:'business',account:'acct_Example',member:paused,reference:'in_AlreadyPaid',
   amountCents:10000,paidAt:new Date(),paidThrough:paused.paid_through,subscription,customerId:'cus_Example',renewal:true});
  assert.equal((await read('online')).status,'paused');
  assert.deepEqual(await call('resume'),{ok:true,status:'active'});
  assert.equal(subscription.pause_collection,null);
  assert.equal((await read('online')).sessions_used,3);
  assert.deepEqual(await call('pause',{operationId}),{ok:true,status:'active'});
  assert.equal(writes,2);

  assert.deepEqual(await call('pause',{id:'offline'}),{ok:true,status:'paused'});
  assert.deepEqual(await call('resume',{id:'offline'}),{ok:true,status:'active'});
  assert.deepEqual(await call('pause',{id:'offline'}),{ok:true,status:'paused'});
  await db.query("UPDATE customer_memberships SET paid_through=now()-interval '1 minute' WHERE id='offline'");
  assert.deepEqual(await call('resume',{id:'offline'}),{ok:true,status:'expired'});
  assert.equal((await read('offline')).sessions_used,2);

  const routeUrl=new URL('../app/api/studio/membership-billing/route.ts',import.meta.url);
  const require=createRequire(routeUrl), exports={};
  const source=ts.transpileModule(await readFile(routeUrl,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
  new Function('require','exports',source)(path=>path.endsWith('/lib/auth')?{requireOwner:async req=>{
   if(!req.headers.has('x-owner'))throw Error('AUTH_REQUIRED');
   return 'owner';
  }}:path.endsWith('/server/database.mjs')?{getPool:()=>pool}:require(path),exports);
  const request=(headers={})=>new Request('https://example.test/api/studio/membership-billing',{
   method:'POST',headers:{Origin:'https://example.test',...headers},body:JSON.stringify({id:'offline',action:'pause',operationId:randomUUID()})});
  assert.equal((await exports.POST(request())).status,401);
  assert.equal((await exports.POST(request({'x-owner':'yes',Origin:'https://foreign.test'}))).status,403);
  assert.equal((await exports.POST(request({'x-owner':'yes'}))).status,200);
 }finally{await pg.close();}
});
