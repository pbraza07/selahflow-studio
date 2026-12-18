'use client';
import {processingFeeQuote} from '../../server/processing-fee.mjs';
import {useBookingIntroduction} from '../components/booking-introduction';
import {focusClientAction} from '../../lib/client-flow-focus.mjs';
import ServiceBookingActions from '../components/service-booking-actions';
import BusinessAssistant from '../components/business-assistant';

import {teamBookingLink} from '../../server/team-booking-link.mjs';
import {servicePaymentOptions} from '../../server/service-payment-options.mjs';
import {configuredServiceDefault} from '../../server/team-booking-policy.mjs';
import {awaitingMembershipRenewal, membershipBookingActive, renewalBookingMessage, usesBookingCarryover} from '../../server/membership-weekly.mjs';
import {membershipAllows} from '../../server/membership-eligibility.mjs';
import ParticipationWaiver,{type WaiverSignature} from '../components/participation-waiver';
import {requiresWaiver,waiverToday} from '../../server/waiver-content.mjs';
import {requiresBookingApproval} from '../../server/booking-review.mjs';
import BookingReceiptDetails from '../components/booking-receipt-details';
import PoweredBySelahFlow from '../components/powered-by-selahflow';

import BusinessNavigation from '../components/business-navigation';
import BookingPayment,{makeBookingPayment} from '../components/booking-payment';
import RegistrationFields from '../components/registration-fields';
import {useEffect,useRef,useState} from 'react';
import {Shapes,Clock,MapPin,Check,ChevronLeft,Phone,CalendarDays} from 'lucide-react';
import {today,timeLabel} from '../../lib/defaults';
import type {CSSProperties} from 'react';
import {themeStyles} from '../../server/themes.mjs';
import {durationLabel,isTermUnit} from '../../lib/service-terms';
import {googleMapsDirections,displayBusinessAddress} from '../../lib/maps';
import PublicAvailabilityCalendar,{type PublicCalendarDay} from '../components/public-availability-calendar';
import GoogleBusinessGallery from '../components/google-business-gallery';
import AddToCalendar from '../components/add-to-calendar';
import VerifyRegistration from '../components/verify-registration';
import ShareBusinessPage from '../components/share-business-page';
import CustomerBookingPush from '../components/customer-booking-push';
import {saveCustomerBookingNotifications,isSharedTablet} from '../../lib/browser-customer-booking.mjs';
const isTestingName=(name:string)=>/^testing\s+testing$/i.test(name.trim());
type ScheduledSession={id:string;start:number;service:string;staff:string;name:string;staffName:string;staffVisible:boolean;autoAssignStaff:boolean;capacity:number;remaining:number};
const money=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(n);
const bookingApi=()=>{if(typeof window==='undefined')return '/api/booking';const parts=window.location.pathname.split('/').filter(Boolean);const slug=parts.length===2&&parts[0]==='book'?parts[1]:null;return '/api/booking'+(slug?'?slug='+encodeURIComponent(slug):'');};
export default function Booking(){
 const introduction=useBookingIntroduction();
 const [firstName,setFirstName]=useState(''),[lastName,setLastName]=useState('');
 const couponRequest=useRef(0);
 const [couponCode,setCouponCode]=useState(''),[couponQuote,setCouponQuote]=useState<any>(null),[couponBusy,setCouponBusy]=useState(false),[couponError,setCouponError]=useState('');
 const [issuedId,setIssuedId]=useState('');
 const [bookingReceipt,setBookingReceipt]=useState<any>(null);
 const [confirmedPrice,setConfirmedPrice]=useState<number|null>(null);
 const [memberNumber,setMemberNumber]=useState(''),[verifiedIdentity,setVerifiedIdentity]=useState(''),[memberHasCredits,setMemberHasCredits]=useState(false),[creditEligibility,setCreditEligibility]=useState<any>(null);
 const [bookingDob,setBookingDob]=useState('');
 const lookupGeneration=useRef(0);
 const [lookupRevision,setLookupRevision]=useState(0);
 const [lookupBusy,setLookupBusy]=useState(false),[lookupMessage,setLookupMessage]=useState('');
 const [customerToken,setCustomerToken]=useState('');
 const [notificationBusy,setNotificationBusy]=useState(false);
 const [notificationSubscription,setNotificationSubscription]=useState<PushSubscriptionJSON|null>(null),[notificationError,setNotificationError]=useState('');
 const [allSessions,setAllSessions]=useState<{date:string;sessions:ScheduledSession[]}[]>([]),[sessionsLoading,setSessionsLoading]=useState(false),[sessionsError,setSessionsError]=useState(false),[sessionsRetry,setSessionsRetry]=useState(0);
 const [config,setConfig]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false),[step,setStep]=useState(1),[selected,setSelected]=useState<string[]>([]),[staff,setStaff]=useState(''),[date,setDate]=useState(today()),[times,setTimes]=useState<number[]>([]),[sessionAvailability,setSessionAvailability]=useState<Record<number,{remaining:number;capacity:number;id?:string;membershipCreditAllowed?:boolean}>>({}),[calendarView,setCalendarView]=useState<'day'|'week'|'month'>('week'),[calendarAnchor,setCalendarAnchor]=useState(today()),[calendarDays,setCalendarDays]=useState<PublicCalendarDay[]>([]),[calendarBusy,setCalendarBusy]=useState(false),[checked,setChecked]=useState(false),[earliestStart,setEarliestStart]=useState<number|null>(null),[firstAvailable,setFirstAvailable]=useState<number|null>(null),[time,setTime]=useState<number|null>(null),[done,setDone]=useState(''),[pendingApproval,setPendingApproval]=useState(false),[name,setName]=useState(''),[email,setEmail]=useState(''),[phone,setPhone]=useState(''),[accepted,setAccepted]=useState(false),[website,setWebsite]=useState(''),[customAnswers,setCustomAnswers]=useState<Record<string,string|boolean>>({});
 const [waiver,setWaiver]=useState<WaiverSignature>({signature:'',role:'',date:waiverToday(),accepted:false,version:'',documentHash:''});
 const [waiverSigned,setWaiverSigned]=useState(false),[waiverChecking,setWaiverChecking]=useState(false),[waiverError,setWaiverError]=useState(''),[waiverRetry,setWaiverRetry]=useState(0);
 const key=useRef('');const requestNumber=useRef(0);
 const stepContent=useRef<HTMLDivElement>(null),successContent=useRef<HTMLDivElement>(null),errorContent=useRef<HTMLDivElement>(null);
 const previousStep=useRef(1),timeOptions=useRef<HTMLDivElement>(null),guideToTimes=useRef(false),scheduledOptions=useRef<HTMLElement>(null);
 const [timeOptionsRevision,setTimeOptionsRevision]=useState(0);
 useEffect(()=>{if(timeOptionsRevision)focusClientAction(timeOptions.current);},[timeOptionsRevision]);
 useEffect(()=>{if(done)focusClientAction(successContent.current);},[done]);
 useEffect(()=>{if(error)focusClientAction(errorContent.current);},[error]);
 useEffect(()=>{if(previousStep.current!==step)focusClientAction(stepContent.current);previousStep.current=step;},[step]);
 async function load(){setError('');try{const r=await fetch(bookingApi());const d=await r.json();if(!r.ok)throw Error(d.error);setConfig(d.config);}catch(e){setError((e as Error).message);}}
 useEffect(()=>{load();key.current=crypto.randomUUID();},[]);
 useEffect(()=>{
  if(!config?.slug||isSharedTablet())return;
  try{
   const storageKey='selahflow:remembered-booking-name:'+config.slug;
   const saved=window.localStorage.getItem(storageKey)||'';
   if(isTestingName(saved)){window.localStorage.removeItem(storageKey);return;}
   if(saved&&saved.length<=100){setName(saved);const parts=saved.trim().split(/\s+/);setFirstName(parts.shift()||'');setLastName(parts.join(' '));}
  }catch{/* Device storage may be disabled; booking still works normally. */}
 },[config?.slug]);
 const [sessionPick,setSessionPick]=useState(0);
 const [sessionChoice,setSessionChoice]=useState<any>(null);
 const fixedSession=Boolean(sessionChoice?.autoAssignStaff&&sessionChoice.date===date&&selected.length===1&&selected[0]===sessionChoice.service);
 const [profileStaff,setProfileStaff]=useState('');
 const preferredStaff=profileStaff&&config?.staff?.some((s:any)=>s.id===profileStaff&&s.bookingVisible!==false&&selected.length>0&&selected.every(id=>s.services.includes(id)))?profileStaff:'';
 const serviceDefaultStaff=preferredStaff||configuredServiceDefault(config||{},selected);
 const automaticTeam=fixedSession||Boolean(serviceDefaultStaff&&!sessionChoice);
 const clientTeamLabel=config?.staff?.find((s:any)=>s.id===staff)?.name||'Session team';
 const pendingSession=useRef<{date:string;start:number;staff:string;service:string;id?:string}|null>(null);
 const teamLinkLoaded=useRef(false);
 useEffect(()=>{if(!config||teamLinkLoaded.current)return;teamLinkLoaded.current=true;const pick=teamBookingLink(config,new URLSearchParams(window.location.search),today());if(!pick)return;setProfileStaff(pick.staff);setStaff(pick.staff);if(pick.service){setSelected([pick.service]);setStep(2);}if(pick.date){setDate(pick.date);setCalendarAnchor(pick.date);}if(pick.service&&pick.date&&pick.start!==null)pendingSession.current={date:pick.date,start:pick.start,staff:pick.staff,service:pick.service};},[config]);
 const services=config?.services.filter((s:any)=>selected.includes(s.id))||[];
 const scheduledOnly=services.some((service:any)=>service.scheduledSessionsOnly===true);
 const paymentOptions=servicePaymentOptions(services);
 const regularPrice=services.reduce((n:number,s:any)=>n+s.price,0),duration=services.reduce((n:number,s:any)=>n+s.duration,0);
 const selectedSessionId=time===null?null:sessionAvailability[time]?.id||null;
 const selectedSession=time===null?null:sessionAvailability[time];
 const membershipCreditAllowed=selectedSession?selectedSession.membershipCreditAllowed!==false:services.every((s:any)=>s.membershipCreditAllowed!==false);
 const [bookingEligibility,setBookingEligibility]=useState<any>(null);
 const planApplies=membershipCreditAllowed&&membershipAllows(creditEligibility,{serviceIds:selected,sessionId:selectedSessionId});
 const renewalPending=planApplies&&awaitingMembershipRenewal(bookingEligibility,date);
 const membershipCovered=planApplies&&!renewalPending&&(bookingEligibility?membershipBookingActive(bookingEligibility,date):memberHasCredits);
 const carryoverCovered=membershipCovered&&usesBookingCarryover(bookingEligibility,date);
 const feeCents=membershipCovered||renewalPending?0:couponQuote?couponQuote.processingFeeCents||0:processingFeeQuote(Math.round(regularPrice*100),config?.processingFeeBps||0).feeCents;
 const price=membershipCovered||renewalPending?0:couponQuote?couponQuote.totalCents/100:regularPrice+feeCents/100;
 useEffect(()=>{couponRequest.current++;setCouponQuote(null);setCouponError('');},[selected.join('|'),regularPrice,membershipCovered]);
 async function applyCoupon(){const request=++couponRequest.current;setCouponBusy(true);setCouponError('');try{const quote=await post({action:'quote_booking_coupon',services:selected,couponCode});if(request===couponRequest.current)setCouponQuote(quote);}catch(e){setCouponQuote(null);setCouponError((e as Error).message);}finally{setCouponBusy(false);}}
 const statusPage=typeof window!=='undefined'&&new URLSearchParams(window.location.search).get('view')==='status';
 const nextAvailableDay=calendarDays.find(day=>day.available>0);
 const sessionDays=allSessions.map(day=>({...day,sessions:day.sessions.filter(session=>
  (!preferredStaff||session.staff===preferredStaff)&&(step!==2||!scheduledOnly||selected.includes(session.service)))}));
 const visibleCalendarDays=scheduledOnly?sessionDays.map(day=>({...day,available:day.sessions.filter(session=>session.remaining>0).length})):calendarDays;
 const eligible=config?.staff.filter((s:any)=>s.bookingVisible!==false&&selected.every(id=>s.services.includes(id)))||[];
 useEffect(()=>{if(step===2&&serviceDefaultStaff&&!sessionChoice&&staff!==serviceDefaultStaff){setStaff(serviceDefaultStaff);requestNumber.current++;setTimes([]);setSessionAvailability({});setChecked(false);setTime(null);}},[step,serviceDefaultStaff,sessionChoice?.id,staff]);
 async function post(body:any){const r=await fetch(bookingApi(),{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to process your request.');return d;}
 function resetTimes(){setSessionChoice(null);pendingSession.current=null;requestNumber.current++;setTimes([]);setSessionAvailability({});setEarliestStart(null);setFirstAvailable(null);setChecked(false);setTime(null);key.current=crypto.randomUUID();}
 async function availability(targetDate=date,preserveSelection=false){
  const current=++requestNumber.current;setBusy(true);setError('');
  try{
   const d=await post({action:'availability',services:selected,staff,preferredStaff,date:targetDate,...(sessionChoice&&sessionChoice.date===targetDate?{sessionId:sessionChoice.id}:{})});
   if(current!==requestNumber.current)return;
   setTimes(d.slots);setSessionAvailability(d.sessionAvailability||{});setEarliestStart(typeof d.earliestStart==='number'?d.earliestStart:null);setFirstAvailable(typeof d.firstAvailable==='number'?d.firstAvailable:null);setChecked(true);
   const pick=pendingSession.current;
   const pickAvailability=pick?d.sessionAvailability?.[pick.start]:null;
   const validPick=!!pick&&pick.date===targetDate&&pick.staff===staff&&selected.includes(pick.service)&&d.slots.includes(pick.start)&&
    (pick.id?pickAvailability?.id===pick.id&&pickAvailability.remaining>0:pickAvailability?.remaining!==0);
   if(pick&&pick.date===targetDate){
    pendingSession.current=null;guideToTimes.current=false;
    setTime(validPick?pick.start:null);
    if(validPick)setStep(3);
    else{setError('This session is no longer available. Choose another session or time.');}
   }else if(!preserveSelection){
    setTime(previous=>sessionChoice?.date===targetDate&&previous!==null&&previous===sessionChoice.start&&d.slots.includes(previous)&&d.sessionAvailability?.[previous]?.id===sessionChoice.id&&d.sessionAvailability[previous].remaining>0?previous:null);
    if(guideToTimes.current){guideToTimes.current=false;setTimeOptionsRevision(v=>v+1);}
   }
  }catch(e){if(current===requestNumber.current){pendingSession.current=null;guideToTimes.current=false;setError((e as Error).message);}}
  finally{if(current===requestNumber.current)setBusy(false);}
 }

useEffect(()=>{
 if(!config||step>2||done||statusPage)return;
 let cancelled=false;
 setSessionsLoading(true);
 const refresh=()=>{if(document.visibilityState!=='visible')return;post({action:'session_calendar',date:calendarAnchor,view:calendarView}).then(d=>{if(!cancelled){setAllSessions(d.days||[]);setSessionsError(false);}}).catch(()=>{if(!cancelled)setSessionsError(true);}).finally(()=>{if(!cancelled)setSessionsLoading(false);});};
 refresh();const timer=window.setInterval(refresh,45000);
 return ()=>{cancelled=true;window.clearInterval(timer);};
},[config?.slug,step,done,statusPage,calendarAnchor,calendarView,sessionsRetry]);
 function chooseCalendarDate(nextDate:string){
 if(fixedSession)setStaff('');
 setDate(nextDate);
 setCalendarAnchor(nextDate);
 resetTimes();guideToTimes.current=true;
}
 function chooseScheduledSession(day:string,session:ScheduledSession){
  if(busy||session.remaining<1)return;
  chooseCalendarDate(day);
  pendingSession.current={date:day,start:session.start,staff:session.staff,service:session.service,id:session.id};
  setSelected([session.service]);setStaff(session.staff);setSessionChoice({...session,date:day});
  setBusy(true);setStep(2);setSessionPick(n=>n+1);
 }
 function chooseCalendarTile(nextDate:string){
  if(busy)return;
  const day=visibleCalendarDays.find(item=>item.date===nextDate);
  const scheduled=sessionDays.find(item=>item.date===nextDate)?.sessions||[];
  // The calendar can contain multiple services or ordinary appointment times.
  // Match the exact visible occurrence, not merely the same start time.
  const candidates=scheduled.filter(session=>session.remaining>0&&(scheduledOnly||session.staff===staff&&selected.includes(session.service))&&day?.sessions.some(item=>
   item.id===session.id&&item.start===session.start&&item.service===session.service&&item.remaining>0));
  if(day?.available===1&&candidates.length===1){chooseScheduledSession(nextDate,candidates[0]);return;}
  chooseCalendarDate(nextDate);
  // A date with several sessions must not silently choose one. Bring the
  // client to the matching session cards when all choices are scheduled.
  if(candidates.length&&(scheduledOnly||day?.available===candidates.length)){
   guideToTimes.current=false;
   const card=Array.from(scheduledOptions.current?.querySelectorAll<HTMLButtonElement>('button[data-session-date]')||[])
    .find(button=>button.dataset.sessionDate===nextDate&&candidates.some(session=>session.id===button.dataset.sessionId)&&!button.disabled);
   focusClientAction(card);
  }
  setSessionPick(n=>n+1);
 }
useEffect(()=>{
 if(step!==2||!staff||!selected.length)return;
 void availability(date);
},[step,staff,date,selected.join(','),sessionPick,sessionChoice?.id]);
useEffect(()=>{
 const calendarStaff=step===1?serviceDefaultStaff:staff;
 if(step>2||!calendarStaff||!selected.length||fixedSession||done||step===2&&scheduledOnly){setCalendarDays([]);return;}
 let cancelled=false;
 const controller=new AbortController();
 setCalendarDays([]);setCalendarBusy(true);
 fetch(bookingApi(),{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,
  body:JSON.stringify({action:'calendar',services:selected,staff:calendarStaff,preferredStaff,date:calendarAnchor,view:calendarView})})
  .then(async r=>{const data=await r.json();if(!r.ok)throw Error(data.error||'Calendar unavailable.');return data;})
  .then(data=>{if(!cancelled)setCalendarDays(data.days||[]);})
  .catch(error=>{if(!cancelled&&step===2&&error.name!=='AbortError')setError(error.message);})
  .finally(()=>{if(!cancelled)setCalendarBusy(false);});
 return ()=>{cancelled=true;controller.abort();};
},[calendarAnchor,calendarView,staff,serviceDefaultStaff,preferredStaff,selected.join(','),step,fixedSession,done,scheduledOnly]);
// Automatically recover a returning client's submitted details once the ID
// is entered. Aborting outdated lookups prevents another client's
// response from filling the current form.
useEffect(()=>{
 const id=memberNumber.trim().toUpperCase(),slug=config?.slug,generation=++lookupGeneration.current;
 if(!slug||!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(id))return;
 let cancelled=false;
 const controller=new AbortController();
 const timer=window.setTimeout(async()=>{
  setLookupBusy(true);setLookupMessage('');
  try{
   const r=await fetch('/api/public/member-lookup',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({slug,memberNumber:id}),signal:controller.signal
   });
   const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to load saved client details.');
   if(cancelled||generation!==lookupGeneration.current)return;
   setFirstName(d.firstName||'');setLastName(d.lastName||'');
   setName([d.firstName,d.lastName].filter(Boolean).join(' '));
   setEmail(d.email||'');setPhone(d.phone||'');
   setCustomAnswers(d.customAnswers&&typeof d.customAnswers==='object'&&!Array.isArray(d.customAnswers)?d.customAnswers:{});
   setBookingEligibility(d.membership?.bookingEligibility||null);setMemberHasCredits(d.membershipCovered===true);setCreditEligibility(d.membership?.creditEligibility||null);
   setBookingDob(d.dateOfBirth||'');
   setVerifiedIdentity(id);
   setLookupMessage('Saved registration loaded. Name, birth date, contact details, and saved booking answers have been filled in. Review them before confirming.');
  }catch(error){
   if(cancelled||controller.signal.aborted||generation!==lookupGeneration.current)return;
   setVerifiedIdentity('');
   setLookupMessage((error as Error).message);
  }finally{if(!cancelled&&generation===lookupGeneration.current)setLookupBusy(false);}
 },400);
 return()=>{cancelled=true;window.clearTimeout(timer);controller.abort();};
},[memberNumber,config?.slug,lookupRevision]);
function updateMembershipId(value:string){
 lookupGeneration.current++;
 const id=value.toUpperCase().replace(/[^A-Z0-9]/g,'').slice(0,8);
 if(verifiedIdentity&&id!==memberNumber){
  setFirstName('');setLastName('');setName('');setEmail('');setPhone('');setBookingDob('');setCustomAnswers({});
 }
   setVerifiedIdentity('');setLookupBusy(false);setLookupMessage('');setBookingEligibility(null);setMemberHasCredits(false);setMemberNumber(id);
}
function updateBirthDate(value:string){
 setBookingDob(value);
}
 const needsWaiver=requiresWaiver(services);
 useEffect(()=>{
  setWaiverSigned(false);setWaiverError('');setWaiver({signature:'',role:'',date:waiverToday(),accepted:false,version:config?.waiver?.version||'',documentHash:config?.waiver?.hash||''});
  const number=memberNumber.trim().toUpperCase(),contact=email.trim();
  const identified=number?verifiedIdentity===number:firstName.trim()&&lastName.trim()&&/^\d{4}-\d{2}-\d{2}$/.test(bookingDob);
  if(!needsWaiver||!identified||!/^\S+@\S+\.\S+$/.test(contact)){setWaiverChecking(false);return;}
  const controller=new AbortController();setWaiverChecking(true);
  const timer=window.setTimeout(()=>fetch(bookingApi(),{method:'POST',headers:{'Content-Type':'application/json'},signal:controller.signal,body:JSON.stringify({action:'waiver_status',firstName:firstName.trim(),lastName:lastName.trim(),dateOfBirth:bookingDob,memberNumber:number,email:contact})}).then(async r=>{const d=await r.json();if(!r.ok)throw Error(d.error||'Unable to check saved waivers.');if(!controller.signal.aborted)setWaiverSigned(d.signed===true);}).catch(e=>{if(!controller.signal.aborted)setWaiverError(e.message);}).finally(()=>{if(!controller.signal.aborted)setWaiverChecking(false);}),500);
  return()=>{window.clearTimeout(timer);controller.abort();};
 },[needsWaiver,firstName,lastName,bookingDob,memberNumber,email,verifiedIdentity,config?.waiver?.hash,waiverRetry]);
 const waiverBlocked=needsWaiver&&(config?.waiver?.acceptingSignatures===false||waiverChecking||!!waiverError||!waiverSigned&&(!waiver.accepted||!waiver.signature.trim()||!waiver.role));
 async function confirmBooking(e:React.FormEvent){e.preventDefault();if(busy||done)return;if(renewalPending){setError(renewalBookingMessage);return;}if(notificationBusy){setError('Wait for notification setup to finish, then confirm your booking.');return;}if(price>0&&!paymentOptions.online&&!paymentOptions.onsite){setError('These services have different payment requirements. Book them separately.');return;}if(couponCode.trim()&&!membershipCovered&&!couponQuote){setError('Apply your coupon or remove it before requesting this booking.');return;}if(waiverBlocked){setError('Please complete the participation waiver before booking.');return;}const online=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='online';if(time===null||selectedUnavailable){setError(selectedFull?'Session is now full. Please choose another session.':'Please select an available time.');return;}if(memberNumber.trim()&&!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(memberNumber.trim())){setError('Enter a valid client ID or leave it blank for your first booking.');return;}if(memberNumber.trim()&&verifiedIdentity!==memberNumber.trim().toUpperCase()){setError('Load your saved client details and review them before booking.');return;}setBusy(true);setError('');try{const d=await post({action:'book',paymentChoice:price>0?(online?'online':'onsite'):undefined,couponCode,key:key.current,services:selected,staff,preferredStaff,date,start:time,sessionId:fixedSession?sessionChoice.id:selectedSessionId,expectedMembershipCoverage:membershipCovered,expectedFeeCents:feeCents,expectedPrice:regularPrice,expectedDuration:duration,name:(firstName.trim()+' '+lastName.trim()),firstName:firstName.trim(),lastName:lastName.trim(),dateOfBirth:bookingDob,email,phone,policyAccepted:accepted,website,customAnswers,waiver:needsWaiver&&!waiverSigned?waiver:null,memberNumber:memberNumber.trim()?memberNumber.trim().toUpperCase():null,notMember:!memberNumber.trim()});try{await saveCustomerBookingNotifications({token:d.customerToken,id:d.id,subscription:notificationSubscription});setNotificationError('');}catch{setNotificationError('Your booking is saved, but device alerts could not be enabled. Use Enable booking notifications below to try again.');}setConfirmedPrice(typeof d.chargedPrice==='number'?d.chargedPrice:price);setDone(d.id);setBookingReceipt(d.bookingReceipt||null);setIssuedId(d.memberNumber||memberNumber);setName((firstName.trim()+' '+lastName.trim()).trim());setCustomerToken(d.customerToken||'');setPendingApproval(d.pending===true);if(!isSharedTablet()&&config?.slug&&(firstName.trim()+' '+lastName.trim()).trim()&&!isTestingName(firstName+' '+lastName))try{window.localStorage.setItem('selahflow:remembered-booking-name:'+config.slug,(firstName.trim()+' '+lastName.trim()).trim().slice(0,100));}catch{}if(online&&paymentOptions.online&&!d.pending&&d.chargedPrice>0&&d.customerToken)await makeBookingPayment(config.slug,d.id,d.customerToken);}catch(e){setError((e as Error).message);}finally{setBusy(false);}}
 const selectedFull=time!==null&&sessionAvailability[time]?.remaining===0;
 const selectedUnavailable=time!==null&&checked&&!times.includes(time);
 useEffect(()=>{
  if(done||![2,3].includes(step)||!staff||!selected.length)return;
  const refresh=()=>{if(document.visibilityState==='visible')void availability(date,true);};
  if(step===3)refresh();
  const timer=window.setInterval(refresh,45000);window.addEventListener('focus',refresh);
  return()=>{window.clearInterval(timer);window.removeEventListener('focus',refresh);};
 },[step,done,date,staff,selected.join(','),sessionChoice?.id]);
 const isSelectedSessionCard=(day:string,session:ScheduledSession)=>sessionChoice?.id===session.id&&sessionChoice?.date===day&&(pendingSession.current?.id===session.id||time===session.start);
 const scheduledSessions=<section ref={scheduledOptions} className="panel padded" style={{margin:'12px 0'}} aria-label="Business sessions calendar"><h3>Scheduled sessions and available spaces</h3><p className="muted">Choose a scheduled session to see the booking details.</p>{sessionsLoading&&<p role="status">Loading sessions…</p>}{sessionDays.flatMap(day=>day.sessions.map(session=><button type="button" key={day.date+session.id+session.start} className={'outline sf-scheduled-session-card'+(isSelectedSessionCard(day.date,session)?' picked':'')} data-session-date={day.date} data-session-id={session.id} aria-pressed={isSelectedSessionCard(day.date,session)} style={{display:'flex',width:'100%',alignItems:'center',justifyContent:'space-between',gap:12,textAlign:'left',margin:'8px 0',padding:12,flexWrap:'wrap'}} disabled={busy||session.remaining<1} onClick={()=>chooseScheduledSession(day.date,session)}><span><strong translate="no">{session.name}</strong><small style={{display:'block'}}>{day.date} · {timeLabel(session.start)}{session.staffVisible?' · '+session.staffName:''}</small></span><strong>{session.remaining}/{session.capacity} spaces available{session.remaining<1?' · Unavailable':''}</strong></button>))}{sessionsError&&<p role="alert">Unable to load scheduled sessions. <button className="outline small" type="button" onClick={()=>{setSessionsLoading(true);setSessionsRetry(n=>n+1);}}>Retry</button></p>}{!sessionsLoading&&!sessionsError&&sessionDays.every(day=>day.sessions.length===0)&&<p className="muted">{step===2&&scheduledOnly?'No sessions for this service in this calendar period. Try another date.':'No scheduled sessions in this calendar period. You can still check regular appointment times below.'}</p>}</section>;
 if(config&&statusPage)return <div className="public-page" data-selah-theme="true" style={themeStyles(config.theme,config.brand_primary,config.brand_background) as CSSProperties}><BusinessNavigation slug={config.slug} name={config.name} hasLogo statusPage/><main style={{maxWidth:680,margin:'24px auto',padding:'0 16px'}}><VerifyRegistration api={bookingApi()} membershipOnly/></main></div>;
 if(!config)return <main className="public-loading"><Shapes size={36} aria-hidden="true"/><h1>{introduction?'Book with '+introduction.name:'Book a service.'}</h1>{introduction&&<><p>{introduction.description}</p><p><a href={introduction.profile}>View {introduction.name}’s business profile</a></p></>}<p role="status">{error||'Loading business details…'}</p>{error&&<button className="primary" onClick={load}>Try again</button>}<p><a href="/discover">Find a business</a></p></main>;
 return <div className="public-page" data-selah-theme="true" style={{...themeStyles(config.theme,config.brand_primary,config.brand_background),'--brand-primary':config.brand_primary||'#123F3A','--brand-background':config.brand_background||'#F7F4EC','--purple':config.brand_primary||'#123F3A'} as CSSProperties}><BusinessNavigation slug={config.slug||""} name={config.name} note={config.bookingHeaderNote} hasLogo={!!config.slug}/><main className="public-main"><aside className="public-intro"><div className="eyebrow">{config.bookingEyebrow??'BOOK YOUR NEXT VISIT'}</div><h1>{config.bookingHeadline??'Find your next opening.'}</h1><p>{config.bookingDescription??config.business_model??'Choose a service and an available booking time.'}</p><div className="studio-facts"><div><Clock size={18}/><span>{timeLabel(config.open*60)}–{timeLabel(config.close*60)}<small>Business hours · Eastern time</small></span></div>{displayBusinessAddress(config.address)&&<div><MapPin size={18}/><span><a className="sf-directions-link" href={googleMapsDirections(config.address)} target="_blank" rel="noopener noreferrer" aria-label={'Get Google Maps directions to '+config.name}>{config.address} ↗</a></span></div>}{config.phone&&<div><Phone size={18}/><span translate="no">{config.phone}</span></div>}</div><div className="public-policy"><h3>{config.bookingPolicyTitle??'Before you book'}</h3><p>{config.policy}</p><small>{config.bookingPaymentNote??'Payment options are shown with your booking status. Memberships require a separate advance payment through secure checkout.'}</small></div>{config.bookingShowMembership!==false&&<div className="sf-booking-membership-link"><strong>{config.bookingMembershipTitle??'Prefer a membership?'}</strong><p>{config.bookingMembershipDescription??'Join weekly, monthly or yearly and pay securely in advance.'}</p><a className="primary" href={'/membership/'+encodeURIComponent(config.slug)}>{config.bookingMembershipButton??'Explore memberships →'}</a></div>}<div style={{margin:'12px 0'}}></div><GoogleBusinessGallery slug={config.slug} compact/><a className="owner-signin" href="/login">{config.bookingOwnerLoginLabel??'Owner sign in'}</a></aside><section className="public-booking panel" aria-label={'Book with '+config.name} aria-busy={busy}><div className="sf-booking-context"><strong translate="no">{config.name}</strong><small>Choose services, select a time, then review your details.</small></div>
 {!done&&<CustomerBookingPush onPreparedChange={setNotificationSubscription} onBusyChange={setNotificationBusy} disabled={busy}/>}
 {done?<div ref={successContent} tabIndex={-1} className="booking-success" aria-label="Booking result"><span className="success-icon"><Check size={32}/></span><div className="eyebrow">{pendingApproval?'BOOKING REQUEST RECEIVED':'YOU’RE BOOKED'}</div><h2>{pendingApproval?'Awaiting approval, '+name.split(' ')[0]+'.':'See you soon, '+name.split(' ')[0]+'.'}</h2><p>{services.map((s:any)=>s.name).join(' + ')}</p>{pendingApproval&&<p className="sf-approval-wait">Your booking is a request only. Do not assume the appointment is confirmed until the business accepts.</p>}<b>{new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})}</b><b>{timeLabel(time!)} Eastern · {clientTeamLabel}</b><p>{money(confirmedPrice??price)} · {(confirmedPrice??price)===0?'No payment due':paymentOptions.online&&paymentOptions.onsite?'Pay online or at the business':paymentOptions.onsite?'Pay on site at the business':'Pay online after approval'}</p>{error&&<div ref={errorContent} tabIndex={-1} role="alert">{error}</div>}{(confirmedPrice??price)>0&&customerToken&&<BookingPayment slug={config.slug} id={done} token={customerToken} pending={pendingApproval} onsiteAllowed={paymentOptions.onsite} onlineAllowed={paymentOptions.online}/>}{issuedId&&<div role="status" style={{background:'#fff2a8',color:'#392b00',border:'2px solid #e0b000',padding:'14px 18px',borderRadius:12,margin:'16px 0',fontWeight:800,fontSize:20}}>Your client / membership ID: {issuedId}</div>}<small>{pendingApproval?'Booking request unique ID':'Booking confirmation unique ID'}: {done}<br/>Save this screen for your records. Push notifications are optional and require your permission.</small><p className="muted">{displayBusinessAddress(config.address)&&<a className="sf-directions-link" href={googleMapsDirections(config.address)} target="_blank" rel="noopener noreferrer">Directions to the business ↗</a>}</p>{notificationError&&<p role="status" className="sf-push-status">{notificationError}</p>}{customerToken&&<CustomerBookingPush token={customerToken} id={done}/>}<BookingReceiptDetails receipt={bookingReceipt} pending={pendingApproval}/><p className="muted">{pendingApproval?'To check your request or choose a new time, contact the business':'To change or cancel, contact the business'}{config.phone?' at '+config.phone:''}.</p>{time!==null&&<AddToCalendar clientName={name} id={done} business={config.name} service={services.map((s:any)=>s.name).join(' + ')} staff={clientTeamLabel} date={date} start={time} duration={duration} address={config.address||''}/>}<button className="primary" onClick={()=>window.print()}>Print confirmation</button><a className="outline" href={config.slug?"/book/"+encodeURIComponent(config.slug):"/book"}>Book another visit</a></div>:<><nav className="steps" aria-label="Booking progress">{['Services','Time & team','Review'].map((label,i)=><div key={label} className={step===i+1?'current':step>i+1?'done':''}><button type="button" aria-current={step===i+1?'step':undefined} disabled={busy||i+1>step} aria-label={'Step '+(i+1)+': '+label} onClick={()=>{setStep(i+1);setError('');}}><span>{step>i+1?<Check size={14}/>:i+1}</span>{label}</button></div>)}</nav><div ref={stepContent} className="public-form-body" tabIndex={-1} aria-label={'Booking step '+step+' of 3'}>{step<3&&error&&<div ref={errorContent} tabIndex={-1} className="alert" role="alert">{error}</div>}
 {step===1&&<><VerifyRegistration api={bookingApi()} onVerified={next=>{setCalendarView('day');chooseCalendarDate(next);}}/><h2>{config.pageContent?.serviceStepTitle||"Choose your services"}</h2><p className="muted">Choose one service per booking.</p>{selected.length>0&&price>0&&!paymentOptions.online&&!paymentOptions.onsite&&<p role="alert">These services have different payment requirements. Book them separately.</p>}<div className="booking-services">{config.services.map((s:any)=><button key={s.id} disabled={isTermUnit(s.durationUnit||'minutes')} aria-pressed={selected.includes(s.id)} className={'booking-service '+(selected.includes(s.id)?'picked':'')} onClick={()=>{setSelected([s.id]);setStaff('');resetTimes();}}><span className="select-check">{selected.includes(s.id)&&<Check size={14}/>}</span><div><b translate="no">{s.name}</b><small>{s.description}</small><small>{durationLabel(s)} {isTermUnit(s.durationUnit||'minutes')?'· Contact business to enroll; not an appointment':''}</small>{selected.includes(s.id)&&serviceDefaultStaff&&nextAvailableDay&&<small>Available {new Date(nextAvailableDay.date+'T12:00:00Z').toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric',timeZone:'UTC'})}</small>}</div><b>{money(s.price)}</b></button>)}</div>{scheduledSessions}</>}
 {step===2&&<><h2>Choose a date and time</h2><p className="muted">{scheduledOnly?'Choose one of the scheduled sessions for this service.':'Choose an available scheduled session below, or select a team member and check other available times.'}</p><div className="sf-booking-selection"><span><strong>{services.map((s:any)=>s.name).join(' + ')}</strong><small>{duration} minutes · {money(price)}</small></span><button type="button" className="outline small" disabled={busy} onClick={()=>{setStep(1);setError('');}}>Edit services</button></div>{!scheduledOnly&&<>{automaticTeam?<p className="sf-session-assigned-team" role="status">{preferredStaff&&!fixedSession?'Booking with '+clientTeamLabel+'.':'The business has assigned the team for this booking. No team selection is needed.'}</p>:<label>{config.pageContent?.staffLabel||"Choose a team member"}<select value={staff} disabled={busy} onChange={e=>{setStaff(e.target.value);resetTimes();guideToTimes.current=true;}}><option value="">Select a team member</option>{eligible.map((s:any)=><option translate="no" key={s.id} value={s.id}>{s.name} · {s.role}</option>)}</select></label>}</>}{!scheduledOnly&&!eligible.length&&!automaticTeam&&<p className="notice section-gap">Choose a scheduled session below. No team members are available for individual selection for this service combination.</p>}{scheduledSessions}{!fixedSession&&<PublicAvailabilityCalendar date={date} anchor={calendarAnchor} mode={calendarView} onMode={setCalendarView} onAnchor={setCalendarAnchor} onSelect={chooseCalendarTile} days={visibleCalendarDays} loading={scheduledOnly?sessionsLoading:calendarBusy} interactionDisabled={busy}/>}<label>{config.pageContent?.dateLabel||"Selected date"}<input type="date" min={today()} value={date} disabled={busy} onChange={e=>chooseCalendarDate(e.target.value)}/></label>{!scheduledOnly&&<><button className="outline full section-gap" disabled={busy||!staff} onClick={()=>availability()}><CalendarDays size={17}/>{busy?'Checking the calendar…':checked?'Refresh available times':'Check available times'}</button><div ref={timeOptions} tabIndex={-1} aria-label={times.length?"Choose an available time":"No available times. Choose another date or team member."} className="slot-grid">{Array.from(new Set(fixedSession?[sessionChoice.start]:[...times,...Object.keys(sessionAvailability).map(Number)])).sort((a,b)=>a-b).map(t=><button disabled={busy||!times.includes(t)||sessionAvailability[t]?.remaining===0} key={t} aria-pressed={time===t} className={time===t?'picked':''} onClick={()=>{setTime(t);key.current=crypto.randomUUID();setError('');setStep(3);}}><span className="sf-slot-time">{timeLabel(t)}</span>{sessionAvailability[t]&&<small className="sf-slot-count" style={{display:"block",fontWeight:700,color:sessionAvailability[t].remaining<=2?"#b42318":undefined}} aria-label={`${sessionAvailability[t].remaining} of ${sessionAvailability[t].capacity} spaces remaining`}>{sessionAvailability[t].remaining} {sessionAvailability[t].remaining===1?"seat":"seats"} left of {sessionAvailability[t].capacity}{sessionAvailability[t].remaining===0?" · Session is now full":sessionAvailability[t].remaining<=2?" · Almost full":""}</small>}</button>)}</div>{checked&&Object.keys(sessionAvailability).length>0&&<p className="sf-slot-availability-hint" role="status" style={{fontWeight:600,marginTop:12}}>Live session capacity is shown below each booking time. Seat counts update when availability is refreshed.</p>}{checked&&<div className="sf-booking-earliest-note" role="status"><Clock size={19} aria-hidden="true"/><div><strong>{firstAvailable!==null?'First available: '+timeLabel(firstAvailable)+' Eastern':'No open times for this selection'}</strong>{earliestStart!==null&&<p>{firstAvailable!==null&&firstAvailable>earliestStart?'The next '+(config.bookingInterval||15)+'-minute booking mark is '+timeLabel(earliestStart)+', but that earlier time is unavailable.':'Bookings may begin at '+timeLabel(earliestStart)+' — the next '+(config.bookingInterval||15)+'-minute mark.'}</p>}<small>No extra one-hour notice is required. Existing appointments, service duration, preparation time and opening hours still apply.</small></div></div>}{checked&&!times.length&&<p className="notice">No times are available on this date. Please try another day or team member.</p>}</>}<small>All times are Eastern. If this business requires approval, your seat is reserved only after the request is accepted.</small></>}
 {step===3&&<form id="public-confirm" onSubmit={confirmBooking}><h2>{config.pageContent?.bookingDetailsTitle||"Review your booking"}</h2><p className="muted">{config.pageContent?.bookingDetailsDescription||"Check the service, date and time, then enter your contact details."}</p><div className="booking-summary">{selectedUnavailable&&<p role="alert"><strong>{selectedFull?'Session is now full.':'This time is no longer available.'}</strong> Please choose another session. Booking and payment are unavailable. <button type="button" className="outline" onClick={()=>{setStep(2);setError('');}}>Choose another time</button></p>}<b>{services.map((s:any)=>s.name).join(' + ')}</b><p>{date} · {timeLabel(time!)} Eastern · {duration} minutes</p><p>{clientTeamLabel}</p><b>{renewalPending?'Awaiting membership renewal':money(price)}</b>{feeCents>0&&<p>Includes {money(feeCents/100)} processing fee on all payment methods.</p>}{renewalPending&&<p role="status">{renewalBookingMessage}</p>}{couponQuote?.coupon&&!membershipCovered&&!renewalPending&&<p>Coupon {couponQuote.coupon.code}: −{money(couponQuote.coupon.discountCents/100)} from {money(regularPrice)}</p>}{!renewalPending&&<p>{price===0?(carryoverCovered?'Covered by a carried membership credit. No payment due.':membershipCovered?'Covered by your membership. No payment due.':'No payment due after discount.'):requiresBookingApproval(services)?'Owner approval is required. After approval, pay through your email or verified membership lookup before attending.':'This service confirms immediately. Complete any payment due before attending; payment details will be emailed.'}</p>}</div>{!membershipCovered&&!renewalPending&&<fieldset><legend>Service discount</legend><label>Coupon code<input maxLength={40} value={couponCode} onChange={e=>{couponRequest.current++;setCouponCode(e.target.value.toUpperCase());setCouponQuote(null);setCouponError('');}} autoComplete="off"/></label><button type="button" className="outline" disabled={couponBusy||!couponCode.trim()} onClick={()=>void applyCoupon()}>{couponBusy?'Checking…':'Apply coupon'}</button>{couponError&&<p role="alert">{couponError}</p>}{couponQuote?.coupon&&<p role="status">{couponQuote.coupon.description||'Discount applied'} · Total {money(couponQuote.totalCents/100)}</p>}</fieldset>}<RegistrationFields config={config} form="booking" sessionId={time===null?null:sessionAvailability[time]?.id||null} serviceIds={selected} values={{memberNumber,dateOfBirth:bookingDob,firstName,lastName,email,phone}} answers={customAnswers}
 onValue={(id,value)=>{if(id==='memberNumber')updateMembershipId(value);else if(id==='dateOfBirth')updateBirthDate(value);else if(id==='firstName'){setFirstName(value);}else if(id==='lastName'){setLastName(value);}else if(id==='email')setEmail(value);else if(id==='phone')setPhone(value);}}
 onAnswer={(id,value)=>setCustomAnswers(v=>({...v,[id]:value}))}
 identityHelp={<><p><strong>Returning client?</strong> Enter your client ID to fill in your saved details.</p><p><strong>First booking?</strong> Leave the ID blank and complete the form below.</p>{memberNumber.trim()&&<><button type="button" className="outline" disabled={lookupBusy} onClick={()=>setLookupRevision(v=>v+1)}>Reload saved details</button><div aria-live="polite" role="status">{lookupBusy?'Loading your saved details…':lookupMessage||'Enter your client ID to load saved details.'}</div></>}</>}/>
 {needsWaiver&&config.waiver&&<ParticipationWaiver document={config.waiver} dob={bookingDob} participantName={[firstName,lastName].filter(Boolean).join(" ")} value={waiver} onChange={setWaiver} signed={waiverSigned} checking={waiverChecking} error={waiverError} onRetry={()=>setWaiverRetry(n=>n+1)}/>}
 <div className="honeypot" aria-hidden="true"><label>Leave blank<input tabIndex={-1} autoComplete="off" value={website} onChange={e=>setWebsite(e.target.value)}/></label></div><label className="consent"><input type="checkbox" required checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I confirm these appointment details and agree to the policy: {config.policy}</span></label><p className="muted">Your details will be shared with this business to manage your appointment. After a successful booking, only your name is saved on this device for faster future bookings; email, phone and other answers are never stored by this feature. This does not sign you up for marketing.</p></form>}
 </div>{step<3&&<p className="sf-booking-next-hint" role="status">{!selected.length?'Select at least one service to continue.':step===1?'Add more services or continue to choose a time.':!staff?'Choose a team member or a scheduled session.':time===null?'Select an available time to continue.':selectedUnavailable?'This time is no longer available. Please choose another.':'Selected: '+date+' · '+timeLabel(time!)+' Eastern'}</p>}<div className="modal-footer sf-client-next-actions" style={{flexWrap:'wrap'}}><div>
  <b>{renewalPending?'Awaiting membership renewal':money(price)}</b>
  {step===1&&feeCents>0&&<small>{money(regularPrice)} + {money(feeCents/100)} processing fee</small>}
  <small>{duration} minutes</small>
 </div><div className="button-row" style={{flexWrap:'wrap',justifyContent:'flex-end'}}>{step>1&&<button disabled={busy} className="outline" onClick={()=>{setStep(step-1);setError('');}}><ChevronLeft size={16}/>Back</button>}{step<3?<button className="primary" disabled={busy||!selected.length||(price>0&&!paymentOptions.online&&!paymentOptions.onsite)||(step===2&&(time===null||selectedUnavailable))} onClick={()=>{setStep(step+1);setError('');}}>{config.pageContent?.bookingContinue||(step===1?"Continue to available times":"Continue to your details")}</button>:<><ServiceBookingActions price={renewalPending?0:price} options={paymentOptions} disabled={renewalPending||busy||!accepted||selectedUnavailable||waiverBlocked} busy={busy} confirmLabel={config.pageContent?.bookingConfirm||'Request booking'}/></>}</div></div>{step===3&&!renewalPending&&price>0&&<p className="muted" role="status">{!paymentOptions.online&&!paymentOptions.onsite?'These services have different payment requirements. Book them separately.':requiresBookingApproval(services)?'Submit your booking request with your payment choice. Payment is available after the business approves; nothing is charged now.':paymentOptions.online?paymentOptions.onsite?'Make payment saves your booking and opens secure checkout when online payments are configured. Pay on site leaves payment due at the business.':'Make payment saves your booking and opens secure checkout when online payments are configured.':'Pay on site saves your booking with payment due at the business. No online charge is made.'}</p>}{step===3&&error&&<div ref={errorContent} tabIndex={-1} className="alert sf-booking-submit-feedback" role="alert">{error}</div>}</>}
 </section></main><footer className="public-footer"><span translate="no">{config.name}</span> · Appointment booking<PoweredBySelahFlow/></footer><BusinessAssistant slug={config.slug} name={config.name}/></div>;
}
