import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {PGlite} from '@electric-sql/pglite';
import {createRescheduleLink,customerReschedule,rescheduleAccess} from '../server/client-reschedule.mjs';
import {queueBookingReceipt} from '../server/booking-receipts.mjs';
import {memberSessionStatus} from '../server/member-session-status.mjs';

test('email access moves only the selected booking and preserves its payment and approval state',async()=>{
 const db=new PGlite();
 try{
  const folder=new URL('../migrations/',import.meta.url);
  for(const file of (await readdir(folder)).filter(f=>f.endsWith('.sql')).sort())await db.exec(await readFile(new URL(file,folder),'utf8'));
  await db.exec("INSERT INTO users(id,email,password_hash) VALUES('owner','owner@example.test','x'),('other','other@example.test','x'); INSERT INTO businesses(id,owner_id,slug,name,status) VALUES('club','owner','club','Club','active'),('foreign','other','foreign','Other','active')");
  const config={open:8,close:18,buffer:0,services:[{id:'train',name:'Training',duration:30}],staff:[{id:'coach',services:['train']}]};
  const data={name:'Client',email:'client@example.test',memberNumber:'CA081413',serviceIds:['train'],services:['Training'],price:35,paymentStatus:'paid'};
  const date='2030-11-08',next='2030-11-09',clock={date:'2030-11-01',minutes:600};
  await db.query('INSERT INTO settings(owner,data) VALUES($1,$2)',['owner',JSON.stringify(config)]);
  await db.query("INSERT INTO appointments(id,owner,date,staff,start,duration,status,data) VALUES('confirmed','owner',$1,'coach',600,30,'Confirmed',$2),('occupied','owner',$3,'coach',630,30,'Confirmed','{}')",[date,JSON.stringify(data),next]);
  await db.query("INSERT INTO slots(owner,date,staff,minute,appointment) VALUES('owner',$1,'coach',600,'confirmed'),('owner',$1,'coach',615,'confirmed')",[date]);
  await db.query("INSERT INTO booking_requests(id,business_id,owner_id,date,staff_id,start_minute,duration,status,details,appointment_id) VALUES('approved','club','owner',$1,'coach',600,30,'accepted',$2,'confirmed'),('pending','club','owner',$1,'coach',660,30,'pending',$2,NULL)",[date,JSON.stringify(data)]);
  await queueBookingReceipt(db,{owner:'owner',bookingId:'pending',date,start:660,duration:30,staff:'coach',data,origin:'https://example.test',pending:true});
  const receipt=(await db.query("SELECT message FROM booking_receipt_emails WHERE booking_key='pending'")).rows[0].message;
  const link=receipt.actions.find(action=>action.label==='Reschedule appointment').url;
  const token=new URLSearchParams(new URL(link).hash.slice(1)).get('token');
  assert.equal(await rescheduleAccess(db,'foreign',token),null);
  const pending=await rescheduleAccess(db,'club',token);
  assert.equal(pending.bookingId,'pending');
  const status=await memberSessionStatus(db,'owner',data.memberNumber,config,new Date('2030-11-01T16:00:00Z'));
  assert.deepEqual(status.upcoming.map(row=>row.rescheduleBookingId),['confirmed','pending']);
  await customerReschedule(db,pending,{action:'move',date:next,start:720,source:{date,start:660}},{clock});
  const requested=(await db.query("SELECT * FROM booking_requests WHERE id='pending'")).rows[0];
  assert.equal(requested.status,'pending');
  assert.equal(requested.appointment_id,null);
  assert.equal(requested.start_minute,720);
  assert.equal(JSON.parse(requested.details).start,720);
  const confirmed={owner:'owner',bookingId:'approved'};
  await assert.rejects(customerReschedule(db,confirmed,{action:'move',date:next,start:630,source:{date,start:600}},{clock}),/no longer available/);
  await customerReschedule(db,confirmed,{action:'move',date:next,start:660,source:{date,start:600}},{clock});
  const moved=(await db.query("SELECT * FROM appointments WHERE id='confirmed'")).rows[0];
  assert.equal(moved.start,660);assert.equal(moved.status,'Confirmed');
  assert.equal(JSON.parse(moved.data).paymentStatus,'paid');
  assert.deepEqual((await db.query("SELECT date,minute FROM slots WHERE appointment='confirmed' ORDER BY minute")).rows,[{date:next,minute:660},{date:next,minute:675}]);
  await assert.rejects(customerReschedule(db,confirmed,{action:'move',date:next,start:690,source:{date,start:600}},{clock}),/already moved/);
  const grouped={...config,bookableSessions:[
   {id:'old-class',date,staff:'coach',service:'train',start:780,capacity:3},
   {id:'new-class',date:next,staff:'coach',service:'train',start:780,capacity:2}
  ]};
  await db.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(grouped)]);
  await db.query("INSERT INTO appointments(id,owner,date,staff,start,duration,status,data) VALUES('group','owner',$1,'coach',780,30,'Confirmed',$2)",[date,JSON.stringify({...data,sessionId:'old-class'})]);
  const group={owner:'owner',bookingId:'group'};
  assert.deepEqual(await customerReschedule(db,group,{action:'availability',date:next},{clock}),{slots:[{start:780,remaining:2}]});
  await customerReschedule(db,group,{action:'move',date:next,start:780,source:{date,start:780}},{clock});
  assert.equal((await db.query("SELECT data::jsonb->>'sessionId' AS session FROM appointments WHERE id='group'")).rows[0].session,'new-class');
  const oldLink=await createRescheduleLink(db,{...confirmed,slug:'club',origin:'https://example.test'});
  await db.query("UPDATE customer_booking_access SET expires_at=now()-interval '1 second'");
  assert.equal(await rescheduleAccess(db,'club',new URL(oldLink).hash.slice(7)),null);
 }finally{await db.close();}
});
