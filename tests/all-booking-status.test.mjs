import {randomUUID} from 'node:crypto';
import {memberRegistrationIdentity} from '../server/member-id-policy.mjs';
import {dateOnly,registrationAnswerRows} from '../server/client-registration-fields.mjs';
import {clientCardBalance} from '../server/client-card-balance.mjs';
import {loadMembershipAttendance,membershipAttendanceBreakdown} from '../server/membership-attendance.mjs';
import {attachCardPayments} from '../server/client-card-payments.mjs';
import {currentProfileQuestions} from '../server/current-profile-questions.mjs';
import {createRoot} from 'react-dom/client';
import {JSDOM} from 'jsdom';
import {deletionErrorMessage} from '../server/deletion-error.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import ts from 'typescript';
import React from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {PGlite} from '@electric-sql/pglite';
import {allBookingStatusRows,filterBookingStatusRows} from '../server/booking-status.mjs';
import {buildClientDirectory,pendingBookingAsAppointment} from '../server/client-history.mjs';
import {decorateBookingTimeline} from '../server/booking-timeline.mjs';
import {clientProfileEditToken} from '../server/update-client-profile.mjs';
import {applyClientProfiles} from '../server/client-profile-logic.mjs';
const compile=source=>ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX,target:ts.ScriptTarget.ES2022}}).outputText;
const url=source=>'data:text/javascript;base64,'+Buffer.from(source).toString('base64');
const settings={services:[{id:'training',name:'Private Session',category:'Activity'}],staff:[{id:'coach',name:'Private Coach'}]};
const data=(name)=>({name,email:name.toLowerCase()+'@example.test',phone:'4045550111',memberNumber:name==='Alex'?'AL010190':'BL010190',services:['Private Session'],serviceIds:['training'],price:67.5,created:'2026-10-22T11:00:00Z',customAnswers:{position:'Goalkeeper'},customFieldLabels:{position:'Player Position'}});
const appointment=(id,name)=>({id,date:'2026-10-23',start:600,duration:60,staff:'coach',status:'Confirmed',data:JSON.stringify(data(name))});
const pending={id:'request-b',date:'2026-10-24',staff_id:'coach',start_minute:720,duration:60,status:'pending',created_at:'2026-10-22T12:00:00Z',details:JSON.stringify({...data('Blair'),customerName:'Blair',customerEmail:'blair@example.test',quotedPrice:67.5})};

test('all-client feed includes every incoming request and appointment once, with independent combined filters',()=>{
 const derived=buildClientDirectory([...decorateBookingTimeline([appointment('a','Alex')]),pendingBookingAsAppointment(pending)],settings,'owner-a');
 const rows=allBookingStatusRows([...derived,derived[0]]);
 const dateObjects=rows.map((r,i)=>({...r,id:'date'+i,submittedAt:new Date(i?'2026-10-23T12:00:00Z':'2026-10-22T12:00:00Z'),bookingTimeline:[]}));
 assert.equal(allBookingStatusRows([{history:dateObjects}])[0].id,'date1','Postgres Date objects sort chronologically, not by weekday');
 assert.equal(rows.length,2);assert.equal(rows[0].clientName,'Blair');assert.equal(rows[1].clientName,'Alex');
 assert.equal(rows[0].status,'Pending approval');assert.equal(rows[0].bookingRequest,true);assert.equal(rows[1].bookingRequest,false);assert.equal(rows[0].answers[0].label,'Player Position');
 assert.equal(rows[1].serviceTypes[0],'Activity');assert.equal(rows[1].staff,'Private Coach');
 assert.equal(filterBookingStatusRows(rows,{search:'AL010190',payment:'pending',from:'2026-10-23',to:'2026-10-23'}).length,1);
 assert.equal(filterBookingStatusRows(rows,{search:'goalkeeper'}).length,0,'Search is identity/service/team; private answers remain expandable');
 assert.equal(filterBookingStatusRows(rows,{status:'Pending approval',search:'Blair'}).length,1);
 assert.equal(filterBookingStatusRows(rows,{payment:'completed'}).length,0);
 assert.equal(filterBookingStatusRows(rows,{attendedOnly:true}).length,0);
 const declined=pendingBookingAsAppointment({...pending,status:'declined',reviewed_at:'2026-10-22T13:00:00Z'});
 assert.deepEqual(JSON.parse(declined.data).bookingTimeline.at(-1),{status:'Declined',at:'2026-10-22T13:00:00Z'});
});

