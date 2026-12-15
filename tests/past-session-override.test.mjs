import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {pastSessionOverride,sessionHasEnded,pastMemberVisits,applyPastMemberCredit} from '../server/past-session-override.mjs';
import {deleteScheduleBooking} from '../server/schedule-bookings.mjs';
import {buildClientDirectory} from '../server/client-history.mjs';
import {confirmBooking} from '../server/booking-approvals.mjs';
import {changeAppointmentStatus} from '../server/appointment-membership-usage.mjs';
import {computeDayAvailability} from '../server/session-scheduling.mjs';
import {serviceCapacityOpen} from '../server/booking-approvals.mjs';
const clock={date:'2030-01-02',minutes:600};
test('past-time override is explicit, owner-only, ended-session-only and requires an audit reason',()=>{
 const input={pastSessionOverride:true,overrideReason:'Late attendance entry',date:'2030-01-01',start:600,duration:60};
 assert.ok(pastSessionOverride(input,{clock}));
 assert.equal(pastSessionOverride({...input,pastSessionOverride:false},{clock}),null);
 for(const role of [{isPublic:true},{isTeam:true}])assert.throws(()=>pastSessionOverride(input,{...role,clock}),/Only the business owner/);
 assert.throws(()=>pastSessionOverride({...input,overrideReason:'x'},{clock}),/reason/);
 assert.throws(()=>pastSessionOverride({...input,date:'2030-01-02'},{clock}),/already ended/);
 assert.equal(sessionHasEnded({...input,date:'2030-01-02',start:540},clock),true);
});
async function fixture(){
 const pg=new PGlite();for(const f of (await readdir(new URL('../migrations/',import.meta.url))).filter(f=>f.endsWith('.sql')).sort())await pg.exec(await readFile(new URL('../migrations/'+f,import.meta.url),'utf8'));
 const db={query:async(s,p)=>{const r=await pg.query(s,p);return {...r,rowCount:r.rows.length||r.affectedRows||0};},release(){}};
 await pg.exec("INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','hash'),('other','other@example.test','hash'); INSERT INTO businesses(id,owner_id,slug,name,status) VALUES('biz','owner','test','Test','active'),('other-biz','other','other','Other','active'); INSERT INTO business_subscriptions(business_id) VALUES('biz'),('other-biz'); INSERT INTO settings(owner,data) VALUES('owner','{}'); INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit,weekly_sessions) VALUES('plan','biz','Plan',5000,'month',1); INSERT INTO customer_memberships(id,business_id,plan_id,price_cents,stripe_account_id,customer_name,customer_email,member_number,date_of_birth,status,sessions_included,sessions_used,initial_paid_at,paid_through) VALUES('member','biz','plan',5000,'manual','Test Person','test@example.test','TP010190','1990-01-01','active',5,0,now(),now()+interval '1 month')");
 const data={name:'Test Person',email:'test@example.test',memberNumber:'TP010190',serviceIds:['s'],services:['Session'],membershipCreditAllowed:true,price:50};
 await db.query("INSERT INTO appointments(id,owner,date,start,duration,staff,status,data) VALUES('visit','owner','2020-01-01',600,60,'coach','Confirmed',$1)",[JSON.stringify(data)]);
 return {pg,db,data,close:()=>pg.close()};
}
async function transaction(db,fn){await db.query('BEGIN');try{const r=await fn();await db.query('COMMIT');return r;}catch(e){await db.query('ROLLBACK');throw e;}}
const args={owner:'owner',businessId:'biz',id:'member',appointmentId:'visit',reason:'Owner approved retroactive coverage'};
test('past visit before activation debits current balance once, retains activation and audit, and appears in attendance',async()=>{
 const f=await fixture();try{
 const before=(await f.db.query('SELECT initial_paid_at FROM customer_memberships')).rows[0].initial_paid_at;
 assert.equal((await transaction(f.db,()=>pastMemberVisits(f.db,args))).length,1);
 const result=await transaction(f.db,()=>applyPastMemberCredit(f.db,args));assert.equal(result.remaining,4);
 const replay=await transaction(f.db,()=>applyPastMemberCredit(f.db,args));assert.equal(replay.alreadyDeducted,true);
 const member=(await f.db.query('SELECT * FROM customer_memberships')).rows[0];assert.equal(member.sessions_used,1);assert.deepEqual(member.initial_paid_at,before);
 const visit=(await f.db.query('SELECT status,data FROM appointments')).rows[0];assert.equal(visit.status,'Checked in');assert.equal(JSON.parse(visit.data).price,0);
 assert.equal((await f.db.query("SELECT count(*)::int n FROM membership_session_ledger WHERE event_type='session_used'")).rows[0].n,1);
 assert.equal((await f.db.query("SELECT data FROM events WHERE kind='past_membership_override'")).rows.map(r=>JSON.parse(r.data))[0].reason,args.reason);
 assert.equal((await transaction(f.db,()=>pastMemberVisits(f.db,args))).length,0);
 }finally{await f.close();}
});
test('removing a charged participant reverses only their posted debit and never credits twice',async()=>{
 const f=await fixture();try{
  await transaction(f.db,()=>applyPastMemberCredit(f.db,args));
  await f.db.query("UPDATE appointments SET status='Cancelled' WHERE id='visit'");
  assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,0);
  await f.db.query("UPDATE customer_memberships SET sessions_used=2");
  await f.db.query("DELETE FROM appointments WHERE id='visit'");
  assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,2);
  assert.equal((await f.db.query("SELECT id FROM membership_session_ledger WHERE event_type='session_used'")).rows.length,0);
 }finally{await f.close();}
});

