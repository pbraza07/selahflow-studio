import {validEmail} from '../server/notification-delivery.mjs';
import {bookingFee,processingFeeRate} from '../server/processing-fee.mjs';
import {deleteScheduleBooking,listScheduleRequests} from '../server/schedule-bookings.mjs';
import {changeAppointmentStatus} from '../server/appointment-membership-usage.mjs';
import {setMembershipCarryover} from '../server/membership-carryover.mjs';
import {anniversary,refreshMemberPeriod} from '../server/membership-periods.mjs';
import {assertWeeklyMembershipBooking,awaitingMembershipRenewal,renewalBookingMessage,membershipBookingActive} from '../server/membership-weekly.mjs';
import {membershipAllows} from '../server/membership-eligibility.mjs';
import {resolveOwnerBookingMember,ownerAppointmentMember,loadOwnerMemberRoster} from '../server/owner-appointment-members.mjs';
import {pastSessionOverride} from '../server/past-session-override.mjs';
import {stopRemovedTeamWorkspaces} from '../server/team-workspace-billing.mjs';
import {servicePaymentOptions,validateServicePaymentOptions} from '../server/service-payment-options.mjs';
import {canReviewWaivers,assertWaiverAuthority} from '../server/waiver-authority.mjs';
import {acceptedWaiverVersions,WAIVER_VERSION,LEGACY_WAIVER_VERSION} from '../server/waiver-content.mjs';
import {archiveRemovedSessions,cleanRemovedBookableSessions} from '../server/remove-bookable-session.mjs';
import {isBlocked} from '../server/booking-blockouts.mjs';
import * as teamPolicy from '../server/team-booking-policy.mjs';
import {bookingDiscount} from '../server/booking-discounts.mjs';
import {sessionIsFull,SESSION_FULL_MESSAGE} from '../server/session-capacity.mjs';
import {queueBookingReceipt} from '../server/booking-receipts.mjs';
import {validateCategoryWaiverSettings,ensureParticipationWaiver,assertBookingWaiver,publicWaiverDocument} from '../server/participation-waivers.mjs';

