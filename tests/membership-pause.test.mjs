import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {PGlite} from '@electric-sql/pglite';
import ts from 'typescript';
import {manageMembershipBilling} from '../server/client-membership-billing.mjs';
import {changeAppointmentStatus} from '../server/appointment-membership-usage.mjs';
import {clientCardBalance} from '../server/client-card-balance.mjs';
import {memberIdMembershipSummary} from '../server/member-id-summary.mjs';
import {assertWeeklyMembershipBooking,membershipBookingActive} from '../server/membership-weekly.mjs';
import {businessDate,refreshMemberPeriod} from '../server/membership-periods.mjs';
import {ownerBookingQuote} from '../server/owner-booking-quote.mjs';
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
   VALUES ('covered','owner',(now() AT TIME ZONE 'America/New_York')::date::text,600,60,'coach','Confirmed','{"memberNumber":"SM1001","membershipCovered":true}');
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
  const today=businessDate();
  const nextCycle=businessDate(paused.credit_period_end);
  assert.equal(paused.paused_credit_until.toISOString(),paused.credit_period_end.toISOString());
  assert.equal(membershipBookingActive(paused,today),true);
  assert.equal(membershipBookingActive(paused,nextCycle),false);
  const quote=date=>ownerBookingQuote({services:[{id:'training',price:60}],membership:{pastCreditAvailable:true,bookingEligibility:paused},date,past:true,loaded:true});
  assert.equal(quote(today).price,0);
  assert.equal(quote(businessDate(new Date(+paused.credit_period_start-86400000))).price,60);
  assert.equal(clientCardBalance(paused).left,7);
  assert.equal(clientCardBalance(paused,new Date(+paused.paused_credit_until+1)).left,0);
  const lookup=await memberIdMembershipSummary(db,'owner','SM1001');
  assert.equal(lookup.status,'paused');
  assert.equal(lookup.sessionsLeft,7);
  assert.equal((await call('view')).canRetry,false);
  await assert.rejects(call('retry',{invoiceId:'in_Open',amountDue:10000}),/No failed membership invoice/);
  await db.query('BEGIN');
  await assert.rejects(assertWeeklyMembershipBooking(db,{owner:'owner',memberNumber:'SM1001',date:nextCycle}),/outside the paid credit cycle/);
  await db.query('ROLLBACK');
  await db.query('BEGIN');
  await db.query("UPDATE customer_memberships SET sessions_included=4 WHERE id='online'");
  await assert.rejects(assertWeeklyMembershipBooking(db,{owner:'owner',memberNumber:'SM1001',date:today}),/already reserved or used/);
  await db.query('ROLLBACK');
  await db.query('BEGIN');
  await assertWeeklyMembershipBooking(db,{owner:'owner',memberNumber:'SM1001',date:today});
  const checked=await changeAppointmentStatus(db,{owner:'owner',appointmentId:'covered',status:'Checked in',ledgerId:'debit',eventId:'check-in',createdAt:new Date().toISOString()});
  assert.equal(checked.membershipDeducted,true);
  await db.query('COMMIT');
  assert.equal((await db.query("SELECT status FROM appointments WHERE id='covered'")).rows[0].status,'Checked in');
  const renewedThrough=new Date(+paused.paid_through+31*86400000);
  await recordMembershipPaidPeriod(db,{businessId:'business',account:'acct_Example',member:await read('online'),reference:'in_AlreadyPaid',
   amountCents:10000,paidAt:paused.credit_period_end,paidThrough:renewedThrough,subscription,customerId:'cus_Example',renewal:true});
  const afterInvoice=await read('online');
  assert.equal(afterInvoice.status,'paused');
  assert.equal(afterInvoice.sessions_used,4);
  assert.equal(afterInvoice.sessions_included,10);
  assert.equal(afterInvoice.credit_period_end.toISOString(),paused.credit_period_end.toISOString());
  assert.equal(afterInvoice.paid_through.toISOString(),renewedThrough.toISOString());
  assert.equal(afterInvoice.paused_credit_until.toISOString(),paused.paused_credit_until.toISOString());
  assert.deepEqual(await refreshMemberPeriod(db,afterInvoice,new Date(+paused.paused_credit_until+1)),afterInvoice);
  assert.equal((await db.query("SELECT session_delta FROM membership_session_ledger WHERE appointment_id='stripe:in_AlreadyPaid'")).rows[0].session_delta,0);
  assert.deepEqual(await call('resume'),{ok:true,status:'active'});
  assert.equal(subscription.pause_collection,null);
  assert.equal((await read('online')).sessions_used,4);
  assert.equal((await read('online')).paused_credit_until,null);
  assert.deepEqual(await call('pause',{operationId}),{ok:true,status:'active'});
  assert.equal(writes,2);

  assert.deepEqual(await call('pause',{id:'offline'}),{ok:true,status:'paused'});
  assert.deepEqual(await call('resume',{id:'offline'}),{ok:true,status:'active'});
  assert.deepEqual(await call('pause',{id:'offline'}),{ok:true,status:'paused'});
  await db.query("UPDATE customer_memberships SET paid_through=now()-interval '1 minute' WHERE id='offline'");
  assert.deepEqual(await call('resume',{id:'offline'}),{ok:true,status:'expired'});
  assert.equal((await read('offline')).sessions_used,2);

  await db.query("UPDATE customer_memberships SET status='active',initial_paid_at=now()-interval '33 days',credit_period_start=now()-interval '33 days',credit_period_end=now()-interval '3 days',paid_through=now()+interval '20 days' WHERE id='offline'");
  assert.deepEqual(await call('pause',{id:'offline'}),{ok:true,status:'paused'});
  const prepaid=await read('offline');
  assert.ok(prepaid.paused_credit_until>new Date());
  assert.equal(prepaid.sessions_used,0);
  assert.equal(clientCardBalance(prepaid).left,10);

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