test('owner deletion removes the visit from client history and restores only its recorded membership debit',async()=>{
 const f=await fixture();try{
  await transaction(f.db,()=>applyPastMemberCredit(f.db,args));
  await f.db.query("INSERT INTO marketplace_referrals(id,business_id,appointment_id,customer_fingerprint,fee_cents,status) VALUES('referral','biz','visit','fingerprint',500,'earned')");
  const pool={connect:async()=>f.db};
  const history=async()=>buildClientDirectory((await f.db.query("SELECT * FROM appointments WHERE owner='owner'")).rows,{services:[],staff:[]},'owner');
  assert.equal((await history())[0].history[0].id,'visit');
  assert.equal((await f.db.query("SELECT sessions_used FROM customer_memberships WHERE id='member'")).rows[0].sessions_used,1);
  await assert.rejects(deleteScheduleBooking(pool,{owner:'other',id:'visit'}),/already removed/);
  assert.deepEqual(await deleteScheduleBooking(pool,{owner:'owner',id:'visit'}),{ok:true,deleted:1,creditsRestored:1});
  assert.equal((await history()).length,0);
  assert.equal((await f.db.query("SELECT sessions_used FROM customer_memberships WHERE id='member'")).rows[0].sessions_used,0);
  assert.deepEqual((await f.db.query("SELECT appointment_id,fee_cents,status FROM marketplace_referrals WHERE id='referral'")).rows,[{appointment_id:null,fee_cents:500,status:'earned'}]);
  await assert.rejects(deleteScheduleBooking(pool,{owner:'owner',id:'visit'}),/already removed/);
  assert.equal((await f.db.query("SELECT sessions_used FROM customer_memberships WHERE id='member'")).rows[0].sessions_used,0);
 }finally{await f.close();}
});

test('deleting a prior-period visit restores the archived balance without adding a current credit',async()=>{
 const f=await fixture();try{
  await f.db.query("UPDATE customer_memberships SET credit_period_start=now()-interval '7 days',credit_period_end=now()+interval '23 days'");
  await transaction(f.db,()=>applyPastMemberCredit(f.db,args));
  await f.db.query("INSERT INTO membership_credit_periods(business_id,membership_id,period_start,period_end,sessions_included,sessions_used) SELECT business_id,id,credit_period_start,credit_period_end,5,1 FROM customer_memberships");
  await f.db.query("UPDATE customer_memberships SET credit_period_start=credit_period_end,credit_period_end=credit_period_end+interval '1 month',sessions_used=2");
  await f.db.query("DELETE FROM appointments WHERE id='visit'");
  assert.equal((await f.db.query('SELECT sessions_used FROM membership_credit_periods')).rows[0].sessions_used,0);
  assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,2);
 }finally{await f.close();}
});