import {paymentConfigured} from '../server/membership-payments.mjs';
import {ensureMemberBookingIdentity} from '../server/shared-member-identity.mjs';
import {issueMemberId,memberRegistrationIdentity} from '../server/member-id-policy.mjs';
import {registrationQuestions,customRegistrationFields,validateStandardRegistration,publicRegistrationSettings} from '../server/registration-questions.mjs';
import test from 'node:test';import assert from 'node:assert/strict';import {randomBytes} from 'node:crypto';import {readFile,readdir} from 'node:fs/promises';import ts from 'typescript';import {PGlite} from '@electric-sql/pglite';import {postgresSQL,executeBatch} from '../server/database.mjs';import {validOrigin,tokenHash,trustedOrigin} from '../server/security.mjs';
const compile=s=>ts.transpileModule(s,{compilerOptions:{module:ts.ModuleKind.ESNext,target:ts.ScriptTarget.ES2022}}).outputText;
const moduleURL=s=>'data:text/javascript;base64,'+Buffer.from(s).toString('base64');
test('public booking creates protected owner records; exposes catalog only; rejects conflicts and stale quotes',async()=>{
 const pg=new PGlite();const old=process.env.APP_URL;process.env.APP_URL='https://studio.example';
 try{
 for(const file of (await readdir(new URL('../migrations/',import.meta.url))).filter(x=>x.endsWith('.sql')).sort())await pg.exec(await readFile(new URL('../migrations/'+file,import.meta.url),'utf8'));
 await pg.query("INSERT INTO users(id,email,password_hash) VALUES('owner','private@example.com','secret-hash')");
 await pg.query("INSERT INTO businesses(id,owner_id,slug,name,industry) VALUES('crawford-biz','owner','crawford','Crawford','barber')");
 let queue=Promise.resolve();const pool={query:(s,v)=>pg.query(s,v),async connect(){const prev=queue;let release;queue=new Promise(r=>release=r);await prev;return {query:(s,v)=>pg.query(s,v),release};}};
 const db=()=>({prepare(sql){return {sql:postgresSQL(sql),values:[],bind(...values){this.values=values;return this;},async first(){return (await pg.query(this.sql,this.values)).rows[0]||null;},async all(){return {results:(await pg.query(this.sql,this.values)).rows};}};},batch:s=>executeBatch(pool,s)});
 const defaults=await import(moduleURL(compile(await readFile(new URL('../lib/defaults.ts',import.meta.url),'utf8'))));
 const terms=await import(moduleURL(compile(await readFile(new URL('../lib/service-terms.ts',import.meta.url),'utf8'))));
 const helpers=await import('../server/booking-approvals.mjs');
 const review=await import('../server/booking-review.mjs');
 const customFields=await import('../server/booking-custom-fields.mjs');
 const scheduling=await import('../server/session-scheduling.mjs');
 const confirmBooking=async options=>{if(options.submissionOrigin||options.data?.pastSessionOverride||options.data?.membershipCovered)return helpers.confirmBooking({...options,pool});const {owner,services,staff,date,start,duration,buffer,id,data}=options;const stm=[db().prepare("INSERT INTO appointments(id,owner,date,staff,start,duration,data,status) VALUES(?,?,?,?,?,?,?,'Confirmed')").bind(id,owner,date,staff,start,duration,JSON.stringify(data))];for(let minute=start;minute<start+duration+buffer;minute+=15)stm.push(db().prepare('INSERT INTO slots(owner,date,staff,minute,appointment) VALUES(?,?,?,?,?)').bind(owner,date,staff,minute,id));await db().batch(stm);return {id};};
 globalThis.__bookingTest={bookingFee,processingFeeRate,deleteScheduleBooking,listScheduleRequests,assertWeeklyMembershipBooking,awaitingMembershipRenewal,renewalBookingMessage,membershipBookingActive,membershipAllows,resolveOwnerBookingMember,ownerAppointmentMember,loadOwnerMemberRoster,pastSessionOverride,stopRemovedTeamWorkspaces,servicePaymentOptions,validateServicePaymentOptions,canReviewWaivers,assertWaiverAuthority,acceptedWaiverVersions,WAIVER_VERSION,LEGACY_WAIVER_VERSION,...await import('../server/registration-questions.mjs'),archiveRemovedSessions,cleanRemovedBookableSessions,...await import('../server/themes.mjs'),...await import('../server/page-content.mjs'),...await import('../server/booking-approval-display.mjs'),...await import('../server/plan-entitlements.mjs'),...await import('../server/team-seat-policy.mjs'),...await import('../server/booking-blockouts.mjs'),...teamPolicy,isBlocked,bookingDiscount,sessionIsFull,SESSION_FULL_MESSAGE,queueBookingReceipt,pushBookingRequest:async()=>{},notifyBookingRequest:async()=>({}),validateCategoryWaiverSettings,ensureParticipationWaiver,assertBookingWaiver,publicWaiverDocument,paymentConfigured,issueMemberId,memberRegistrationIdentity,ensureMemberBookingIdentity,registrationQuestions,customRegistrationFields,validateStandardRegistration,publicRegistrationSettings,validEmail,getPool:()=>pool,randomBytes,db,requireOwner:async req=>{if(req.headers.get('x-test-owner')==='owner')return 'owner';throw Error('AUTH_REQUIRED');},validOrigin,tokenHash,trustedOrigin,...defaults,validDuration:terms.validDuration,isCalendarUnit:terms.isCalendarUnit,validSlotCapacity:helpers.validSlotCapacity,serviceCapacityOpen:helpers.serviceCapacityOpen,confirmBooking,requiresBookingApproval:review.requiresBookingApproval,approvalSettings:review.approvalSettings,bookingRequestDetail:review.bookingRequestDetail,...customFields,...scheduling};
 let source=await readFile(new URL('../lib/studio-handler.ts',import.meta.url),'utf8');source=source.replace(/^import .*;$/gm,'');source='const {bookingFee,processingFeeRate,deleteScheduleBooking,listScheduleRequests,assertWeeklyMembershipBooking,awaitingMembershipRenewal,renewalBookingMessage,membershipBookingActive,membershipAllows,resolveOwnerBookingMember,ownerAppointmentMember,loadOwnerMemberRoster,pastSessionOverride,stopRemovedTeamWorkspaces,servicePaymentOptions,validateServicePaymentOptions,canReviewWaivers,assertWaiverAuthority,acceptedWaiverVersions,WAIVER_VERSION,LEGACY_WAIVER_VERSION,validateBookableSessions,validateExistingSessionReservations,appointmentData,overlaps,validateRegistrationQuestions,archiveRemovedSessions,cleanRemovedBookableSessions,themeIsValid,resolveTheme,validatePageContent,validateApprovalVisibleFields,checkSubscriptionLimits,planEntitlements,bookableTeamLimit,validateBlockouts,publicTeamMembers,publicSessionTeam,publicBookingStaff,sessionTeamDefaults,validateTeamBookingPolicy,sessionsForDate,sessionRemaining,isBlocked,bookingDiscount,sessionIsFull,SESSION_FULL_MESSAGE,queueBookingReceipt,pushBookingRequest,notifyBookingRequest,validateCategoryWaiverSettings,ensureParticipationWaiver,assertBookingWaiver,publicWaiverDocument,paymentConfigured,issueMemberId,memberRegistrationIdentity,ensureMemberBookingIdentity,registrationQuestions,customRegistrationFields,validateStandardRegistration,publicRegistrationSettings,validEmail,getPool,randomBytes,db,requireOwner,validOrigin,tokenHash,trustedOrigin,defaultSettings,today,validDuration,isCalendarUnit,validSlotCapacity,serviceCapacityOpen,confirmBooking,requiresBookingApproval,approvalSettings,bookingRequestDetail,validateBookingFields,sanitizeBookingAnswers,bookingDateRange,computeDayAvailability,selectedSession,easternClock}=globalThis.__bookingTest;\n'+source;
 const handler=await import(moduleURL(compile(source)));
 const req=(body,ip='198.51.100.25')=>new Request('https://studio.example/api/booking',{method:'POST',headers:{origin:'https://studio.example','content-type':'application/json','x-forwarded-for':ip},body:JSON.stringify(body)});
 const catalog=await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json();
 assert.ok(catalog.config.services.length);assert.equal(catalog.config.products,undefined);assert.equal(catalog.appointments,undefined);assert.doesNotMatch(JSON.stringify(catalog),/private@example|secret-hash/);
 assert.equal((await handler.ownerGet(new Request('https://studio.example/api/studio'))).status,401);
 assert.equal((await handler.studioPost(req({action:'settings',config:{}}),true)).status,403);
 const date=new Date(Date.now()+7*86400000).toISOString().slice(0,10);
 const selection={services:['barber'],staff:'james',date};
 const slots=await (await handler.studioPost(req({action:'availability',...selection}),true)).json();assert.ok(slots.slots.length);
 const savedConfig={...defaults.defaultSettings,bookingApprovalEnabled:true};await pg.query("INSERT INTO settings(owner,data) VALUES('owner',$1) ON CONFLICT(owner) DO UPDATE SET data=excluded.data",[JSON.stringify(savedConfig)]);
 const booking={action:'book',...selection,start:slots.slots[0],expectedPrice:35,expectedDuration:30,name:'Public Customer',firstName:'Public',lastName:'Customer',dateOfBirth:'2000-01-02',notMember:true,email:'client@example.com',key:crypto.randomUUID(),policyAccepted:true};
 // A client registering online can already have a copied, archived directory
 // record with an older ID. Reuse it without rewriting identity/history.
 await pg.exec("INSERT INTO legacy_business_member_numbers(business_id,member_number) VALUES('crawford-biz','PC0102'); INSERT INTO business_client_profiles(id,owner,name,email,date_of_birth,member_number,archived) VALUES('legacy-profile','owner','Public Customer','client@example.com','2000-01-02','PC0102',TRUE)");
 assert.equal((await handler.studioPost(req({...booking,policyAccepted:false}),true)).status,400);
 assert.equal((await handler.studioPost(req({...booking,expectedPrice:1}),true)).status,409);
 await pg.exec("INSERT INTO business_coupons(business_id,code,kind,value) VALUES('crawford-biz','SERVICE10','percent',10)");
 const quote=await handler.studioPost(req({action:'quote_booking_coupon',services:selection.services,couponCode:'SERVICE10',price:1}),true);assert.equal(quote.status,200);assert.equal((await quote.json()).totalCents,3150);
 booking.couponCode='SERVICE10';
 let response=await handler.studioPost(req(booking),true);assert.equal(response.status,200,response.status===200?undefined:await response.text());const first=await response.json();assert.ok(first.id);
 assert.equal(first.chargedPrice,31.5);const discountedDetails=JSON.parse((await pg.query('SELECT details FROM booking_requests WHERE id=$1',[first.id])).rows[0].details);assert.equal(discountedDetails.coupon.code,'SERVICE10');
 assert.equal(first.memberNumber,'PC0102');
 assert.equal(first.pending,true,'all public services wait for explicit owner approval');
 assert.equal((await pg.query('SELECT * FROM appointments')).rows.length,0);
 const profile=(await pg.query("SELECT id,member_number,archived FROM business_client_profiles WHERE id='legacy-profile'")).rows[0];
 assert.deepEqual(profile,{id:'legacy-profile',member_number:'PC0102',archived:false});
 response=await handler.studioPost(req(booking),true);assert.equal(response.status,200,await response.clone().text());assert.equal((await response.json()).id,first.id);
 await helpers.confirmBooking({pool,owner:'owner',services:savedConfig.services.filter(s=>s.id==='barber'),staff:'james',date,start:booking.start,duration:30,buffer:savedConfig.buffer,id:first.id,pendingId:first.id,expectedReviewer:'owner',data:{name:booking.name,email:booking.email,services:['Barber'],serviceIds:['barber'],price:first.chargedPrice,paymentLines:discountedDetails.paymentLines,coupon:discountedDetails.coupon,memberNumber:first.memberNumber,channel:'Online booking',reviewedBy:'owner'}});
 response=await handler.studioPost(req({...booking,key:crypto.randomUUID(),email:'second@example.com'}),true);assert.equal(response.status,409);
 const rows=(await pg.query('SELECT * FROM appointments')).rows;assert.equal(rows.length,1);assert.equal(rows[0].owner,'owner');assert.equal(JSON.parse(rows[0].data).channel,'Online booking');
 const after=await (await handler.studioPost(req({action:'availability',...selection}),true)).json();assert.ok(!after.slots.includes(booking.start));
 // Existing and new catalog services can require a waiver without changing approval or pricing.
 const waivedConfig={...savedConfig,services:savedConfig.services.map(s=>s.id==='barber'?{...s,requiresWaiver:true}:s)};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(waivedConfig)]);
 const waived={...booking,start:after.slots[0],key:crypto.randomUUID(),email:'waiver@example.test',name:'Jane Doe',firstName:'Jane',lastName:'Doe',dateOfBirth:'1990-01-01'};
 const missing=await handler.studioPost(req(waived),true);assert.equal(missing.status,400);assert.match((await missing.json()).error,/waiver/i);
 assert.equal((await pg.query("SELECT * FROM customer_booking_ids WHERE first_name='Jane'")).rows.length,0,'Failed signing rolls back new identity and profile');
 assert.equal((await handler.studioPost(req({action:'waiver_records'}),true)).status,403,'Public callers cannot read signed documents');
 const doc=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config.waiver;
 const signedInput={signature:'Jane Doe',role:'self',date:new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date()),accepted:true,version:doc.version,documentHash:doc.hash};
 const signedResponse=await handler.studioPost(req({...waived,waiver:signedInput}),true);assert.equal(signedResponse.status,200,await signedResponse.clone().text());
 const signedBooking=await signedResponse.json();assert.ok(signedBooking.memberNumber);
 const check=await handler.studioPost(req({action:'waiver_status',email:'waiver@example.test',firstName:'Jane',lastName:'Doe',dateOfBirth:'1990-01-01',memberNumber:signedBooking.memberNumber}),true);assert.equal((await check.json()).signed,true);
 const lookup=(email,memberNumber)=>handler.studioPost(req({action:'waiver_status',email,memberNumber}),true).then(r=>r.json());
 assert.equal((await lookup(' WAIVER@example.test ',signedBooking.memberNumber)).signed,true);
 assert.equal((await lookup('different@example.test',signedBooking.memberNumber)).signed,false);
 assert.equal((await lookup('waiver@example.test','ZZ0101')).signed,false);
 const wrong=await handler.studioPost(req({action:'waiver_status',email:'waiver@example.test',firstName:'Jane',lastName:'Doe',dateOfBirth:'1991-01-01',memberNumber:signedBooking.memberNumber}),true);assert.equal((await wrong.json()).signed,false);
 const nextSlots=(await (await handler.studioPost(req({action:'availability',...selection}),true)).json()).slots;
 const wrongEmail=await handler.studioPost(req({...waived,key:crypto.randomUUID(),start:nextSlots[0],email:'different@example.test',memberNumber:signedBooking.memberNumber,notMember:false},'198.51.100.29'),true);
 assert.equal(wrongEmail.status,400);assert.match((await wrongEmail.json()).error,/email on file/);
 const repeat=await handler.studioPost(req({...waived,key:crypto.randomUUID(),start:nextSlots[0],memberNumber:signedBooking.memberNumber,notMember:false}),true);assert.equal(repeat.status,200,await repeat.clone().text());
 assert.equal((await pg.query('SELECT * FROM participation_waivers')).rows.length,1,'Repeat booking requires no second signature');
 // Exercise category activation, status and signing through the actual public handler.
 const categoryConfig={...waivedConfig,categoryWaiver:{enabled:true,category:'beauty_wellness',additionalTerms:'Disclose product sensitivities.',serviceTerms:{barber:'Agree service scope before treatment.'}}};
 categoryConfig.categoryWaiver.review={hash:publicWaiverDocument(categoryConfig).hash,reference:'Fixture review only',reviewedAt:'2026-10-01'};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(categoryConfig)]);
 const identityLookup={action:'waiver_status',email:'waiver@example.test',firstName:'Jane',lastName:'Doe',dateOfBirth:'1990-01-01',memberNumber:signedBooking.memberNumber};
 assert.equal((await (await handler.studioPost(req(identityLookup),true)).json()).signed,false,'Legacy signature cannot authorize category content');
 const categoryDoc=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config.waiver;
 assert.equal(categoryDoc.category,'beauty_wellness');assert.equal(categoryDoc.acceptingSignatures,true);
 const categoryBooking={...waived,key:crypto.randomUUID(),start:nextSlots.at(-1),memberNumber:signedBooking.memberNumber,notMember:false};
 const noCategorySignature=await handler.studioPost(req(categoryBooking),true);assert.equal(noCategorySignature.status,400);
 const withCategorySignature=await handler.studioPost(req({...categoryBooking,waiver:{...signedInput,version:categoryDoc.version,documentHash:categoryDoc.hash}}),true);
 assert.equal(withCategorySignature.status,200,await withCategorySignature.clone().text());
 assert.equal((await (await handler.studioPost(req(identityLookup),true)).json()).signed,true);
 assert.equal((await pg.query('SELECT * FROM participation_waivers')).rows.length,2,'Prior signature remains retained');
 const staleCategory={...categoryConfig,categoryWaiver:{...categoryConfig.categoryWaiver,additionalTerms:'Revised service precautions.'}};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(staleCategory)]);
 const stalePublic=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config.waiver;
 assert.equal(stalePublic.acceptingSignatures,false);
 assert.equal((await (await handler.studioPost(req(identityLookup),true)).json()).signed,false);
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(waivedConfig)]);

 assert.equal((await handler.studioPost(new Request('https://studio.example/api/booking',{method:'POST',headers:{origin:'https://evil.example'},body:JSON.stringify(booking)}),true)).status,403);
 // A team-page preference survives actual availability/calendar/book requests and saves the correct host.
 const profileConfig={...savedConfig,services:savedConfig.services.map(s=>s.id==='barber'?{...s,defaultStaffId:'james',paymentOptions:'onsite'}:s),staff:[...savedConfig.staff,{id:'profilehost',name:'Profile Host',role:'Specialist',services:['barber']}]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(profileConfig)]);
 const profileSelection={services:['barber'],staff:'profilehost',preferredStaff:'profilehost',date};
 const profileSlots=await (await handler.studioPost(req({action:'availability',...profileSelection}),true)).json();assert.ok(profileSlots.slots.length);
 const profileCalendar=await handler.studioPost(req({action:'calendar',...profileSelection,view:'day'}),true);assert.equal(profileCalendar.status,200,await profileCalendar.clone().text());
 const wrongPayment=await handler.studioPost(req({...booking,...profileSelection,start:profileSlots.slots[0],key:crypto.randomUUID(),email:'invalid-payment@example.test',paymentChoice:'online'},'198.51.100.27'),true);assert.equal(wrongPayment.status,400);assert.match((await wrongPayment.json()).error,/payment option/);
 const profileBooking=await handler.studioPost(req({...booking,...profileSelection,start:profileSlots.slots[0],key:crypto.randomUUID(),email:'profile-booking@example.test',couponCode:'',paymentChoice:'onsite'},'198.51.100.26'),true);assert.equal(profileBooking.status,200,await profileBooking.clone().text());
 const profileId=(await profileBooking.json()).id;const profileSaved=(await pg.query('SELECT staff_id,details FROM booking_requests WHERE id=$1',[profileId])).rows[0];assert.equal(profileSaved.staff_id,'profilehost');assert.equal(JSON.parse(profileSaved.details).paymentChoice,'onsite');
 const profileCatalog=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config;assert.equal(profileCatalog.services.find(s=>s.id==='barber').paymentOptions,'onsite');
 assert.equal((await handler.studioPost(req({action:'availability',...profileSelection,preferredStaff:'foreign-business-staff'}),true)).status,400);
 // A hidden host is absent from catalog choices yet bookable through its exact assigned occurrence.
 const privateDate=new Date(Date.now()+8*86400000).toISOString().slice(0,10);
 const privateConfig={...savedConfig,staff:[...savedConfig.staff,{id:'privatehost',name:'Owner Only Secret Host',role:'Coach',initials:'PH',services:['barber'],bookingVisible:false}],bookableSessions:[{id:'private-session',date:privateDate,service:'barber',staff:'privatehost',start:660,capacity:5,autoAssignStaff:true,defaultTeamIds:['james']}]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(privateConfig)]);
 const hiddenCatalog=await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json();
 assert.equal(hiddenCatalog.config.staff.some(s=>s.id==='privatehost'),false);assert.doesNotMatch(JSON.stringify(hiddenCatalog),/Owner Only Secret Host/);assert.equal(hiddenCatalog.config.bookableSessions[0].defaultTeamIds,undefined);
 const sessionCalendar=await (await handler.studioPost(req({action:'session_calendar',date:privateDate,view:'day'}),true)).json();
 assert.equal(sessionCalendar.days[0].sessions[0].staffVisible,false);assert.equal(sessionCalendar.days[0].sessions[0].staffName,'');assert.equal(sessionCalendar.days[0].sessions[0].autoAssignStaff,true);
 assert.equal((await handler.studioPost(req({action:'availability',services:['barber'],date:privateDate,staff:'privatehost'}),true)).status,400);
 const assigned=await (await handler.studioPost(req({action:'availability',services:['barber'],date:privateDate,sessionId:'private-session'}),true)).json();assert.deepEqual(assigned.slots,[660]);
 assert.equal((await handler.studioPost(req({action:'availability',services:['barber'],date:privateDate,staff:'james',sessionId:'private-session'}),true)).status,400);
 const privateBooking=await handler.studioPost(req({...booking,key:crypto.randomUUID(),date:privateDate,start:660,staff:undefined,sessionId:'private-session'}),true);assert.equal(privateBooking.status,200,await privateBooking.clone().text());const privateResult=await privateBooking.json();assert.equal(privateResult.bookingReceipt.staff,'Session team');
 const stored=(await pg.query('SELECT staff_id,details FROM booking_requests WHERE id=$1',[privateResult.id])).rows[0];assert.equal(stored.staff_id,'privatehost');assert.deepEqual(JSON.parse(stored.details).hostTeamIds,['privatehost','james']);
 const serviceDefaultConfig={...privateConfig,services:privateConfig.services.map(s=>s.id==='barber'?{...s,defaultStaffId:'privatehost'}:s),bookableSessions:privateConfig.bookableSessions.map(s=>({...s,onlyScheduledTime:false}))};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(serviceDefaultConfig)]);
 const defaultCatalog=await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json();assert.equal(defaultCatalog.config.services.find(s=>s.id==='barber').defaultStaffId,'privatehost');assert.equal(defaultCatalog.config.staff.some(s=>s.id==='privatehost'),false);
 const serviceDate=new Date(Date.now()+9*86400000).toISOString().slice(0,10);
 const serviceSlotsResponse=await handler.studioPost(req({action:'availability',services:['barber'],date:serviceDate}),true);assert.equal(serviceSlotsResponse.status,200,await serviceSlotsResponse.clone().text());const serviceSlots=await serviceSlotsResponse.json();assert.ok(serviceSlots.slots.length);
 const defaultBooking=await handler.studioPost(req({...booking,key:crypto.randomUUID(),date:serviceDate,start:serviceSlots.slots[0],staff:undefined}),true);assert.equal(defaultBooking.status,200,await defaultBooking.clone().text());assert.equal((await defaultBooking.json()).bookingReceipt.staff,'Session team');
 const scheduledOnlyConfig={...serviceDefaultConfig,services:serviceDefaultConfig.services.map(s=>s.id==='barber'?{...s,scheduledSessionsOnly:true}:s)};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(scheduledOnlyConfig)]);
 const onlyScheduled=await (await handler.studioPost(req({action:'availability',services:['barber'],date:serviceDate}),true)).json();
 assert.deepEqual(onlyScheduled.slots,[]);
 const scheduledCatalog=await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json();
 assert.equal(scheduledCatalog.config.services.find(s=>s.id==='barber').scheduledSessionsOnly,true);
 const scheduledCalendar=await (await handler.studioPost(req({action:'session_calendar',date:privateDate,view:'day'}),true)).json();
 assert.equal(scheduledCalendar.days[0].sessions[0].id,'private-session');
 // Reproduce the actual Settings save from a client that removes a series
 // but still submits its saved reschedule and question targeting.
 const deletionConfig={...serviceDefaultConfig,bookingCustomFields:[...(serviceDefaultConfig.bookingCustomFields||[]),{id:'sessionOnly',label:'Session question',type:'text',required:false,showInNotification:false,forms:['booking'],sessionIds:['private-session']}],bookableSessions:[{...serviceDefaultConfig.bookableSessions[0],repeat:{frequency:'weekly',every:1,until:new Date(Date.parse(privateDate)+7*86400000).toISOString().slice(0,10)}}],sessionOverrides:[{id:'private-session',seriesId:'private-session',originalDate:privateDate,date:privateDate,start:900,service:'barber',staff:'privatehost',capacity:5}]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(deletionConfig)]);
 await pg.query("INSERT INTO appointments(id,owner,date,staff,start,duration,data,status) VALUES('retained-session','owner',$1,'privatehost',900,30,$2,'Confirmed')",[privateDate,JSON.stringify({name:'Retained Client',sessionId:'private-session',services:['Barber'],serviceIds:['barber'],price:31.5,customAnswers:{sessionOnly:'Historical answer'},paymentStatus:'paid'})]);
 const beforeAppointments=(await pg.query('SELECT * FROM appointments ORDER BY id')).rows,beforeRequests=(await pg.query('SELECT * FROM booking_requests ORDER BY id')).rows;
 const ownerRequest=new Request('https://studio.example/api/studio',{method:'POST',headers:{origin:'https://studio.example','Content-Type':'application/json','x-test-owner':'owner'},body:JSON.stringify({action:'settings',config:{...deletionConfig,bookableSessions:[]}})});
 const removed=await handler.studioPost(ownerRequest,false);assert.equal(removed.status,200,await removed.clone().text());
 const saved=JSON.parse((await pg.query("SELECT data FROM settings WHERE owner='owner'")).rows[0].data);assert.deepEqual(saved.bookableSessions,[]);assert.deepEqual(saved.sessionOverrides,[]);assert.equal(saved.bookingCustomFields.some(f=>f.id==='sessionOnly'),false);
 assert.deepEqual((await pg.query('SELECT * FROM appointments ORDER BY id')).rows,beforeAppointments);assert.deepEqual((await pg.query('SELECT * FROM booking_requests ORDER BY id')).rows,beforeRequests);
 const removedCatalog=await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json();assert.deepEqual(removedCatalog.config.bookableSessions,[]);
 const removedCalendar=await (await handler.studioPost(req({action:'session_calendar',date:privateDate,view:'day'}),true)).json();assert.deepEqual(removedCalendar.days[0].sessions,[]);
 assert.equal((await handler.studioPost(req({...booking,key:crypto.randomUUID(),date:privateDate,start:900,staff:undefined,sessionId:'private-session'}),true)).status,400,'Stale clients cannot book a removed session');

 // Owner unchecking approval must survive settings save, public catalog and
 // the actual locked confirmation/payment queues. No customer network sends.
 const optionalConfig={...saved,socialLinks:{instagram:'https://instagram.com/fixture-business'},business_model:'A fixture business story',homeServicesTitle:'Fixture services',services:saved.services.map(s=>({...s,requiresApproval:false,requiresWaiver:false})),bookingStandardFields:{firstName:{required:false},lastName:{required:false},dateOfBirth:{required:false}}};
 const saveOptional=await handler.studioPost(new Request('https://studio.example/api/studio',{method:'POST',headers:{origin:'https://studio.example','Content-Type':'application/json','x-test-owner':'owner'},body:JSON.stringify({action:'settings',config:optionalConfig})}),false);
 assert.equal(saveOptional.status,200,await saveOptional.clone().text());
 const brandingSaved=JSON.parse((await pg.query("SELECT data FROM settings WHERE owner='owner'")).rows[0].data);assert.equal(brandingSaved.socialLinks.instagram,'https://instagram.com/fixture-business');assert.equal((await pg.query("SELECT business_model FROM businesses WHERE owner_id='owner'")).rows[0].business_model,'A fixture business story');
 const invalidSocial=await handler.studioPost(new Request('https://studio.example/api/studio',{method:'POST',headers:{origin:'https://studio.example','Content-Type':'application/json','x-test-owner':'owner'},body:JSON.stringify({action:'settings',config:{...optionalConfig,socialLinks:{instagram:'javascript:alert(1)'}}})}),false);assert.equal(invalidSocial.status,400);assert.equal(JSON.parse((await pg.query("SELECT data FROM settings WHERE owner='owner'")).rows[0].data).socialLinks.instagram,'https://instagram.com/fixture-business');
 assert.equal(JSON.parse((await pg.query("SELECT data FROM settings WHERE owner='owner'")).rows[0].data).services[0].requiresApproval,false);
 const optionalCatalog=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config;
 assert.equal(optionalCatalog.services.find(s=>s.id==='barber').requiresApproval,false);
 await pg.exec('DELETE FROM public_limits'); // separate synthetic request budget for this scenario
 const directDate=new Date(Date.now()+10*86400000).toISOString().slice(0,10);
 const directSlots=(await (await handler.studioPost(req({action:'availability',services:['barber'],date:directDate}),true)).json()).slots;
 const directInput={...booking,email:'direct@example.test',key:crypto.randomUUID(),date:directDate,start:directSlots[0],staff:undefined};
 const direct=await handler.studioPost(req(directInput),true);assert.equal(direct.status,200,await direct.clone().text());
 const directResult=await direct.json();assert.equal(directResult.pending,false);assert.equal(directResult.chargedPrice,31.5);assert.equal(directResult.bookingReceipt.pending,false);
 assert.equal((await pg.query('SELECT * FROM booking_requests WHERE id=$1',[directResult.id])).rows.length,0);
 const confirmedData=JSON.parse((await pg.query('SELECT data FROM appointments WHERE id=$1',[directResult.id])).rows[0].data);assert.equal(confirmedData.coupon.code,'SERVICE10');
 assert.equal((await pg.query("SELECT * FROM booking_client_messages WHERE booking_id=$1 AND channel='email'",[directResult.id])).rows.length,1,'secure payment invitation queued');
 assert.equal((await handler.studioPost(req(directInput),true)).status,200,'retry reuses original booking');
 assert.equal((await pg.query("SELECT * FROM booking_client_messages WHERE booking_id=$1 AND channel='email'",[directResult.id])).rows.length,1,'retry cannot duplicate payment email');
 assert.equal((await handler.studioPost(req({...directInput,key:crypto.randomUUID()}),true)).status,409,'capacity still enforced');
 const optionalSlots=(await (await handler.studioPost(req({action:'availability',services:['barber'],date:directDate}),true)).json()).slots;
 const incomplete=await handler.studioPost(req({...directInput,key:crypto.randomUUID(),start:optionalSlots[0],firstName:'',lastName:'',name:'',dateOfBirth:''}),true);
 assert.equal(incomplete.status,200,await incomplete.clone().text());assert.equal((await incomplete.json()).memberNumber,'','optional incomplete identity never fabricates an ID');
 const noDobDate=new Date(Date.now()+12*86400000).toISOString().slice(0,10);
 const noDobSlots=(await (await handler.studioPost(req({action:'availability',services:['barber'],date:noDobDate}),true)).json()).slots;
 const noDobInput={...directInput,key:crypto.randomUUID(),date:noDobDate,start:noDobSlots[0],firstName:'Taylor',lastName:'Doe',name:'Taylor Doe',dateOfBirth:'',memberNumber:'',email:'no-dob@example.test'};
 const noDobResponse=await handler.studioPost(req(noDobInput,'198.51.100.91'),true);assert.equal(noDobResponse.status,200,await noDobResponse.clone().text());const noDobBooking=await noDobResponse.json();assert.equal(noDobBooking.memberNumber,'TD1001');
 assert.equal((await (await handler.studioPost(req(noDobInput,'198.51.100.91'),true)).json()).memberNumber,'TD1001');
 const returning=await handler.studioPost(req({...noDobInput,key:crypto.randomUUID(),start:noDobSlots.at(-1),memberNumber:'TD1001',notMember:false},'198.51.100.91'),true);assert.equal(returning.status,200,await returning.clone().text());assert.equal((await returning.json()).memberNumber,'TD1001');
 assert.equal((await pg.query("SELECT count(*)::int n FROM business_client_profiles WHERE owner='owner' AND member_number='TD1001'")).rows[0].n,1);
 assert.equal((await pg.query("SELECT member_id_sequence FROM businesses WHERE owner_id='owner'")).rows[0].member_id_sequence,1001);
 assert.deepEqual((await pg.query('SELECT * FROM booking_requests ORDER BY id')).rows,beforeRequests,'existing pending requests remain pending');
 const racedId=crypto.randomUUID();
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify({...optionalConfig,services:optionalConfig.services.map(s=>({...s,requiresApproval:true}))})]);
 await assert.rejects(helpers.confirmBooking({pool,owner:'owner',services:optionalConfig.services.filter(s=>s.id==='barber'),staff:'privatehost',date:directDate,start:optionalSlots.at(-1),duration:30,buffer:optionalConfig.buffer,id:racedId,data:{...confirmedData},submissionOrigin:'https://studio.example'}),/Approval settings changed/);
 assert.equal((await pg.query('SELECT * FROM appointments WHERE id=$1',[racedId])).rows.length,0,'a concurrent owner approval change cannot be bypassed');
 // Saved names can split a middle name differently from the booking form.
 await pg.query("INSERT INTO customer_booking_ids(business_id,first_name,last_name,email,date_of_birth,member_number) VALUES('crawford-biz','Jordan Lee','Taylor','return@example.test','2000-02-03','JT020300')");
 const returnDate=new Date(Date.now()+17*86400000).toISOString().slice(0,10);
 const returnConfig={...optionalConfig,services:optionalConfig.services.map(s=>({...s,requiresApproval:true})),bookableSessions:[{id:'return-group',date:returnDate,staff:'privatehost',service:'barber',start:660,capacity:5,autoAssignStaff:true}]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(returnConfig)]);
 const returningWithId={...directInput,key:crypto.randomUUID(),date:returnDate,start:660,sessionId:'return-group',firstName:'Jordan',lastName:'Lee Taylor',name:'Jordan Lee Taylor',email:'return@example.test',dateOfBirth:'2000-02-03',memberNumber:'JT020300',notMember:false};
 const returned=await handler.studioPost(req(returningWithId,'198.51.100.93'),true);
 assert.equal(returned.status,200,await returned.clone().text());
 const returnedBooking=await returned.json();
 assert.equal(returnedBooking.memberNumber,'JT020300');
 assert.equal(returnedBooking.pending,true);
 assert.equal(JSON.parse((await pg.query('SELECT details FROM booking_requests WHERE id=$1',[returnedBooking.id])).rows[0].details).sessionId,'return-group');
 const wrongBirthdate=await handler.studioPost(req({...returningWithId,key:crypto.randomUUID(),dateOfBirth:'2000-02-04'},'198.51.100.93'),true);
 assert.match((await wrongBirthdate.json()).error,/birth date do not match/);
 assert.equal((await pg.query("SELECT count(*)::int n FROM customer_booking_ids WHERE member_number='JT020300'")).rows[0].n,1);
 const beforeHidden=(await pg.query('SELECT count(*)::int n FROM appointments')).rows[0].n;
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify({...optionalConfig,services:optionalConfig.services.map(s=>({...s,hiddenFromClients:true}))})]);
 const hiddenServices=(await (await handler.publicGet(new Request('https://studio.example/api/booking'))).json()).config;assert.deepEqual(hiddenServices.services,[]);assert.deepEqual(hiddenServices.bookableSessions,[]);
 const hiddenAttempt=await handler.studioPost(req({...noDobInput,key:crypto.randomUUID()},'198.51.100.199'),true);assert.equal(hiddenAttempt.status,400);assert.match((await hiddenAttempt.json()).error,/valid services/);assert.equal((await pg.query('SELECT count(*)::int n FROM appointments')).rows[0].n,beforeHidden);

 const pastConfig={...defaults.defaultSettings,bookableSessions:[{id:'past-session',date:'2020-01-02',staff:'james',service:'barber',start:600,capacity:1}]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(pastConfig)]);
 const pastInput={action:'book',key:crypto.randomUUID(),services:['barber'],staff:'james',date:'2020-01-02',start:600,expectedPrice:35,expectedDuration:30,name:'Past Client',email:'past@example.test',pastSessionOverride:true,overrideReason:'Attendance entered late',policyAccepted:true};
 const publicPast=await handler.studioPost(req(pastInput,'198.51.100.211'),true);assert.equal(publicPast.status,400);assert.match((await publicPast.json()).error,/Only the business owner/);
 const pastOwnerRequest=input=>{const r=req(input);r.headers.set('x-test-owner','owner');return r;};
 const noOverride=await handler.studioPost(pastOwnerRequest({...pastInput,pastSessionOverride:false}));assert.equal(noOverride.status,400);
 const pastResult=await handler.studioPost(pastOwnerRequest(pastInput));assert.equal(pastResult.status,200,await pastResult.clone().text());
 const savedPast=JSON.parse((await pg.query('SELECT data FROM appointments WHERE id=$1',[pastInput.key])).rows[0].data);assert.equal(savedPast.pastSessionOverride.owner,'owner');assert.equal(savedPast.sessionId,'past-session');
 const fullPast=await handler.studioPost(pastOwnerRequest({...pastInput,key:crypto.randomUUID()}));assert.equal(fullPast.status,409);

 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify({...defaults.defaultSettings,bookableSessions:[]})]);
 const pastAvailability=await handler.studioPost(pastOwnerRequest({action:'availability',pastSessionOverride:true,services:['barber'],staff:'james',date:'2020-01-03'}));assert.equal(pastAvailability.status,200,await pastAvailability.clone().text());
 const historicalTimes=await pastAvailability.json();assert.ok(historicalTimes.slots.length);
 const ordinaryPast=await handler.studioPost(pastOwnerRequest({...pastInput,key:crypto.randomUUID(),date:'2020-01-03',start:historicalTimes.slots[0],overrideReason:'Owner recorded a past booking'}));assert.equal(ordinaryPast.status,200,await ordinaryPast.clone().text());
 const identifiedInput={...pastInput,key:crypto.randomUUID(),date:'2020-01-04',start:600,memberNumber:'TD1001',name:'Taylor Doe',email:'no-dob@example.test',dateOfBirth:'',overrideReason:'Owner recorded a past booking'};
 const identified=await handler.studioPost(pastOwnerRequest(identifiedInput));assert.equal(identified.status,200,await identified.clone().text());
 assert.equal(JSON.parse((await pg.query('SELECT data FROM appointments WHERE id=$1',[identifiedInput.key])).rows[0].data).memberNumber,'TD1001');
 for(const bad of [{memberNumber:'ZZ9999'},{email:'different@example.test'},{name:'Another Client'}]){
  const rejected=await handler.studioPost(pastOwnerRequest({...identifiedInput,...bad,key:crypto.randomUUID(),date:'2020-01-05'}));assert.equal(rejected.status,400,await rejected.clone().text());
 }
 // A Schedule roster targets the original occurrence even after business hours change.
 const rosterDate='2020-01-08';
 const rosterSession={id:'historical-roster',date:rosterDate,staff:'james',service:'barber',start:600,capacity:1};
 const rosterConfig={...defaults.defaultSettings,open:12,bookableSessions:[rosterSession]};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(rosterConfig)]);
 const rosterInput={...identifiedInput,key:crypto.randomUUID(),date:rosterDate,sessionId:rosterSession.id,applyPastMembership:false};
 const staleRoster=await handler.studioPost(pastOwnerRequest({...rosterInput,sessionId:'removed-session'}));
 assert.equal(staleRoster.status,409);assert.match((await staleRoster.json()).error,/changed or was removed/);
 const savedRoster=await handler.studioPost(pastOwnerRequest(rosterInput));
 assert.equal(savedRoster.status,200,await savedRoster.clone().text());
 const rosterResult=await savedRoster.json();assert.equal(rosterResult.membershipUsage,null);assert.equal(rosterResult.bookingReceipt,null);
 const rosterBooking=(await pg.query('SELECT data,date,status FROM appointments WHERE id=$1',[rosterInput.key])).rows[0];
 assert.equal(rosterBooking.date,rosterDate);assert.equal(rosterBooking.status,'Confirmed');
 assert.equal(JSON.parse(rosterBooking.data).sessionId,rosterSession.id);assert.equal(JSON.parse(rosterBooking.data).memberNumber,'TD1001');
 const repeatRoster=await handler.studioPost(pastOwnerRequest(rosterInput));
 assert.equal(repeatRoster.status,200);assert.equal((await repeatRoster.json()).id,rosterInput.key);
 const fullRoster=await handler.studioPost(pastOwnerRequest({...rosterInput,key:crypto.randomUUID()}));
 assert.equal(fullRoster.status,409);assert.equal((await fullRoster.json()).error,SESSION_FULL_MESSAGE);
 const debitSession={...rosterSession,id:'historical-credit-roster',date:'2020-01-06'};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify({...rosterConfig,bookableSessions:[debitSession]})]);

 const debitInput={...identifiedInput,key:crypto.randomUUID(),date:debitSession.date,sessionId:debitSession.id,applyPastMembership:true};
 const missingMembership=await handler.studioPost(pastOwnerRequest(debitInput));assert.equal(missingMembership.status,409);assert.match((await missingMembership.json()).error,/No unique membership/);
 assert.equal((await pg.query('SELECT id FROM appointments WHERE id=$1',[debitInput.key])).rows.length,0);
 await pg.query("INSERT INTO membership_plans(id,business_id,name,price_cents,interval_unit,sessions_included) VALUES('past-plan','crawford-biz','Past plan',5000,'month',5)");
 await pg.query("INSERT INTO customer_memberships(id,business_id,plan_id,price_cents,stripe_account_id,customer_name,customer_email,member_number,status,sessions_included,sessions_used,initial_paid_at,paid_through,registration_identity) VALUES('past-member','crawford-biz','past-plan',5000,'manual','Taylor Doe','no-dob@example.test','TD1001','active',5,0,now(),now()+interval '1 month',(SELECT registration_identity FROM customer_booking_ids WHERE business_id='crawford-biz' AND member_number='TD1001'))");
 const deducted=await handler.studioPost(pastOwnerRequest(debitInput));assert.equal(deducted.status,200,await deducted.clone().text());const debitResult=await deducted.json();assert.equal(debitResult.membershipCovered,true);assert.equal(debitResult.status,'Checked in');assert.equal(debitResult.chargedPrice,0);assert.equal(debitResult.membershipUsage.remaining,4);
 assert.equal((await pg.query("SELECT sessions_used FROM customer_memberships WHERE id='past-member'")).rows[0].sessions_used,1);
 const debitReplay=await handler.studioPost(pastOwnerRequest(debitInput));assert.equal(debitReplay.status,200);const replayBody=await debitReplay.json();assert.equal(replayBody.membershipUsage.alreadyDeducted,true);assert.equal(replayBody.membershipUsage.remaining,4);
 const publicDebit=await handler.studioPost(req({...debitInput,key:crypto.randomUUID(),pastSessionOverride:false},'198.51.100.213'),true);assert.equal(publicDebit.status,400);
 const noOwnerOverride=await handler.studioPost(req({action:'availability',pastSessionOverride:true,services:['barber'],staff:'james',date:'2020-01-03'},'198.51.100.212'),true);assert.equal(noOwnerOverride.status,400);

 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify({...defaults.defaultSettings,bookableSessions:[]})]);
 // An owner booking a future visit gets the same zero-price lifetime coverage,
 // but the credit is consumed later by attendance, not by saving the booking.
 await pg.exec("UPDATE customer_memberships SET paid_through=NULL WHERE id='past-member'; UPDATE membership_plans SET name='Lifetime Member',credit_eligibility='{\"mode\":\"selected\",\"serviceIds\":[\"barber\"],\"sessionIds\":[]}' WHERE id='past-plan'");
 const futureDate=new Date(Date.now()+15*86400000).toISOString().slice(0,10);
 const futureTimes=await (await handler.studioPost(pastOwnerRequest({action:'availability',services:['barber'],staff:'james',date:futureDate}))).json();assert.ok(futureTimes.slots.length);
 const futureInput={...identifiedInput,key:crypto.randomUUID(),date:futureDate,start:futureTimes.slots[0],pastSessionOverride:false};
 const futureResponse=await handler.studioPost(pastOwnerRequest(futureInput));assert.equal(futureResponse.status,200,await futureResponse.clone().text());const futureBody=await futureResponse.json();assert.equal(futureBody.chargedPrice,0);assert.equal(futureBody.membershipCovered,true);
 assert.equal((await pg.query("SELECT sessions_used FROM customer_memberships WHERE id='past-member'")).rows[0].sessions_used,1);
 const futureSaved=JSON.parse((await pg.query('SELECT data FROM appointments WHERE id=$1',[futureInput.key])).rows[0].data);assert.equal(futureSaved.price,0);assert.equal(futureSaved.membershipCovered,true);

 const waiverPastConfig={...defaults.defaultSettings,bookableSessions:[],services:defaults.defaultSettings.services.map(s=>s.id==='barber'?{...s,requiresWaiver:true}:s)};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(waiverPastConfig)]);
 const missingWaiverPast={...debitInput,sessionId:undefined,key:crypto.randomUUID(),date:'2020-01-07'};
 const savedWithoutWaiver=await handler.studioPost(pastOwnerRequest(missingWaiverPast));assert.equal(savedWithoutWaiver.status,200,await savedWithoutWaiver.clone().text());const deferredResult=await savedWithoutWaiver.json();assert.equal(deferredResult.waiverFollowup.status,'pending');assert.equal(deferredResult.membershipCovered,true);
 assert.equal((await pg.query("SELECT count(*)::int n FROM booking_receipt_emails WHERE booking_key=$1 AND event_type='waiver_request'",[missingWaiverPast.key])).rows[0].n,1);
 const deferredReplay=await handler.studioPost(pastOwnerRequest(missingWaiverPast));assert.equal((await deferredReplay.json()).waiverFollowup.status,'pending');
 // Owner Schedule can delete unconfirmed requests and real appointments through the same action.
 const declinedId=crypto.randomUUID(),pendingId=crypto.randomUUID(),approvedId=crypto.randomUUID();
 for(const [id,status,appointmentId] of [[declinedId,'declined',null],[pendingId,'pending',null],[approvedId,'accepted',rosterInput.key]]){
  await pg.query('INSERT INTO booking_requests(id,business_id,owner_id,date,staff_id,start_minute,duration,details,status,appointment_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)',[id,'crawford-biz','owner',rosterDate,'james',600,30,JSON.stringify({sessionId:rosterSession.id,customerName:'Schedule Client',serviceIds:['barber']}),status,appointmentId]);
 }
 const requests=await listScheduleRequests(pool,'owner',rosterConfig);
 assert.equal(requests.find(row=>row.id===declinedId)?.status,'Declined');
 assert.equal(requests.find(row=>row.id===pendingId)?.status,'Awaiting approval');
 assert.equal(requests.find(row=>row.id===declinedId)?.sessionId,rosterSession.id);
 assert.equal(requests.some(row=>row.id===approvedId),false);
 assert.deepEqual(await listScheduleRequests(pool,'different-owner',rosterConfig),[]);
 await assert.rejects(deleteScheduleBooking(pool,{owner:'different-owner',id:declinedId,bookingRequest:true}),/Refresh Schedule/);
 const deleteRequest=id=>({action:'deleteAppointments',ids:[id],bookingRequest:true});
 assert.equal((await handler.studioPost(req(deleteRequest(declinedId)),true)).status,403);
 assert.equal((await handler.studioPost(req(deleteRequest(declinedId)))).status,401);
 assert.equal((await handler.studioPost(pastOwnerRequest(deleteRequest(approvedId)))).status,409);
 for(const id of [declinedId,pendingId]){
  const result=await handler.studioPost(pastOwnerRequest(deleteRequest(id)));
  assert.equal(result.status,200,await result.clone().text());
  assert.equal((await pg.query('SELECT id FROM booking_requests WHERE id=$1',[id])).rowCount,0);
 }
 const deleteAppointment={action:'deleteAppointments',ids:[rosterInput.key]};
 await pg.query("INSERT INTO booking_payments(booking_id,business_id,stripe_account_id,amount_cents,lines,stripe_checkout_session_id) VALUES($1,'crawford-biz','test',3500,'[]','checkout-test')",[rosterInput.key]);
 assert.equal((await handler.studioPost(pastOwnerRequest(deleteAppointment))).status,409);
 await pg.query("UPDATE booking_payments SET status='paid' WHERE booking_id=$1",[rosterInput.key]);
 await pg.query("UPDATE appointments SET status='Cancelled' WHERE id=$1",[rosterInput.key]);
 const deletedAppointment=await handler.studioPost(pastOwnerRequest(deleteAppointment));
 assert.equal(deletedAppointment.status,200,await deletedAppointment.clone().text());
 assert.equal((await pg.query('SELECT id FROM booking_requests WHERE id=$1',[approvedId])).rowCount,0);
 assert.equal((await pg.query('SELECT status FROM booking_payments WHERE booking_id=$1',[rosterInput.key])).rows[0].status,'paid');
 const feeConfig={...pastConfig,processingFeeEnabled:true,processingFeeBps:290};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(feeConfig)]);
 const feeQuote=await handler.studioPost(req({action:'quote_booking_coupon',services:['barber']}),true);
 assert.equal(feeQuote.status,200,await feeQuote.clone().text());
 assert.deepEqual(await feeQuote.json(),{originalCents:3500,totalCents:3602,processingFeeCents:102,coupon:null});

 const carryEnd=new Date(date+'T12:00:00Z'),carryStart=anniversary(carryEnd,-1);
 const carryConfig={...savedConfig,processingFeeEnabled:true,processingFeeBps:290};
 await pg.query("UPDATE settings SET data=$1 WHERE owner='owner'",[JSON.stringify(carryConfig)]);
 await pg.exec("INSERT INTO membership_plans(id,business_id,name,interval_unit,price_cents,sessions_included,weekly_sessions) VALUES('carry-plan','crawford-biz','Training','month',10000,10,2)");
 await pg.query(`INSERT INTO customer_memberships(id,business_id,plan_id,customer_name,customer_email,date_of_birth,status,price_cents,
  stripe_account_id,member_number,initial_paid_at,credit_period_start,credit_period_end,paid_through,monthly_sessions,sessions_included,sessions_used)
  VALUES('carry-member','crawford-biz','carry-plan','Carry Member','carry@example.test','2000-01-02','active',10000,'manual','CM010200',
  $1,$1,$2,$2,10,10,0)`,[carryStart,carryEnd]);
 const carryOptions={owner:'owner',businessId:'crawford-biz',id:'carry-member',periodEnd:carryEnd.toISOString()};
 const setCount=count=>setMembershipCarryover(pool,{...carryOptions,enabled:true,count});
 await assert.rejects(setCount(1.5),/whole number/);
 await setCount(1);
 const enrollment=()=>pg.query("SELECT * FROM customer_memberships WHERE id='carry-member'").then(r=>r.rows[0]);
 assert.equal((await enrollment()).carry_sessions_out,1);
 const carrySlots=(await (await handler.studioPost(req({action:'availability',...selection}),true)).json()).slots;
 const carryInput=(slot)=>({...booking,name:'Carry Member',firstName:'Carry',lastName:'Member',email:'carry@example.test',memberNumber:'CM010200',
  notMember:false,key:crypto.randomUUID(),start:carrySlots[slot],couponCode:'',expectedMembershipCoverage:true,expectedFeeCents:0});
 const sendCarry=input=>handler.studioPost(req(input,'198.51.100.51'),true);
 const input=carryInput(0);
 const reserved=await sendCarry(input);assert.equal(reserved.status,200,await reserved.clone().text());
 const firstCarry=await reserved.json();assert.equal(firstCarry.pending,true);assert.equal(firstCarry.chargedPrice,0);
 const held=await sendCarry(carryInput(1));assert.equal(held.status,400);assert.match((await held.json()).error,/already reserved or used/);
 await assert.rejects(setMembershipCarryover(pool,{...carryOptions,enabled:false}),/already use/);
 await pg.query("UPDATE booking_requests SET status='declined' WHERE id=$1",[firstCarry.id]);
 const secondInput=carryInput(1),released=await sendCarry(secondInput);assert.equal(released.status,200,await released.clone().text());
 const secondCarry=await released.json();
 const details=JSON.parse((await pg.query('SELECT details FROM booking_requests WHERE id=$1',[secondCarry.id])).rows[0].details);
 await helpers.confirmBooking({pool,owner:'owner',services:carryConfig.services.filter(s=>s.id==='barber'),staff:'james',date,start:secondInput.start,
  duration:30,buffer:carryConfig.buffer,id:secondCarry.id,pendingId:secondCarry.id,expectedReviewer:'owner',
  data:{...details,name:'Carry Member',email:'carry@example.test',price:details.quotedPrice,reviewedBy:'owner'}});
 const dbClient=await pool.connect();try{
  await dbClient.query('BEGIN');
  const change={owner:'owner',appointmentId:secondCarry.id,status:'Checked in',eventId:'carry-check-in',ledgerId:'carry-used',createdAt:new Date().toISOString()};
  assert.equal((await changeAppointmentStatus(dbClient,change)).membershipDeducted,true);
  assert.equal((await changeAppointmentStatus(dbClient,change)).alreadyProcessed,true);
  await dbClient.query('COMMIT');
 }finally{dbClient.release();}
 assert.equal((await enrollment()).sessions_used,0);
 const ledger=(await pg.query("SELECT * FROM membership_session_ledger WHERE id='carry-used'")).rows[0];
 assert.equal(ledger.next_period_debit,true);assert.equal(new Date(ledger.usage_period_start).toISOString(),carryEnd.toISOString());
 const exhausted=await sendCarry(carryInput(carrySlots.length-1));
 assert.equal(exhausted.status,400,await exhausted.clone().text());
 assert.match((await exhausted.json()).error,/already reserved or used/);
 await pg.query("UPDATE customer_memberships SET paid_through=$1 WHERE id='carry-member'",[anniversary(carryEnd,1)]);
 const fresh=await refreshMemberPeriod(pg,await enrollment(),new Date(+carryEnd+60000));
 assert.equal(fresh.sessions_used,1);
 assert.equal(fresh.carry_sessions_in,1);
 }finally{delete globalThis.__bookingTest;if(old===undefined)delete process.env.APP_URL;else process.env.APP_URL=old;await pg.close();}
});