test('payment categories reconcile Stripe, recorded cash, membership coverage and zero-charge bookings',()=>{
 const rows=Array.from({length:5},(_,i)=>appointment('a'+i,'Alex'));
 rows[2].data=JSON.stringify({...data('Alex'),membershipCovered:true});rows[3].data=JSON.stringify({...data('Alex'),price:0});
 const decorated=decorateBookingTimeline(rows,[],[{booking_id:'a0',status:'paid',paid_at:'2026-10-22T12:00:00Z'}],[{kind:'cash_sale',data:{bookingId:'a1'}}]);
 const feed=allBookingStatusRows(buildClientDirectory(decorated,settings,'owner-a'));
 assert.equal(filterBookingStatusRows(feed,{payment:'completed'}).length,4);
 assert.deepEqual(filterBookingStatusRows(feed,{payment:'pending'}).map(row=>row.id),['a4']);
});

test('actual clients GET is owner scoped, includes archived booking history, deduplicates accepted requests and updates payments',async()=>{
 const pg=new PGlite();
 const notesMigration='118_client_note_history.sql';
 try{
  for(const file of (await readdir(new URL('../migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')&&x!==notesMigration).sort())await pg.exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
  for(const owner of ['owner-a','owner-b']){
   await pg.query('INSERT INTO users(id,email,password_hash) VALUES($1,$2,$3)',[owner,owner+'@example.test','synthetic']);
   await pg.query('INSERT INTO businesses(id,owner_id,slug,name,industry) VALUES($1,$2,$3,$4,$5)',['biz-'+owner,owner,owner,owner,'sports']);
   await pg.query('INSERT INTO settings(owner,data) VALUES($1,$2)',[owner,JSON.stringify(settings)]);
  }
  for(const [id,owner,name] of [['a','owner-a','Alex'],['secret','owner-b','OtherTenantSecret']])await pg.query('INSERT INTO appointments(id,owner,date,start,duration,staff,status,data) VALUES($1,$2,$3,$4,$5,$6,$7,$8)',[id,owner,'2026-10-23',600,60,'coach','Confirmed',JSON.stringify(data(name))]);
  for(const [id,status,apt,name] of [['accepted','accepted','a','Alex'],['pending','pending',null,'Blair'],['declined','declined',null,'Casey']])await pg.query('INSERT INTO booking_requests(id,business_id,owner_id,date,start_minute,duration,staff_id,status,appointment_id,details,reviewer) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)',[id,'biz-owner-a','owner-a','2026-10-24',720,60,'coach',status,apt,JSON.stringify({...data(name),customerName:name,customerEmail:name.toLowerCase()+'@example.test',quotedPrice:67.5}),'owner']);
  const anchor=buildClientDirectory([appointment('a','Alex')],settings,'owner-a')[0].id;
  await pg.query('INSERT INTO business_client_profiles(id,owner,source_key,name,email,archived) VALUES($1,$2,$3,$4,$5,TRUE)',['archived-profile','owner-a',anchor,'Alex','alex@example.test']);
  await pg.query("UPDATE business_client_profiles SET owner_note='Existing note',owner_note_updated_at='2026-12-02T17:30:00Z' WHERE id='archived-profile'");
  await pg.exec(await readFile(new URL('../migrations/'+notesMigration,import.meta.url),'utf8'));
  const migrated=(await pg.query("SELECT owner_notes FROM business_client_profiles WHERE id='archived-profile'")).rows[0].owner_notes;
  assert.equal(migrated.length,1);
  assert.equal(migrated[0].text,'Existing note');
  assert.equal(new Date(migrated[0].createdAt).toISOString(),'2026-12-02T17:30:00.000Z');
  const db={query:(sql,values)=>pg.query(sql,values),release(){}};
  globalThis.__bookingStatusRoute={randomUUID,memberRegistrationIdentity,validOrigin:()=>true,dateOnly,registrationAnswerRows,clientCardBalance,loadMembershipAttendance,membershipAttendanceBreakdown,attachCardPayments,currentProfileQuestions,deletionErrorMessage,clientProfileEditToken,allBookingStatusRows,decorateBookingTimeline,buildClientDirectory,pendingBookingAsAppointment,applyClientProfiles,getPool:()=>({...db,connect:async()=>db}),requireOwner:async req=>{const owner=req.headers.get('x-test-owner');if(!owner)throw Error('AUTH_REQUIRED');return owner;}};
  let source=await readFile(new URL('../app/api/studio/clients/route.ts',import.meta.url),'utf8');source=source.replace(/^import .*;$/gm,'');source='const {randomUUID,memberRegistrationIdentity,validOrigin,dateOnly,registrationAnswerRows,clientCardBalance,loadMembershipAttendance,membershipAttendanceBreakdown,attachCardPayments,currentProfileQuestions,deletionErrorMessage,clientProfileEditToken,allBookingStatusRows,decorateBookingTimeline,buildClientDirectory,pendingBookingAsAppointment,applyClientProfiles,getPool,requireOwner}=globalThis.__bookingStatusRoute;\n'+source;
  const route=await import(url(compile(source)));
  const request=owner=>new Request('https://studio.example/api/studio/clients',{headers:owner?{'x-test-owner':owner}:{}});
  assert.equal((await route.GET(request())).status,401);
  const response=await route.GET(request('owner-a'));assert.equal(response.status,200);assert.match(response.headers.get('cache-control'),/private, no-store/);
  let result=await response.json();assert.equal(result.bookings.length,3);assert.equal(result.clients.length,2,'Archived profile is absent from directory but its booking remains');
  assert.equal(result.bookings.filter(x=>x.id==='a').length,1);
  assert.equal(result.bookings.find(x=>x.id==='a').bookingRequest,false);
  assert.equal(result.bookings.find(x=>x.id==='declined').bookingRequest,true);
  assert.equal(result.bookings.find(x=>x.id==='pending').bookingRequest,true);assert.doesNotMatch(JSON.stringify(result),/OtherTenantSecret/);
  assert.equal(result.bookings.find(x=>x.id==='a').paymentTracking,'pending');
  const postNote=(owner,clientId,action,noteId,note)=>route.POST(new Request('https://studio.example/api/studio/clients',{
   method:'POST',headers:{'x-test-owner':owner,'Content-Type':'application/json'},
   body:JSON.stringify({action,clientId,noteId,note,createdAt:'1900-01-01T00:00:00Z'})
  }));
  const saveNote=(owner,clientId,note,id=randomUUID())=>postNote(owner,clientId,'saveNote',id,note);
  const deleteNote=(owner,clientId,id)=>postNote(owner,clientId,'deleteNote',id);
  const blair=result.clients.find(c=>c.name==='Blair');
  assert.equal((await saveNote('owner-b',blair.id,'Foreign note')).status,409);
  assert.equal((await saveNote('owner-a',blair.id,'x'.repeat(1001))).status,400);
  assert.equal((await saveNote('owner-a',blair.id,'  ')).status,400);
  const beforeNote=Date.now();
  const noteId=randomUUID();
  const firstNote=await saveNote('owner-a',blair.id,'Private note\nSecond line',noteId);
  assert.equal(firstNote.status,200,await firstNote.clone().text());
  const saved=await firstNote.json();
  assert.equal(saved.ownerNotes[0].id,noteId);
  assert.ok(Date.parse(saved.ownerNotes[0].createdAt)>=beforeNote-10&&Date.parse(saved.ownerNotes[0].createdAt)<=Date.now());
  assert.notEqual(saved.clientId,blair.id,'booking-only card receives a stable profile');
  const retry=await (await saveNote('owner-a',blair.id,'Private note\nSecond line',noteId)).json();
  assert.deepEqual(retry,saved);
  const second=await (await saveNote('owner-a',saved.clientId,'A separate note')).json();
  assert.deepEqual(second.ownerNotes.map(n=>n.text),['A separate note','Private note\nSecond line']);
  assert.ok(Date.parse(second.ownerNotes[0].createdAt)>=Date.parse(saved.ownerNotes[0].createdAt));
  const noted=await (await route.GET(request('owner-a'))).json();
  assert.equal(noted.clients.filter(c=>c.name==='Blair').length,1);
  const savedBlair=noted.clients.find(c=>c.id===saved.clientId);
  assert.deepEqual(savedBlair.ownerNotes,second.ownerNotes);
  assert.equal(savedBlair.history[0].id,'pending');
  assert.doesNotMatch(JSON.stringify(noted.bookings),/Private note/);
  assert.equal((await deleteNote('owner-b',saved.clientId,noteId)).status,409);
  const deleted=await (await deleteNote('owner-a',saved.clientId,noteId)).json();
  assert.deepEqual(deleted.ownerNotes,[second.ownerNotes[0]]);
  assert.deepEqual(await (await deleteNote('owner-a',saved.clientId,noteId)).json(),deleted);
  const memberOnlyId=randomUUID();
  await pg.exec("INSERT INTO membership_plans(id,business_id,name,interval_unit,price_cents,sessions_included) VALUES('note-plan','biz-owner-a','Note Plan','month',10000,10)");
  await pg.query("INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,price_cents,sessions_included,stripe_account_id) VALUES($1,'biz-owner-a','note-plan','Member Only','member@example.test',10000,10,'manual')",[memberOnlyId]);
  const memberCard=await saveNote('owner-a','membership-'+memberOnlyId,'Member note');
  assert.equal(memberCard.status,200,await memberCard.clone().text());
  const memberResults=(await (await route.GET(request('owner-a'))).json()).clients.filter(c=>c.name==='Member Only');
  assert.equal(memberResults.length,1);
  assert.equal(memberResults[0].ownerNotes[0].text,'Member note');
  assert.equal(memberResults[0].membershipName,'Note Plan');
  await pg.query("INSERT INTO events(id,owner,created,kind,data) VALUES('paid','owner-a',$1,'cash_sale',$2)",['2026-10-22T14:00:00Z',JSON.stringify({bookingId:'a'})]);
  result=await (await route.GET(request('owner-a'))).json();assert.equal(result.bookings.find(x=>x.id==='a').paymentTracking,'completed');
  assert.ok(result.bookings.find(x=>x.id==='a').bookingTimeline.some(x=>x.status==='Payment completed'));
  const other=await (await route.GET(request('owner-b'))).json();assert.equal(other.bookings.length,1);assert.equal(other.bookings[0].clientName,'OtherTenantSecret');assert.doesNotMatch(JSON.stringify(other),/blair@example/);

  await pg.exec(`
   INSERT INTO membership_plans(id,business_id,name,price_cents,sessions_included,interval_unit)
   VALUES('training-plan','biz-owner-a','Training',10000,10,'month');
   INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,member_number,status,price_cents,
    sessions_included,sessions_used,stripe_account_id,initial_paid_at,credit_period_start,credit_period_end)
   VALUES('membership','biz-owner-a','training-plan','Taylor','taylor@example.test','TA1001','active',10000,
    10,8,'manual','2020-01-01','2020-01-01','2099-01-01');
  `);
  const visits=[
   ...Array.from({length:7},(_,i)=>({id:'current-'+i,status:i===0?'Checked-in':'Checked in',period:'2020-01-01'})),
   {id:'missed',status:'No-show',period:'2020-01-01'},
   {id:'previous',status:'Attended',period:'2019-12-01'},
   {id:'separate',status:'Completed',period:null}
  ];
  for(const visit of visits){
   await pg.query(`INSERT INTO appointments(id,owner,date,start,duration,staff,status,data)
    VALUES($1,'owner-a','2026-10-26',600,60,'coach',$2,$3)`,[visit.id,visit.status,JSON.stringify({...data('Taylor'),memberNumber:'TA1001'})]);
   if(visit.period){
    await pg.query(`INSERT INTO membership_session_ledger(id,business_id,membership_id,appointment_id,event_type,session_delta)
     VALUES($1,'biz-owner-a','membership',$1,'session_used',-1)`,[visit.id]);
    await pg.query('UPDATE membership_session_ledger SET usage_period_start=$1 WHERE id=$2',[visit.period,visit.id]);
   }
  }
  const enrollmentResponse=await route.GET(request('owner-a'));
  assert.equal(enrollmentResponse.status,200,await enrollmentResponse.clone().text());
  const client=(await enrollmentResponse.json()).clients.find(c=>c.name==='Taylor');
  assert.equal(client.attendedSessions,9);
  assert.equal(client.balances[0].used,8);
  assert.equal(client.balances[0].left,2);
  assert.deepEqual(client.balances[0].attendance,{attended:7,noShows:1,other:0,balanceDifference:0});
  assert.deepEqual(client.history.find(v=>v.id==='previous').membershipCredits,[{plan:'Training',periodStart:'2019-12-01',scope:'Another period'}]);
  assert.deepEqual(client.history.find(v=>v.id==='separate').membershipCredits,[]);
  await pg.query("UPDATE appointments SET status='Cancelled' WHERE id='current-1'");
  const cancelled=(await (await route.GET(request('owner-a'))).json()).clients.find(c=>c.name==='Taylor');
  assert.equal(cancelled.attendedSessions,8);
  assert.equal(cancelled.balances[0].used,7);
  assert.equal(cancelled.balances[0].attendance.attended,6);
  const foreign=await loadMembershipAttendance(db,'owner-b');
  assert.equal(foreign.byMembership.size,0);
 }finally{delete globalThis.__bookingStatusRoute;await pg.close();}
});

test('all-client table renders screenshot columns, expandable answers, timelines and payment states',async()=>{
 const require=createRequire(import.meta.url);
 const react=pathToFileURL(require.resolve('react')).href,jsx=pathToFileURL(require.resolve('react/jsx-runtime')).href;
 const transpile=source=>compile(source).replaceAll('"react"',JSON.stringify(react)).replaceAll("'react'",JSON.stringify(react)).replaceAll('"react/jsx-runtime"',JSON.stringify(jsx));
 const modal=url(transpile(await readFile(new URL('../app/components/membership-modal.tsx',import.meta.url),'utf8')).replace("'lucide-react'",JSON.stringify(pathToFileURL(require.resolve('lucide-react')).href)));
 const sortable=url(transpile(await readFile(new URL('../app/components/sortable-table.tsx',import.meta.url),'utf8')).replace("'./membership-modal'",JSON.stringify(modal)));
 const expandable=url(transpile(await readFile(new URL('../app/components/expandable-details-group.tsx',import.meta.url),'utf8')));
 const defaults=url(compile(await readFile(new URL('../lib/defaults.ts',import.meta.url),'utf8')));
 let source=await readFile(new URL('../app/components/owner-booking-status.tsx',import.meta.url),'utf8');
 for(const [from,to] of [['./expandable-details-group',expandable],['./sortable-table',sortable],['lucide-react',pathToFileURL(require.resolve('lucide-react')).href],['../../lib/defaults',defaults],['../../server/booking-status.mjs',new URL('../server/booking-status.mjs',import.meta.url).href],['../../server/client-registration-fields.mjs',new URL('../server/client-registration-fields.mjs',import.meta.url).href]])source=source.replace("'"+from+"'",JSON.stringify(to));
 const {default:Component}=await import(url(transpile(source)));
 const rows=allBookingStatusRows(buildClientDirectory([...decorateBookingTimeline([appointment('a','Alex')],[],[{booking_id:'a',status:'paid',paid_at:'2026-10-22T13:00:00Z'}]),pendingBookingAsAppointment(pending)],settings,'owner-a'));
 const html=renderToStaticMarkup(React.createElement(Component,{bookings:rows,onDelete:async()=>false}));
 for(const label of ['Booking Status','Activity date / time','Service used','Service type','Session','Team','Status / booking timeline','Payment','Quote','Alex','Blair','Delete appointment','Delete booking request','Booking answers (1)','Player Position','Goalkeeper','+ Booking timeline','Payment completed','Pending approval','$67.50'])assert.ok(html.includes(label),label);
 assert.match(html,/Expand all booking details/);assert.match(html,/sf-booking-payment completed/);assert.match(html,/sf-booking-payment pending/);assert.match(html,/Search all bookings/);assert.match(html,/2 of 2 bookings/);
 const dom=new JSDOM('<div id="root"></div>');
 const previous={window:globalThis.window,document:globalThis.document,IS_REACT_ACT_ENVIRONMENT:globalThis.IS_REACT_ACT_ENVIRONMENT};
 Object.assign(globalThis,{window:dom.window,document:dom.window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const root=createRoot(document.getElementById('root'));
 const deleted=[];
 try{
  await React.act(()=>root.render(React.createElement(Component,{bookings:rows,onDelete:async(booking,onError)=>{
   deleted.push(booking);
   if(booking.bookingRequest)onError('Resolve the open card payment first.');
   return false;
  }})));
  const click=label=>React.act(async()=>{[...document.querySelectorAll('button')].find(button=>button.textContent===label).click();});
  await click('Delete booking request');
  assert.deepEqual(deleted[0],{id:'request-b',name:'Blair',date:'2026-10-24',start:720,bookingRequest:true});
  assert.equal(document.querySelector('[role="alert"]').textContent,'Resolve the open card payment first.');
  await click('Delete appointment');
  assert.equal(deleted[1].id,'a');assert.equal(deleted[1].bookingRequest,false);
 }finally{await React.act(()=>root.unmount());Object.assign(globalThis,previous);dom.window.close();}
 const empty=renderToStaticMarkup(React.createElement(Component,{bookings:[],onDelete:async()=>false}));assert.match(empty,/Incoming bookings will appear here for all clients/);
});

test('client notes render separate Eastern timestamps and require confirmation to delete',async()=>{
 const require=createRequire(import.meta.url);
 const resolve=pkg=>JSON.stringify(pathToFileURL(require.resolve(pkg)).href);
 const render=source=>compile(source).replaceAll('"react"',resolve('react')).replaceAll("'react'",resolve('react')).replaceAll('"react/jsx-runtime"',resolve('react/jsx-runtime')).replaceAll("'lucide-react'",resolve('lucide-react'));
 const modal=url(render(await readFile(new URL('../app/components/membership-modal.tsx',import.meta.url),'utf8')));
 const source=await readFile(new URL('../app/components/owner-client-notes.tsx',import.meta.url),'utf8');
 const {default:Notes}=await import(url(render(source).replace("'./membership-modal'",JSON.stringify(modal))));
 const notes=[
  {id:'winter',text:'Winter note',createdAt:'2026-12-02T17:00:00.000Z'},
  {id:'summer',text:'Summer note',createdAt:'2026-07-02T16:00:00.000Z'}
 ];
 const html=renderToStaticMarkup(React.createElement(Notes,{name:'Example',notes,onAdd:async()=>{},onDelete:async()=>{}}));
 assert.match(html,/Dec 2, 2026, 12:00:00 PM EST/);
 assert.match(html,/Jul 2, 2026, 12:00:00 PM EDT/);
 const dom=new JSDOM('<div id="root"></div>');
 const {window}=dom;
 window.HTMLDialogElement.prototype.showModal=function(){this.open=true;};
 window.HTMLDialogElement.prototype.close=function(){this.open=false;};
 const previous={window:globalThis.window,document:globalThis.document,IS_REACT_ACT_ENVIRONMENT:globalThis.IS_REACT_ACT_ENVIRONMENT};
 Object.assign(globalThis,{window,document:window.document,IS_REACT_ACT_ENVIRONMENT:true});
 const root=createRoot(document.getElementById('root'));
 const deleted=[];
 function Harness(){
  const [items,setItems]=React.useState(notes);
  return React.createElement(Notes,{name:'Example',notes:items,onAdd:async()=>{},onDelete:async id=>{
   deleted.push(id);
   setItems(items=>items.filter(note=>note.id!==id));
  }});
 }
 try{
  await React.act(()=>root.render(React.createElement(Harness)));
  const click=selector=>React.act(async()=>{document.querySelector(selector).click();});
  await click('.sf-client-note-list li button');
  assert.equal(document.querySelector('dialog').open,true);
  assert.deepEqual(deleted,[]);
  await click('dialog .sf-client-note-actions .outline');
  assert.equal(document.querySelector('dialog'),null);
  assert.equal(document.querySelectorAll('.sf-client-note-list li').length,2);
  await click('.sf-client-note-list li button');
  await click('dialog .sf-client-note-actions .primary');
  assert.deepEqual(deleted,['winter']);
  assert.equal(document.querySelector('dialog'),null);
  assert.equal(document.querySelector('.sf-client-note-list li p').textContent,'Summer note');
 }finally{
  await React.act(()=>root.unmount());
  Object.assign(globalThis,previous);
  window.close();
 }
});