test('retroactive credits reject tenant mismatch, canceled/future visits, other clients, paid bookings, exhausted and reserved balances',async()=>{
 const f=await fixture();try{
 await assert.rejects(transaction(f.db,()=>applyPastMemberCredit(f.db,{...args,owner:'other'})),/business/);
 for(const scenario of ['Cancelled','future','identity','paid','exhausted','reserved','ineligible']){
  await f.db.query('BEGIN');
  try{
   if(scenario==='Cancelled')await f.db.query("UPDATE appointments SET status='Cancelled'");
   if(scenario==='future')await f.db.query("UPDATE appointments SET date='2099-01-01'");
   if(scenario==='identity')await f.db.query('UPDATE appointments SET data=$1',[JSON.stringify({...f.data,memberNumber:'XX010190'})]);
   if(scenario==='paid')await f.db.query('UPDATE appointments SET data=$1',[JSON.stringify({...f.data,paymentStatus:'paid'})]);
   if(scenario==='exhausted')await f.db.query('UPDATE customer_memberships SET sessions_used=5');
   if(scenario==='reserved'){
    await f.db.query('UPDATE customer_memberships SET sessions_used=4');
    await f.db.query("INSERT INTO appointments(id,owner,date,start,duration,staff,status,data) VALUES('reserved','owner','2099-01-01',600,60,'coach','Confirmed',$1)",[JSON.stringify({...f.data,membershipCovered:true})]);
   }
   if(scenario==='ineligible')await f.db.query('UPDATE appointments SET data=$1',[JSON.stringify({...f.data,membershipCreditAllowed:false})]);
   await assert.rejects(()=>applyPastMemberCredit(f.db,args),/past visit|belong|payment|remaining|unreserved|cover/);
  }finally{await f.db.query('ROLLBACK');}
 }
 assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,0);
 assert.equal((await f.db.query('SELECT count(*)::int n FROM membership_session_ledger')).rows[0].n,0);
 }finally{await f.close();}
});
test('owner past-session admission keeps published session capacity and ordinary availability remains closed',async()=>{
 const f=await fixture();try{
 const service={id:'s',name:'Session',duration:60,price:50};const config={open:8,close:20,buffer:0,services:[service],staff:[{id:'coach',services:['s']}],bookableSessions:[{id:'past',date:'2020-01-02',staff:'coach',service:'s',start:600,capacity:1}]};
 await f.db.query('UPDATE settings SET data=$1 WHERE owner=$2',[JSON.stringify(config),'owner']);
 const options={config,date:'2020-01-02',staff:'coach',services:[service],appointments:[],reservedSlots:[],today:'2030-01-01',nowMinutes:600,capacityOpen:serviceCapacityOpen};
 assert.equal(computeDayAvailability(options).slots.length,0);
 assert.deepEqual(computeDayAvailability({...options,today:'0000-01-01'}).slots,[600]);
 const pool={...f.db,connect:async()=>f.db},booking={pool,owner:'owner',services:[service],staff:'coach',date:'2020-01-02',start:600,duration:60,buffer:0,id:'past-booking',data:{...f.data,sessionId:'past',pastSessionOverride:{reason:'Late entry',owner:'owner'}}};
 await confirmBooking(booking);
 await assert.rejects(()=>confirmBooking({...booking,id:'second-booking'}),/full/);
 assert.equal((await f.db.query("SELECT count(*)::int n FROM appointments WHERE date='2020-01-02'")).rows[0].n,1);
 }finally{await f.close();}
});

