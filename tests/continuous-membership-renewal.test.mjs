import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {anniversary,businessDate} from '../server/membership-periods.mjs';
import {reconcileDueMembershipRenewals,reconcileMembershipPayment} from '../server/membership-reconciliation.mjs';

test('renewal recovery reactivates an expired membership once using the existing paid Stripe invoice',async t=>{
 const pg=new PGlite();t.after(()=>pg.close());
 const migrations=new URL('../migrations/',import.meta.url);
 for(const file of (await readdir(migrations)).filter(file=>file.endsWith('.sql')).sort())await pg.exec(await readFile(new URL(file,migrations),'utf8'));
 const query=async(sql,params)=>{const result=await pg.query(sql,params);return {...result,rowCount:result.affectedRows||result.rows.length};};
 const pool={query,connect:async()=>({query,release(){}})};
 await pg.exec(`
  INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','hash');
  INSERT INTO businesses(id,owner_id,slug,name,status) VALUES('biz','owner','clinic','Clinic','active');
  INSERT INTO membership_plans(id,business_id,name,interval_unit,price_cents,sessions_included)
   VALUES('plan','biz','Monthly Academy','month',2500,5);
 `);
 const boundary=new Date(businessDate(new Date(Date.now()-2*86400000))+'T12:00:00Z');
 const start=anniversary(boundary,-1),end=anniversary(boundary,1);
 for(const [id,type,status,account,sub] of [
  ['paid','membership','expired','acct_clinic','sub_paid'],
  ['unpaid','membership','expired','acct_clinic','sub_unpaid'],
  ['paused','membership','paused','acct_clinic','sub_paused'],
  ['manual','membership','expired','',null],
  ['package','package','expired','acct_clinic',null],
 ]){
  await query(`INSERT INTO customer_memberships(id,business_id,plan_id,billing_type,status,price_cents,customer_name,
   customer_email,stripe_account_id,stripe_customer_id,stripe_subscription_id,stripe_checkout_session_id,stripe_initial_checkout_mode,
   stripe_sessions_per_period,initial_paid_at,paid_through,credit_period_start,credit_period_end,sessions_included,sessions_used)
   VALUES($1,'biz','plan',$2,$3,2500,'Fixture member',$1||'@example.test',$4,'cus_'||$1,$5,'cs_old_'||$1,'payment',
   5,$6,$7,$6,$7,5,3)`,[id,type,status,account,sub,start.toISOString(),boundary.toISOString()]);
 }
 const calls=[];
 const api=async(path,options)=>{
  calls.push(path);assert.equal(options.method,'GET');assert.equal(options.account,'acct_clinic');
  const key=path.includes('unpaid')?'unpaid':'paid';
  if(path.startsWith('subscriptions/'))return {id:'sub_'+key,customer:'cus_'+key,latest_invoice:'in_'+key,status:'active',
   livemode:false,metadata:{membership_id:key,selahflow_business_id:'biz'}};
  assert.match(path,/^invoices\/in_/);
  return {id:'in_'+key,status:key==='paid'?'paid':'open',amount_paid:key==='paid'?2500:0,currency:'usd',
   customer:'cus_'+key,subscription:'sub_'+key,billing_reason:'subscription_cycle',livemode:false,
   lines:{data:[{period:{start:+boundary/1000,end:+end/1000}}]}};
 };
 assert.equal((await reconcileDueMembershipRenewals(pool,{},api)).recovered,1);
 assert.equal(calls.length,4);
 const entries=async()=>Object.fromEntries((await query('SELECT id,status,sessions_used FROM customer_memberships')).rows.map(row=>[row.id,[row.status,row.sessions_used]]));
 assert.deepEqual(await entries(),{paid:['active',0],unpaid:['expired',3],paused:['paused',3],manual:['expired',3],package:['expired',3]});
 await query("UPDATE customer_memberships SET sessions_used=2 WHERE id='paid'");
 assert.equal((await reconcileMembershipPayment(pool,{businessId:'biz',membershipId:'paid'},api)).sessionsLeft,3);
 assert.equal((await query("SELECT count(*)::int AS n FROM stripe_payment_receipts WHERE membership_id='paid'")).rows[0].n,1);
 assert.equal((await query("SELECT sum(session_delta)::int AS n FROM membership_session_ledger WHERE membership_id='paid' AND event_type='payment_confirmed'")).rows[0].n,5);
});
