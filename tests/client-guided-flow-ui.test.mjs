import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {fileURLToPath} from 'node:url';
import {resolve,dirname} from 'node:path';
import ts from 'typescript';
import {JSDOM} from 'jsdom';
process.env.NODE_ENV='test';
const React=await import('react'),{act}=React,require=createRequire(import.meta.url);
function load(file){
 const source=ts.transpileModule(readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText,exported={};
 new Function('require','exports',source)(id=>{
  if(id.includes('/components/')){
   if(id.endsWith('/registration-fields'))return {__esModule:true,default:({values,onValue})=>React.createElement('label',null,'First name',React.createElement('input',{required:true,value:values.firstName||'',onChange:e=>onValue('firstName',e.target.value)}))};
   if(id.endsWith('/booking-introduction')||id.endsWith('/service-booking-actions')||id.endsWith('/public-availability-calendar'))return load(resolve(dirname(file),id+'.tsx'));
   return {__esModule:true,default:()=>null,makeBookingPayment:()=>{throw Error('Payment must not start during navigation');}};
  }
  if(id.startsWith('.')){const path=resolve(dirname(file),id);if(id.endsWith('.mjs'))return require(path);return load(path+'.ts');}
  return require(id);
 },exported);return exported;
}
const root=fileURLToPath(new URL('../',import.meta.url));
const Booking=load(resolve(root,'app/book/page.tsx')).default,Membership=load(resolve(root,'app/membership/[slug]/page.tsx')).default;
async function fixture(kind,{available=true,defer=false,processingFeeBps=0,defaultCoach=false,scheduledOnly=false,rememberedName,sessionDate='2030-05-10',multipleSessions=false,calendarSessions=false,fullCalendar=false,additionalRegularTime=false}={}){
 const dom=new JSDOM('<div id="app"></div>',{url:'https://example.test/'+(kind==='booking'?'book':'membership')+'/example',pretendToBeVisual:true});
 const names=['window','document','navigator','Event','fetch','IS_REACT_ACT_ENVIRONMENT'],old=Object.fromEntries(names.map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]));
 for(const [k,v]of Object.entries({window:dom.window,document:dom.window.document,navigator:dom.window.navigator,Event:dom.window.Event,IS_REACT_ACT_ENVIRONMENT:true}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
 Object.defineProperty(document,'visibilityState',{value:'visible',configurable:true});
 const scrolled=[];dom.window.HTMLElement.prototype.scrollIntoView=function(options){scrolled.push({element:this,options});};window.matchMedia=()=>({matches:true});
 const state={available,defer,release:null,fail:false,writeError:false,holdWrite:false,releaseWrite:null,wrongSession:false},calls=[];
 const session={id:'session',service:'a',staff:'coach',start:600,name:'Scheduled Training',staffName:'Coach',staffVisible:true,autoAssignStaff:true,capacity:4,remaining:fullCalendar?0:2};
 const sessions=multipleSessions?[session,{...session,id:'session2',start:660,name:'Second training'}]:[session];
 const config={slug:'example',name:'Example',open:8,close:18,policy:'Terms',processingFeeBps,services:[{id:'a',name:'Training',scheduledSessionsOnly:scheduledOnly,price:90,duration:30,paymentOptions:{online:true,onsite:true}},{id:'b',name:'Coaching',defaultStaffId:defaultCoach?'coach':'',price:60,duration:30,paymentOptions:{online:true,onsite:true}}],staff:[{id:'coach',name:'Coach',role:'Trainer',services:['a','b'],bookingVisible:true}],theme:'sage'};
 globalThis.fetch=async(url,options={})=>{
  const body=options.body?JSON.parse(options.body):{};calls.push({url,body});
  if(!options.method)return Response.json(kind==='booking'?{config}:{slug:'example',name:'Example',processingFeeBps,plans:[{id:'p',name:'Ten sessions',priceCents:10000,interval:'month',billingType:'package',usageSummary:'10 sessions',groupId:null}],groups:[],canPay:true,registrationConfig:{}});
  if(body.action==='session_calendar')return Response.json({days:[{date:sessionDate,sessions}]});
  if(body.action==='calendar')return Response.json({days:calendarSessions?[{date:sessionDate,available:sessions.filter(v=>v.remaining>0).length+(additionalRegularTime?1:0),sessions}]:defaultCoach?[{date:'2030-05-10',available:3,sessions:[]}]:[]});
  if(body.action==='availability'){
   if(state.defer){state.defer=false;await new Promise(r=>state.release=r);}
   if(state.fail)return Response.json({error:'Unable to verify availability. Try another time.'},{status:400});
   return Response.json({slots:state.available?[600]:[],sessionAvailability:{600:{id:state.wrongSession?'different-session':'session',remaining:state.available?2:0,capacity:4}}});
  }
  if(body.action==='requestMembership'){
   if(state.holdWrite)await new Promise(r=>state.releaseWrite=r);
   return state.writeError?Response.json({error:'Review your registration details.'},{status:400}):Response.json({memberNumber:'TE1001'});
  }
  throw Error('Unexpected write '+JSON.stringify(body));
 };
 if(rememberedName)window.localStorage.setItem('selahflow:remembered-booking-name:example',rememberedName);
 const {createRoot}=await import('react-dom/client'),reactRoot=createRoot(document.querySelector('#app'));
 await act(async()=>reactRoot.render(React.createElement(kind==='booking'?Booking:Membership)));
 const click=async text=>{const button=[...document.querySelectorAll('button')].find(b=>b.textContent.includes(text));assert.ok(button,'Missing '+text);await act(async()=>button.click());};
 const change=async(el,value)=>{await act(async()=>{Object.getOwnPropertyDescriptor(dom.window[el.tagName==='SELECT'?'HTMLSelectElement':'HTMLInputElement'].prototype,'value').set.call(el,value);el.dispatchEvent(new Event(el.tagName==='SELECT'?'change':'input',{bubbles:true}));});};
 return {state,calls,scrolled,click,change,cleanup:async()=>{await act(async()=>reactRoot.unmount());dom.window.close();for(const k of names){if(old[k])Object.defineProperty(globalThis,k,old[k]);else delete globalThis[k];}}};
}
test('offer selection advances to details, focuses the step and preserves entered values on Back',async()=>{
 const f=await fixture('membership',{processingFeeBps:290});try{
  assert.match(document.querySelector('.sf-membership-plans button strong').textContent,/\$100\.00/);
  assert.doesNotMatch(document.querySelector('.sf-membership-plans').textContent,/\$102\.90/);
  await f.click('Ten sessions');
  assert.match(document.querySelector('.sf-membership-order').textContent,/\$102\.90.*\$2\.90 processing fee/);assert.equal(document.activeElement.getAttribute('aria-label'),'Membership or package step 2 of 2');
  assert.equal(f.scrolled.at(-1).options.behavior,'instant');
  const field=[...document.querySelectorAll('input')].find(e=>e.required&&e.type==='text');await f.change(field,'Alex');
  await f.click('Choose another plan');assert.equal(document.activeElement.getAttribute('aria-label'),'Membership or package step 1 of 2');
  await f.click('Ten sessions');assert.equal([...document.querySelectorAll('input')].find(e=>e.required&&e.type==='text').value,'Alex');
  assert.ok([...document.querySelectorAll('button')].find(b=>b.textContent==='Make Payment').disabled);
  assert.equal(f.calls.filter(c=>c.body.action).length,0,'Navigation must not purchase or register');
 }finally{await f.cleanup();}
});
test('replacing a selected service stays on Services; choosing an available time advances and Back restores selection',async()=>{
 const f=await fixture('booking');try{
  await f.click('Training');await f.click('Coaching');assert.equal(document.querySelectorAll('.booking-service[aria-pressed=true]').length,1);
  assert.equal(document.querySelector('.sf-client-next-actions > div > b').textContent,'$60.00');
  assert.doesNotMatch(document.querySelector('.sf-client-next-actions').textContent,/processing fee/);
  await f.click('Continue to available times');await f.change(document.querySelector('select'),'coach');
  assert.equal(document.activeElement.getAttribute('aria-label'),'Choose an available time');
  const slot=document.querySelector('.slot-grid button');assert.ok(slot);await act(async()=>slot.click());
  assert.equal(document.activeElement.getAttribute('aria-label'),'Booking step 3 of 3');
  assert.ok(document.querySelector('#public-confirm'));await f.click('Back');assert.equal(document.activeElement.getAttribute('aria-label'),'Booking step 2 of 3');
  await f.click('Edit services');assert.equal(document.activeElement.getAttribute('aria-label'),'Booking step 1 of 3');
  assert.equal(document.querySelectorAll('.booking-service[aria-pressed=true]').length,1);assert.equal(f.calls.some(c=>c.body.action==='book'),false);
 }finally{await f.cleanup();}
});
test('service cards keep base prices and only the service selection footer adds the processing fee',async()=>{
 const f=await fixture('booking',{processingFeeBps:290});try{
  const footer=()=>document.querySelector('.sf-client-next-actions');
  assert.doesNotMatch(footer().textContent,/processing fee/);
  await f.click('Training');
  assert.equal(footer().querySelector('b').textContent,'$92.61');
  assert.match(footer().textContent,/\$90\.00 \+ \$2\.61 processing fee/);
  await f.click('Coaching');
  assert.deepEqual([...document.querySelectorAll('.booking-service > b')].map(price=>price.textContent),['$90.00','$60.00']);
  assert.equal(footer().querySelector('b').textContent,'$61.74');
  assert.match(footer().textContent,/\$60\.00 \+ \$1\.74 processing fee/);
  await f.click('Continue to available times');
  assert.doesNotMatch(footer().textContent,/processing fee/);
 }finally{await f.cleanup();}
});
test('scheduled-only service sends customers to its available sessions',async()=>{
 const f=await fixture('booking',{scheduledOnly:true});try{
  await f.click('Training');
  await f.click('Continue to available times');
  assert.match(document.body.textContent,/Choose one of the scheduled sessions for this service/);
  assert.doesNotMatch(document.body.textContent,/Check available times|Select a team member/);
  await f.click('Scheduled Training');
  assert.ok(document.querySelector('#public-confirm'));
  assert.ok(f.calls.some(c=>c.body.action==='availability'&&c.body.sessionId==='session'));
  assert.equal(f.calls.some(c=>c.body.action==='book'),false);
 }finally{await f.cleanup();}
});
test('scheduled session waits for availability, then advances without making a booking',async()=>{
 const f=await fixture('booking',{defer:true});try{
  await f.click('Scheduled Training');
  assert.equal(document.querySelector('#public-confirm'),null);assert.equal([...document.querySelectorAll('button')].find(b=>b.textContent.includes('Scheduled Training')).disabled,true);
  await act(async()=>f.state.release());assert.equal(document.activeElement.getAttribute('aria-label'),'Booking step 3 of 3');
  assert.equal(f.calls.some(c=>c.body.action==='book'),false);
 }finally{await f.cleanup();}
});
for(const failure of ['full','network'])test('scheduled session '+failure+' failure keeps client on time selection and focuses recovery',async()=>{
 const f=await fixture('booking',{available:failure!=='full'});try{
  f.state.fail=failure==='network';await f.click('Training');await f.click('Continue to available times');await f.click('Scheduled Training');
  assert.equal(document.querySelector('#public-confirm'),null);assert.equal(document.activeElement.getAttribute('role'),'alert');
  assert.match(document.activeElement.textContent,failure==='full'?/no longer available/:/Unable to verify/);
  assert.equal(f.calls.some(c=>c.body.action==='book'),false);
 }finally{await f.cleanup();}
});

test('registration errors focus feedback; retry submits once and focuses the pending-payment result',async()=>{
 const f=await fixture('membership');try{
  await f.click('Ten sessions');
  await f.change([...document.querySelectorAll('input')].find(e=>e.required&&e.type==='text'),'Alex');
  await act(async()=>document.querySelector('input[type=checkbox]').click());
  f.state.writeError=true;await f.click('Register without payment');
  assert.equal(document.activeElement.getAttribute('role'),'alert');assert.match(document.activeElement.textContent,/Review your registration/);
  f.state.writeError=false;f.state.holdWrite=true;await f.click('Register without payment');
  const submitted=f.calls.filter(c=>c.body.action==='requestMembership').length;
  assert.equal([...document.querySelectorAll('button[type=submit]')].every(b=>b.disabled),true);
  await act(async()=>document.querySelector('button[value=request]').click());
  assert.equal(f.calls.filter(c=>c.body.action==='requestMembership').length,submitted);
  await act(async()=>f.state.releaseWrite());
  assert.equal(document.activeElement.getAttribute('aria-label'),'Registration result');
  assert.match(document.activeElement.textContent,/Payment is still pending/);
 }finally{await f.cleanup();}
});

test('selecting an assigned service previews an available day on the service screen',async()=>{
 const f=await fixture('booking',{defaultCoach:true});try{
  await f.click('Coaching');
  assert.match(document.querySelector('.booking-service[aria-pressed=true]').textContent,/Available Fri, May 10/);
  assert.ok(f.calls.some(({body})=>body.action==='calendar'&&body.staff==='coach'&&body.services[0]==='b'));
 }finally{await f.cleanup();}
});

test('booking clears a remembered testing name while keeping ordinary remembered names',async()=>{
 const storageKey='selahflow:remembered-booking-name:example';
 for(const [name,expected] of [['  Testing   TESTING ',null],['Jordan Lee','Jordan Lee']]){
  const f=await fixture('booking',{rememberedName:name});try{
   await f.click('Scheduled Training');
   assert.equal(window.localStorage.getItem(storageKey),expected);
   assert.equal(document.querySelector('#public-confirm input[required]').value,expected?'Jordan':'');
  }finally{await f.cleanup();}
 }
});

const localToday=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const currentCalendarTile=()=>document.querySelector('.sf-public-calendar-date[aria-pressed=true]');
for(const mode of ['Daily','Weekly','Monthly'])test('single scheduled session calendar tile in '+mode+' view selects the matching card and advances',async()=>{
 const f=await fixture('booking',{scheduledOnly:true,sessionDate:localToday(),defer:true});
 try{
  await f.click('Training');await f.click('Continue to available times');
  await f.click(mode);
  const tile=currentCalendarTile();assert.ok(tile&&!tile.disabled);assert.match(tile.textContent,/1 available times/);
  await act(async()=>tile.click());
  const card=document.querySelector('.sf-scheduled-session-card[aria-pressed=true]');assert.ok(card);assert.match(card.textContent,/Scheduled Training/);assert.equal(card.disabled,true);
  assert.equal(document.querySelector('#public-confirm'),null);
  assert.ok(f.calls.some(({body})=>body.action==='availability'&&body.sessionId==='session'&&body.date===localToday()&&body.services[0]==='a'&&body.staff==='coach'));
  await act(async()=>f.state.release());
  assert.equal(document.activeElement.getAttribute('aria-label'),'Booking step 3 of 3');assert.match(document.querySelector('.booking-summary').textContent,/Training.*10:00 AM/);
  assert.equal(f.calls.some(({body})=>body.action==='book'),false);
 }finally{await f.cleanup();}
});
test('normal calendar single matching scheduled session uses the same direct booking flow',async()=>{
 const f=await fixture('booking',{sessionDate:localToday(),calendarSessions:true});
 try{
  await f.click('Training');await f.click('Continue to available times');await f.change(document.querySelector('select'),'coach');
  await act(async()=>currentCalendarTile().click());
  assert.ok(document.querySelector('#public-confirm'));assert.ok(f.calls.some(({body})=>body.action==='availability'&&body.sessionId==='session'));
  assert.equal(f.calls.some(({body})=>body.action==='book'),false);
  await f.click('Back');assert.ok(document.querySelector('.sf-scheduled-session-card[aria-pressed=true]'));
 }finally{await f.cleanup();}
});
test('a date with multiple scheduled sessions focuses the choices without choosing one',async()=>{
 const f=await fixture('booking',{scheduledOnly:true,sessionDate:localToday(),multipleSessions:true});
 try{
  await f.click('Training');await f.click('Continue to available times');
  await act(async()=>currentCalendarTile().click());
  assert.equal(document.querySelector('#public-confirm'),null);
  assert.equal(document.querySelectorAll('.sf-scheduled-session-card[aria-pressed=true]').length,0);
  assert.equal(document.activeElement.getAttribute('data-session-date'),localToday());
  assert.equal(f.calls.some(({body})=>body.action==='availability'&&body.sessionId),false);
  await f.click('Scheduled Training');assert.ok(document.querySelector('#public-confirm'));
 }finally{await f.cleanup();}
});
test('a full calendar session cannot auto advance',async()=>{
 const f=await fixture('booking',{scheduledOnly:true,sessionDate:localToday(),fullCalendar:true});
 try{
  await f.click('Training');await f.click('Continue to available times');
  await act(async()=>currentCalendarTile().click());
  assert.equal(document.querySelector('#public-confirm'),null);
  assert.equal(document.querySelector('.sf-scheduled-session-card').disabled,true);
  assert.equal(f.calls.some(({body})=>body.action==='availability'&&body.sessionId),false);
 }finally{await f.cleanup();}
});
for(const issue of ['full','wrong id','network'])test('calendar selection stays on time step when live confirmation fails: '+issue,async()=>{
 const f=await fixture('booking',{scheduledOnly:true,sessionDate:localToday(),available:issue!=='full'});
 try{
  f.state.wrongSession=issue==='wrong id';f.state.fail=issue==='network';
  await f.click('Training');await f.click('Continue to available times');
  await act(async()=>currentCalendarTile().click());
  assert.equal(document.querySelector('#public-confirm'),null);assert.equal(document.activeElement.getAttribute('role'),'alert');
  assert.equal(f.calls.some(({body})=>body.action==='book'),false);
 }finally{await f.cleanup();}
});

test('a date mixing scheduled and ordinary appointments does not silently choose a session',async()=>{
 const f=await fixture('booking',{sessionDate:localToday(),calendarSessions:true,additionalRegularTime:true});
 try{
  await f.click('Training');await f.click('Continue to available times');await f.change(document.querySelector('select'),'coach');
  await act(async()=>currentCalendarTile().click());
  assert.equal(document.querySelector('#public-confirm'),null);
  assert.equal(f.calls.some(({body})=>body.action==='availability'&&body.sessionId),false);
 }finally{await f.cleanup();}
});
