import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';

for(const legacy of [false,true])test('repairs a covered ninth visit with '+(legacy?'legacy':'period-stamped')+' debits and leaves paid and unverified visits alone',async()=>{
 const db=new PGlite();
 try{
  const dir=new URL('../migrations/',import.meta.url);
  const repair=legacy?'114_reconcile_legacy_attendance.sql':'113_reconcile_covered_attendance.sql';
  for(const file of (await readdir(dir)).filter(name=>name.endsWith('.sql')&&!/^11[34]_/.test(name)).sort())
   await db.exec(await readFile(new URL(file,dir),'utf8'));
  await db.exec(`
   INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','test');
   INSERT INTO businesses(id,owner_id,slug,name,status) VALUES('business','owner','example','Example','active');
   INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit,sessions_included) VALUES('plan','business','Membership',48000,'month',10);
   INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,price_cents,stripe_account_id,
    member_number,billing_type,status,sessions_included,sessions_used,initial_paid_at,credit_period_start,credit_period_end,paid_through)
   VALUES('member','business','plan','Test Member','member@example.test',48000,'manual','TM010200','membership','active',10,8,
    '2030-10-03T12:00Z','2030-11-03T12:00Z','2030-12-03T12:00Z','2030-12-03T12:00Z');
   INSERT INTO membership_credit_periods(business_id,membership_id,period_start,period_end,sessions_included,sessions_used)
   VALUES('business','member','2030-10-03T12:00Z','2030-11-03T12:00Z',10,0);
  `);
  const add=(id,date='2030-11-05',extra={},status='Completed')=>db.query(`
   INSERT INTO appointments(id,owner,date,start,duration,staff,status,data) VALUES($1,'owner',$2,600,30,'coach',$3,$4)
  `,[id,date,status,JSON.stringify({memberNumber:'TM010200',membershipCovered:true,...extra})]);
  for(let i=0;i<8;i++){
   const id='recorded-'+i;
   await add(id);
   await db.query("INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta) VALUES($1,'business','member',$1,'session_used',-1)",[id]);
  }
  if(legacy)await db.exec("UPDATE membership_session_ledger SET usage_period_start=NULL,created_at='2030-11-05T17:00Z' WHERE id LIKE 'recorded-%'");
  await add('unrecorded');
  await add('prior-period','2030-10-20',{},'Attended');
  await add('separately-paid','2030-11-06');
  await db.exec("INSERT INTO booking_payments(booking_id,business_id,stripe_account_id,amount_cents,lines,status) VALUES('separately-paid','business','acct',9000,'[]','paid')");
  await add('no-coverage','2030-11-07',{membershipCovered:false});
  await add('held-reservation','2030-11-08',{},'Confirmed');

  const migration=await readFile(new URL(repair,dir),'utf8');
  const run=()=>db.exec('BEGIN;'+migration+'COMMIT;');
  if(legacy){
   const first=await readFile(new URL('113_reconcile_covered_attendance.sql',dir),'utf8');
   await db.exec('BEGIN;'+first+'COMMIT;');
   assert.equal((await db.query("SELECT sessions_used FROM customer_memberships WHERE id='member'")).rows[0].sessions_used,8);
  }
  await run();await run();
  const used=()=>db.query("SELECT sessions_used FROM customer_memberships WHERE id='member'").then(r=>r.rows[0].sessions_used);
  assert.equal(await used(),9);
  const archivedUsed=()=>db.query("SELECT sessions_used FROM membership_credit_periods WHERE membership_id='member'").then(r=>r.rows[0].sessions_used);
  assert.equal(await archivedUsed(),1);
  const repaired=(await db.query("SELECT appointment_id,usage_period_start FROM membership_session_ledger WHERE id LIKE 'attendance-repair:%' ORDER BY appointment_id")).rows;
  assert.deepEqual(repaired.map(r=>[r.appointment_id,r.usage_period_start.toISOString().slice(0,10)]),[['prior-period','2030-10-03'],['unrecorded','2030-11-03']]);
  await db.exec("UPDATE appointments SET status='Cancelled' WHERE id='prior-period'");
  assert.equal(await archivedUsed(),0);assert.equal(await used(),9);
 }finally{await db.close();}
});