test('confirm, attend, remove, and re-add a customer synchronizes the roster and current membership balance',async()=>{
 const f=await fixture();try{
  const date=new Date(Date.now()+2*86400000).toISOString().slice(0,10);
  await f.db.query("UPDATE membership_plans SET weekly_sessions=NULL");
  const service={id:'s',name:'Session',duration:60,price:50};
  await f.db.query('UPDATE settings SET data=$1 WHERE owner=$2',[JSON.stringify({services:[service],staff:[{id:'coach',services:['s']}],bookableSessions:[{id:'group',date,staff:'coach',service:'s',start:600,capacity:3}]}),'owner']);
  const book=id=>confirmBooking({pool:{...f.db,connect:async()=>f.db},owner:'owner',services:[service],staff:'coach',date,start:600,duration:60,buffer:0,id,data:{...f.data,sessionId:'group',membershipCovered:true,price:0}});
  const used=async()=>(await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used;
  await book('added');assert.equal(await used(),1);
  await transaction(f.db,()=>changeAppointmentStatus(f.db,{owner:'owner',appointmentId:'added',status:'Checked in',eventId:'checked-event',ledgerId:'second-charge',createdAt:new Date().toISOString()}));assert.equal(await used(),1);
  await f.db.query("DELETE FROM appointments WHERE id='added'");assert.equal(await used(),0);
  await book('re-added');assert.equal(await used(),1);
 }finally{await f.close();}
});

test('past-credit endpoints require owner authentication and same-origin requests',async()=>{
 const f=await fixture();const previous=process.env.APP_URL;process.env.APP_URL='https://example.test';
 try{
  const {createRequire}=await import('node:module'),ts=(await import('typescript')).default;
  const url=new URL('../app/api/studio/memberships/route.ts',import.meta.url),nativeRequire=createRequire(url),exported={};
  const compiled=ts.transpileModule(await readFile(url,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
  new Function('require','exports',compiled)(path=>path.endsWith('/server/database.mjs')?{getPool:()=>({...f.db,connect:async()=>f.db})}:path.endsWith('/lib/auth')?{requireOwner:async req=>{const owner=req.headers.get('x-test-owner');if(!owner)throw Error('AUTH_REQUIRED');return owner;}}:nativeRequire(path),exported);
  const request=(owner='owner',origin='https://example.test',payload={action:'applyPastMemberCredit',...args})=>new Request('https://example.test/api/studio/memberships',{method:'POST',headers:{origin,'content-type':'application/json',...(owner?{'x-test-owner':owner}:{})},body:JSON.stringify(payload)});
  assert.equal((await exported.POST(request(''))).status,401);
  assert.equal((await exported.POST(request('owner','https://foreign.test'))).status,403);
  const other=await exported.POST(request('other'));assert.notEqual(other.status,200);
  assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,0);
  await f.db.query("UPDATE appointments SET data=$1 WHERE id='visit'",[JSON.stringify({...f.data,memberNumber:null,email:''})]);
  const calendar={action:'applyCalendarCredit',memberNumber:'tp010190',appointmentId:'visit',reason:'Past attendance from schedule'};
  const apply=()=>exported.POST(request('owner','https://example.test',calendar));
  const applied=await apply();assert.equal(applied.status,200,await applied.clone().text());
  assert.equal((await applied.json()).remaining,4);
  assert.equal((await (await apply()).json()).alreadyDeducted,true);
  assert.equal((await f.db.query("SELECT data::jsonb->>'memberNumber' AS number FROM appointments WHERE id='visit'")).rows[0].number,'TP010190');
 }finally{if(previous===undefined)delete process.env.APP_URL;else process.env.APP_URL=previous;await f.close();}
});


test('past owner save and membership debit commit atomically and retries or attendance corrections cannot double debit',async()=>{
 const f=await fixture();try{
 const service={id:'s',name:'Session',duration:60,price:50};
 await f.db.query('UPDATE settings SET data=$1 WHERE owner=$2',[JSON.stringify({open:8,close:20,buffer:0,services:[service],staff:[{id:'coach',services:['s']}],bookableSessions:[]}),'owner']);
 const booking={pool:{...f.db,connect:async()=>f.db},owner:'owner',services:[service],staff:'coach',date:'2020-01-02',start:600,duration:60,buffer:0,id:'deducted-booking',applyPastMembership:true,data:{...f.data,pastSessionOverride:{reason:'Owner recorded a past booking',owner:'owner'}}};
 const result=await confirmBooking(booking);assert.equal(result.membershipUsage.remaining,4);
 const saved=(await f.db.query('SELECT * FROM appointments WHERE id=$1',[booking.id])).rows[0];assert.equal(saved.status,'Checked in');assert.equal(JSON.parse(saved.data).membershipCovered,true);assert.equal(JSON.parse(saved.data).price,0);assert.equal(JSON.parse(saved.data).originalPrice,50);
 assert.equal((await confirmBooking(booking)).duplicate,true);
 const {changeAppointmentStatus}=await import('../server/appointment-membership-usage.mjs');
 await transaction(f.db,()=>changeAppointmentStatus(f.db,{owner:'owner',appointmentId:booking.id,status:'No-show',eventId:'status-event',ledgerId:'unused-ledger',createdAt:new Date().toISOString()}));
 assert.equal((await f.db.query('SELECT sessions_used FROM customer_memberships')).rows[0].sessions_used,1);
 assert.equal((await f.db.query("SELECT count(*)::int n FROM membership_session_ledger WHERE appointment_id=$1",[booking.id])).rows[0].n,1);
 // Failure after inserting the appointment and slot locks must roll back both.
 await f.db.query('UPDATE customer_memberships SET sessions_used=sessions_included');
 const failed={...booking,id:'exhausted-booking',date:'2020-01-03',data:{...f.data,pastSessionOverride:booking.data.pastSessionOverride}};
 await assert.rejects(()=>confirmBooking(failed),/remaining/);
 assert.equal((await f.db.query('SELECT id FROM appointments WHERE id=$1',[failed.id])).rows.length,0);
 assert.equal((await f.db.query('SELECT appointment FROM slots WHERE appointment=$1',[failed.id])).rows.length,0);
 await assert.rejects(()=>confirmBooking({...failed,id:'public-attempt',submissionOrigin:'https://example.test'}),/Only an owner/);
 await assert.rejects(()=>confirmBooking({...failed,id:'future-attempt',date:'2099-01-01'}),/Only an owner/);
 }finally{await f.close();}
});

test('a player can move all unreserved credits, undo it, and receive it once at renewal',async()=>{
 const f=await fixture();try{
  const {setMembershipCarryover}=await import('../server/membership-carryover.mjs');
  const {membershipAnchor,monthlyPeriod,refreshMemberPeriod}=await import('../server/membership-periods.mjs');
  const {clientCardBalance}=await import('../server/client-card-balance.mjs');
  const initial=new Date();initial.setUTCDate(1);initial.setUTCHours(12,0,0,0);initial.setUTCMonth(initial.getUTCMonth()-1);
  const period=monthlyPeriod(membershipAnchor({initial_paid_at:initial})),next=monthlyPeriod(membershipAnchor({initial_paid_at:initial}),period.end);
  await f.db.query("UPDATE customer_memberships SET initial_paid_at=$1,credit_period_start=$2,credit_period_end=$3,paid_through=$4",[initial,period.start,period.end,next.end]);
  const get=async()=>(await f.db.query('SELECT m.*,p.weekly_sessions FROM customer_memberships m JOIN membership_plans p ON m.plan_id=p.id')).rows[0];
  const pool={connect:async()=>f.db},opts={owner:'owner',businessId:'biz',id:'member',periodEnd:period.end.toISOString()};
  const original=await refreshMemberPeriod(f.db,await get());
  const preview=clientCardBalance(original);
  await setMembershipCarryover(pool,{...opts,enabled:true});
  await setMembershipCarryover(pool,{...opts,enabled:true});
  const reduced=await refreshMemberPeriod(f.db,await get());
  assert.equal(reduced.sessions_included,0);
  assert.equal(reduced.sessions_used,0);
  assert.equal(clientCardBalance(reduced).nextTotal,preview.nextTotal+original.sessions_included);
  await setMembershipCarryover(pool,{...opts,enabled:false});
  assert.equal((await get()).sessions_included,original.sessions_included);
  await f.db.query("UPDATE customer_memberships SET sessions_used=sessions_included-1");
  await f.db.query("UPDATE appointments SET date=$1,data=$2 WHERE id='visit'",[period.start.toISOString().slice(0,10),JSON.stringify({...f.data,membershipCovered:true})]);
  await assert.rejects(setMembershipCarryover(pool,{...opts,enabled:true}),/unreserved/);
  await f.db.query('UPDATE customer_memberships SET sessions_used=0');
  await setMembershipCarryover(pool,{...opts,enabled:true});
  assert.equal((await get()).carry_sessions_out,original.sessions_included-1);
  await f.db.query("UPDATE appointments SET status='Cancelled' WHERE id='visit'");
  await setMembershipCarryover(pool,{...opts,enabled:true});
  const after=await refreshMemberPeriod(f.db,await get(),new Date(+period.end+60000));
  assert.equal(after.sessions_included,preview.nextTotal+original.sessions_included);
  assert.equal(after.carry_credit_out,false);
  assert.equal((await refreshMemberPeriod(f.db,await get(),new Date(+period.end+120000))).sessions_included,preview.nextTotal+original.sessions_included);
  await assert.rejects(setMembershipCarryover(pool,{...opts,enabled:true}),/Refresh/);
 }finally{await f.close();}
});
