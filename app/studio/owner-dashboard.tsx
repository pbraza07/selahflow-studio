'use client';
import {processingFeeQuote,processingFeeRate} from '../../server/processing-fee.mjs';
import ExcelDownload from '../components/excel-download';
import {downloadExcel} from '../../lib/download-excel';
import ItemEditor from '../components/item-editor';
import {ownerBookingQuote} from '../../server/owner-booking-quote.mjs';
import OwnerKiosk from '../components/owner-kiosk';
import OwnerProducts from '../components/owner-products';
import OwnerDayCalendar from '../components/owner-day-calendar';
import type {DeleteOwnerBooking} from '../components/owner-booking-status';
import OwnerBookingClientFields,{emptyOwnerBookingClient} from '../components/owner-booking-client-fields';
import useDialogFocus from '../hooks/use-dialog-focus';
import {financialDateInRange} from '../../server/financial-pipeline.mjs';
import SessionEditorDialog from '../components/session-editor-dialog';
import TeamCalendar,{TeamCalendarDialog} from '../components/team-calendar';
import OwnerTeamSettings from '../components/owner-team-settings';
import BusinessAssistant from '../components/business-assistant';
import {ownerCalendarSessions,removeBookableSession} from '../../server/remove-bookable-session.mjs';
import OwnerTeamTracking from '../components/owner-team-tracking';
import {unpaidAppointmentForecast} from '../../server/report-activity.mjs';
import RegistrationFields from '../components/registration-fields';
import {APP_VERSION} from '../../lib/app-version';
import {easternClock,selectedSession as findBookingSession} from '../../server/session-scheduling.mjs';
import OwnerMembershipRequests from '../components/owner-membership-requests';
import WhatsAppShare from '../components/whatsapp-share';
import OwnerOnsitePayment from '../components/owner-onsite-payment';
import AttendanceActions from '../components/attendance-actions';
import SortableTable from '../components/sortable-table';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {filteredWorkspaceGroups,workspaceDescriptions,workspaceLabels,hasUnsavedWorkspaceChanges,workspaceDestinations,activeWorkspaceSection} from '../../server/workspace-navigation.mjs';
import dynamic from 'next/dynamic';
// Section-specific client bundles load on first visit to each workspace tab.
// These components are not rendered on the default Overview view.
const sectionLoading=()=> <div className="sf-section-loading" role="status">Loading this section…</div>;
const OwnerGuide=dynamic(()=>import('../components/owner-guide'),{loading:sectionLoading});
const OwnerWaivers=dynamic(()=>import('../components/owner-waivers'),{loading:sectionLoading});
const OwnerImportantUrls=dynamic(()=>import('../components/owner-important-urls'),{loading:sectionLoading});
const OwnerReports=dynamic(()=>import('../components/owner-reports'),{loading:sectionLoading});
const OwnerPaymentSetup=dynamic(()=>import('../components/owner-payment-setup'),{loading:sectionLoading});
const OwnerCoupons=dynamic(()=>import('../components/owner-coupons'));
const OwnerMemberships=dynamic(()=>import('../components/owner-memberships'),{loading:sectionLoading});
const OwnerHistory=dynamic(()=>import('../components/owner-history'),{loading:sectionLoading});
const OwnerClientDirectory=dynamic(()=>import('../components/owner-client-directory'),{loading:sectionLoading});
const OwnerBranding=dynamic(()=>import('../components/owner-branding'),{loading:sectionLoading});
const PasswordChange=dynamic(()=>import('../components/owner-password'),{loading:sectionLoading});
const RegistrationQuestionSettings=dynamic(()=>import('../components/registration-question-settings'),{loading:sectionLoading});
const BookingBlockoutSettings=dynamic(()=>import('../components/booking-blockout-settings'),{loading:sectionLoading});
const AddressAutocomplete=dynamic(()=>import('../components/address-autocomplete'),{loading:sectionLoading});
const OwnerExtraTeamSeatRequest=dynamic(()=>import('../components/owner-extra-team-seat-request'),{loading:sectionLoading});
const OwnerReviewInvite=dynamic(()=>import('../components/owner-review-invite'),{loading:sectionLoading});
const NotificationProviderStatus=dynamic(()=>import('../components/notification-provider-status'),{loading:sectionLoading});
const DevicePushControls=dynamic(()=>import('../components/device-push-controls'),{loading:sectionLoading});

import {Shapes,LayoutDashboard,CalendarDays,Users,ShoppingBag,Sparkles,Settings,Plus,ChevronLeft,ChevronRight,Search,ArrowUpRight,Clock,Check, X,MessageCircle,Send,CheckCircle2,BarChart3,ExternalLink,Download,Menu,CreditCard,Store,ClipboardList} from 'lucide-react';
import {defaultSettings,today,timeLabel} from '../../lib/defaults';
import MembershipBadge from '../components/membership-badge';
import {googleMapsDirections,displayBusinessAddress} from '../../lib/maps';
import OwnerTermTracker from '../components/owner-term-tracker';
import OwnerBookingApprovals from '../components/owner-booking-approvals';
import OwnerCancellationRequests from '../components/owner-cancellation-requests';
import OwnerNotificationBell from '../components/owner-notification-bell';
import OwnerDeviceNotifications from '../components/owner-device-notifications';
import {durationLabel,isTermUnit,normalizedDuration,DURATION_UNITS} from '../../lib/service-terms';
import {US_STATES,canonicalState} from '../../lib/business-options';
import type {CSSProperties} from 'react';
import {themeStyles} from '../../server/themes.mjs';
import {businessServiceTypes} from '../../server/booking-approval-display.mjs';
import {recurrenceCount,firstSeriesOccurrence} from '../../server/session-recurrence.mjs';
import {businessPath} from '../../server/route-slugs.mjs';
import {sessionRosterForOwner} from '../../server/session-roster.mjs';
import OwnerCommunications from '../components/owner-communications';
type Any=any;
const cash=(n:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:2}).format(n);
const nav=[['Overview',LayoutDashboard],['Calendar',CalendarDays],['Clients',Users],['History',ClipboardList],['Services',Shapes],['Memberships',CreditCard],['Checkout',ShoppingBag],['Reports',BarChart3],['Receptionist',Sparkles],['Branding',Store],['Security',Settings],['Settings',Settings],['Guide',ClipboardList]] as const;
const SETTINGS_AREAS=[
 {id:'business',title:'Business profile',description:'Name, address, contact details and opening hours.',icon:Store},
 {id:'catalog',title:'Service catalog',description:'Services, pricing, duration and capacity.',icon:Shapes},
 {id:'sessions',title:'Bookable sessions',description:'Session times, assigned staff and spaces available.',icon:Clock},
 {id:'availability',title:'Booking rules',description:'Booking intervals, preparation buffer, policies and tax.',icon:CalendarDays},
 {id:'questions',title:'Questions',description:'Manage all standard and custom questions, requirements and notification display here.',icon:ClipboardList},
 {id:'team',title:'Team members',description:'Staff profiles, services and contact preferences.',icon:Users},
 {id:'team-access',title:'Team percentages, logins & fees',description:'Manage team access, workspace fees, service percentages and transaction balances.',icon:Users},
 {id:'payments',title:'Payment setup',description:'Choose Stripe or Helcim, compare fees and manage payment connections.',icon:CreditCard},
 {id:'notifications',title:'Notifications',description:'Approval requests and business-specific delivery settings.',icon:MessageCircle},
 {id:'communications',title:'Client communications',description:'Sync client contacts and send customized business-branded emails.',icon:MessageCircle},
 {id:'urls',title:'Important URLs',description:'Open and copy your business, booking, owner and team links.',icon:ExternalLink},
] as const;
function CalendarMembershipCredit({visit,onSaved}:{visit:Any;onSaved:(message:string)=>Promise<void>}){
 const [number,setNumber]=useState(String(visit.memberNumber||'')),[plans,setPlans]=useState<{id:string;name:string}[]>([]),[plan,setPlan]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const saving=useRef(false);
 async function apply(){
  if(saving.current||!number.trim())return;
  if(!window.confirm('Use one current membership session from '+number.trim().toUpperCase()+' for '+visit.name+' on '+visit.date+'?'))return;
  saving.current=true;setBusy(true);setError('');
  try{
   const response=await fetch('/api/studio/memberships',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'applyCalendarCredit',memberNumber:number,id:plan,appointmentId:visit.id,attendance:'Checked in',reason:'Owner recorded past attendance from Schedule'})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Unable to apply membership credit.');
   if(result.plans){setPlans(result.plans);return;}
   window.dispatchEvent(new Event('selahflow:memberships-updated'));
   await onSaved(result.alreadyDeducted?'This appointment already used one membership session.':'One session deducted. '+result.remaining+' remaining.');
  }catch(e){setError((e as Error).message);}finally{saving.current=false;setBusy(false);}
 }
 return <section><h3>Past session membership credit</h3><label>Member ID<input value={number} disabled={busy} onChange={e=>{setNumber(e.target.value.toUpperCase());setPlans([]);setPlan('');}}/></label>
 {plans.length>0&&<label>Membership or package<select value={plan} onChange={e=>setPlan(e.target.value)}><option value="">Choose a plan</option>{plans.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>}
 <button type="button" className="outline" disabled={busy||!number.trim()||(plans.length>0&&!plan)} onClick={()=>void apply()}>{busy?'Saving…':'Deduct one session'}</button>{error&&<p role="alert">{error}</p>}</section>;
}
export default function OwnerDashboard({businessSlug,isPlatformAdmin=false,supportBusinessName}:{businessSlug:string;isPlatformAdmin?:boolean;supportBusinessName?:string}){
const [productCount,setProductCount]=useState(0);
const [newCatalogItem,setNewCatalogItem]=useState<string|null>(null);
async function saveItemSettings(){let failure='';const result=await action({action:'settings',config},message=>{failure=message;});if(!result)throw Error(failure||'Settings could not be saved.');await refresh(true);setToast('Business settings saved.');return true;}
const [calendarAction,setCalendarAction]=useState<{date:string;staff?:string;start?:number}|null>(null);
const [publicSlug,setPublicSlug]=useState(businessSlug);
const [reportBusinessName,setReportBusinessName]=useState('');
const [cashBookingId,setCashBookingId]=useState(''),[cashClientId,setCashClientId]=useState('');
const [teamLimit,setTeamLimit]=useState(1),[currentPlan,setCurrentPlan]=useState('free'),[planBenefits,setPlanBenefits]=useState<Any|null>(null),[brandPrimary,setBrandPrimary]=useState('#123F3A'),[brandBackground,setBrandBackground]=useState('#F7F4EC'),[hasLogo,setHasLogo]=useState(false),[savedTheme,setSavedTheme]=useState<any>(null);
const [rescheduling,setRescheduling]=useState<Any|null>(null),[rescheduleError,setRescheduleError]=useState(''),[rescheduleBusy,setRescheduleBusy]=useState(false);
const [rosterSelection,setRosterSelection]=useState<{id:string;date:string}|null>(null);
const [ownerAnswers,setOwnerAnswers]=useState<Record<string,string|boolean>>({}),[rosterAnswers,setRosterAnswers]=useState<Record<string,string|boolean>>({});
const [overviewAll,setOverviewAll]=useState(false);
const [appointmentDetail,setAppointmentDetail]=useState<Any|null>(null);
const [scheduleRequests,setScheduleRequests]=useState<Any[]>([]);
const [scheduleDeleteError,setScheduleDeleteError]=useState('');
const [rosterOverrideReason,setRosterOverrideReason]=useState('');
const [rosterError,setRosterError]=useState(''),[rosterUseCredit,setRosterUseCredit]=useState(true);
const rosterBookingKey=useRef('');
const [rosterCoupon,setRosterCoupon]=useState('');
const [rosterWeekly,setRosterWeekly]=useState(false);
const [rosterWaiverEmail,setRosterWaiverEmail]=useState<boolean|null>(null);
const [rosterClient,setRosterClient]=useState({...emptyOwnerBookingClient}),[rosterLookup,setRosterLookup]=useState('');
const [rosterAddOpen,setRosterAddOpen]=useState(false);
const [appointmentListOpen,setAppointmentListOpen]=useState(false);

const [view,setViewState]=useState('Overview'),[config,setConfig]=useState<Any>(defaultSettings),[appointments,setAppointments]=useState<Any[]>([]),[events,setEvents]=useState<Any[]>([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[toast,setToast]=useState(''),[date,setDate]=useState(today()),[staffFilter,setStaffFilter]=useState('all'),[search,setSearch]=useState(''),[modal,setModal]=useState(false),[portal,setPortal]=useState(false),[step,setStep]=useState(1),[selected,setSelected]=useState<string[]>([]),[provider,setProvider]=useState(''),[slots,setSlots]=useState<number[]>([]),[ownerEarliestStart,setOwnerEarliestStart]=useState<number|null>(null),[ownerFirstAvailable,setOwnerFirstAvailable]=useState<number|null>(null),[slot,setSlot]=useState<number|null>(null),[busy,setBusy]=useState(false),[booked,setBooked]=useState(''),[bookedMembershipUsage,setBookedMembershipUsage]=useState<Any>(null),[cart,setCart]=useState<Any[]>([]),[category,setCategory]=useState('All'),[chat,setChat]=useState(false),[mobile,setMobile]=useState(false),[range,setRange]=useState('Today'),[settingsTab,setSettingsTab]=useState<(typeof SETTINGS_AREAS)[number]['id']>('business'),[calendarMode,setCalendarMode]=useState<'day'|'week'|'month'>('week');
const weekStart=new Date(date+'T12:00:00');
weekStart.setDate(weekStart.getDate()-weekStart.getDay());
const [workspaceSearch,setWorkspaceSearch]=useState('');
const [settingsError,setSettingsError]=useState('');
useDialogFocus(modal?'sf-owner-booking-dialog':null,()=>setModal(false));
useDialogFocus(appointmentDetail?'sf-owner-appointment-dialog':null,()=>setAppointmentDetail(null));
useDialogFocus(rosterSelection?'sf-owner-roster-dialog':null,()=>setRosterSelection(null));
// Stripe-hosted onboarding returns to the same business's payment settings.
useEffect(()=>{if(new URLSearchParams(window.location.search).has('googleBusiness'))setViewState('Branding');const status=new URLSearchParams(window.location.search).get('stripe');if(status==='connected'||status==='retry'){setViewState('Settings');setSettingsTab('payments');}},[]);
useEffect(()=>{const q=new URLSearchParams(window.location.search),section=q.get('section'),area=q.get('settings');if(q.has('stripe')||q.has('googleBusiness'))return;if(section&&Object.hasOwn(workspaceDestinations,section)){setViewState(workspaceDestinations[section].view);setSettingsTab(workspaceDestinations[section].area as typeof settingsTab);}else if(section&&nav.some(([name])=>name===section))setViewState(section);if(section==='Settings'&&SETTINGS_AREAS.some(a=>a.id===area))setSettingsTab(area as (typeof SETTINGS_AREAS)[number]['id']);},[]);
const [savedConfig,setSavedConfig]=useState(()=>JSON.stringify(defaultSettings));
const [reportDates,setReportDates]=useState({from:today(),to:today()});
const configDirty=useMemo(()=>hasUnsavedWorkspaceChanges(view,config,savedConfig),[view,config,savedConfig]);
const draftGuard=useRef(false);draftGuard.current=configDirty;
const menuButton=useRef<HTMLButtonElement>(null),sidebar=useRef<HTMLElement>(null);
function setView(next:string){
 if(next===view)return true;
 if(configDirty&&next!=='Settings'&&next!=='Branding'){
  if(!window.confirm('Discard your unsaved page or business settings changes?'))return false;
  draftGuard.current=false;setConfig(JSON.parse(savedConfig));
 }
 setViewState(next);return true;
}
// A device notification opens the relevant workspace without discarding an unsaved draft.
const openNotificationDestination=useRef((hash:string)=>{}),notificationScroll=useRef<ReturnType<typeof setTimeout>|null>(null);
openNotificationDestination.current=(hash:string)=>{
 const next=hash==='#reports'?'Reports':hash==='#booking-notifications'?'Overview':null;
 if(!next||!setView(next))return;
 setMobile(false);
 if(notificationScroll.current)clearTimeout(notificationScroll.current);
 if(next==='Overview')notificationScroll.current=setTimeout(()=>document.getElementById('owner-request-inbox')?.scrollIntoView({behavior:'smooth'}),80);
};
useEffect(()=>{
 const follow=()=>openNotificationDestination.current(window.location.hash);
 follow();window.addEventListener('hashchange',follow);
 return()=>{window.removeEventListener('hashchange',follow);if(notificationScroll.current)clearTimeout(notificationScroll.current);};
},[]);
useEffect(()=>{
 if(!configDirty)return;
 const warn=(event:BeforeUnloadEvent)=>{event.preventDefault();event.returnValue='';};
 const leave=(event:MouseEvent)=>{const link=(event.target as Element)?.closest?.('a');if(!link||link.target==='_blank'||event.defaultPrevented||event.metaKey||event.ctrlKey)return;if(!window.confirm('Leave this page and discard your unsaved changes?')){event.preventDefault();event.stopPropagation();}};
 window.addEventListener('beforeunload',warn);document.addEventListener('click',leave,true);
 return()=>{window.removeEventListener('beforeunload',warn);document.removeEventListener('click',leave,true);};
},[configDirty]);
useEffect(()=>{
 if(!mobile)return;
 const previous=document.body.style.overflow;document.body.style.overflow='hidden';
 sidebar.current?.querySelector<HTMLButtonElement>('button')?.focus();
 const keyboard=(event:KeyboardEvent)=>{
  if(event.key==='Escape'){setMobile(false);return;}
  if(event.key==='Tab'){
   const items=Array.from(sidebar.current?.querySelectorAll<HTMLElement>('a[href],button:not([disabled]),input,summary')||[]).filter(el=>el.getClientRects().length);
   const first=items[0],last=items[items.length-1];
   if(event.shiftKey&&document.activeElement===first){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
 };
 const desktop=window.matchMedia('(min-width:901px)');const close=()=>{if(desktop.matches)setMobile(false);};desktop.addEventListener('change',close);
 document.addEventListener('keydown',keyboard);
 return()=>{document.body.style.overflow=previous;document.removeEventListener('keydown',keyboard);desktop.removeEventListener('change',close);menuButton.current?.focus();};
},[mobile]);
async function refresh(forceConfig=false){try{const r=await fetch('/api/studio');const d=await r.json() as Any;if(r.status===401){window.location.assign('/login');return;}if(!r.ok)throw Error(d.error);if(forceConfig||!draftGuard.current){setConfig(d.config);setSavedConfig(JSON.stringify(d.config));}setReportBusinessName(d.reportBusinessName||d.config.name);setAppointments(d.appointments.map((booking:Any)=>booking.clientProfileDeleted?{...booking,...booking.calendarClientDetails}:booking));setScheduleRequests(d.scheduleRequests||[]);setEvents(d.events);setError('');}catch(e){setError((e as Error).message);}finally{setLoading(false);}}
const refreshTeamAllowance=useCallback(async()=>{try{
 const r=await fetch('/api/business',{cache:'no-store'}),d=await r.json();
 if(r.ok&&d.business){setTeamLimit(d.business.teamLimit??1);setCurrentPlan(d.business.planBenefits?.code||'free');setPlanBenefits(d.business.planBenefits||null);}
 }catch{}},[]);
useEffect(()=>{refresh();fetch('/api/business',{cache:'no-store'}).then(r=>r.json()).then(d=>(setPublicSlug(d.business?.slug||businessSlug),setTeamLimit(d.business?.teamLimit??1),setCurrentPlan(d.business?.planBenefits?.code||'free'),setPlanBenefits(d.business?.planBenefits||null),setBrandPrimary(d.business?.brand_primary||'#123F3A'),setBrandBackground(d.business?.brand_background||'#F7F4EC'),setHasLogo(!!d.business?.has_logo),setSavedTheme(d.business?.theme||null))).catch(()=>{});},[]);useEffect(()=>{const onSaved=()=>{fetch('/api/business',{cache:'no-store'}).then(r=>r.json()).then(d=>{if(d.business){setSavedTheme(d.business.theme||null);setBrandPrimary(d.business.brand_primary||'#123F3A');setBrandBackground(d.business.brand_background||'#F7F4EC');setConfig((c:Any)=>({...c,theme:d.business.theme||null}));setSavedConfig(previous=>JSON.stringify({...JSON.parse(previous),theme:d.business.theme||null}));}}).catch(()=>{});};window.addEventListener('selahflow:theme-updated',onSaved);return()=>window.removeEventListener('selahflow:theme-updated',onSaved);},[]);useEffect(()=>{
 if(view==='Settings')return;
 if(view==='Branding')return;
 // Background tabs do not need full business/revenue refreshes. Resume once
 // visible so existing 30-second foreground freshness is retained.
 let wasHidden=document.visibilityState==='hidden';
 const tick=()=>{if(document.visibilityState==='visible')void refresh();};
 const resume=()=>{
  if(document.visibilityState==='hidden'){wasHidden=true;return;}
  if(wasHidden){wasHidden=false;void refresh();}
 };
 const timer=window.setInterval(tick,30000);
 document.addEventListener('visibilitychange',resume);
 return()=>{window.clearInterval(timer);document.removeEventListener('visibilitychange',resume);};
},[view]);useEffect(()=>{const listener=()=>refresh();window.addEventListener('selahflow:booking-reviewed',listener);window.addEventListener('selahflow:memberships-updated',listener);return()=>{window.removeEventListener('selahflow:booking-reviewed',listener);window.removeEventListener('selahflow:memberships-updated',listener);};},[]);useEffect(()=>{if(toast){const t=setTimeout(()=>setToast(''),4500);return()=>clearTimeout(t);}},[toast]);
async function action(data:Any,onError?:(message:string)=>void){setBusy(true);try{const r=await fetch('/api/studio',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...data,key:data.key||crypto.randomUUID()})});const d=await r.json() as Any;if(r.status===401){window.location.assign('/login');return;}if(!r.ok)throw Error(d.error);return d;}catch(e){setToast((e as Error).message);onError?.((e as Error).message);return null;}finally{setBusy(false);}}
const slotRequest=useRef(0);
const active=appointments.filter(a=>a.status!=='Cancelled'&&a.status!=='No-show');
const display=appointments;
const scheduleBookings=[...appointments,...scheduleRequests];
const scheduleById=new Map(scheduleBookings.map(booking=>[booking.id,booking]));
const day=display.filter(a=>(a.date===date||(view==='Overview'&&overviewAll))&&(staffFilter==='all'||a.staff===staffFilter));
const businessTypes=businessServiceTypes(config.services||[]);
const serviceAccent=(name:string)=>{const service=(config.services||[]).find((v:Any)=>v.name===name);return businessTypes.find((v:{name:string;color:string})=>v.name===service?.category?.trim())?.color;};
const recurrenceEndDefault=(starting:string)=>{const d=new Date(starting+'T12:00:00Z');if(Number.isNaN(d.getTime()))return starting;d.setUTCDate(d.getUTCDate()+84);return d.toISOString().slice(0,10);};
const recurrenceMaxDate=(start:string)=>{const d=new Date(start+'T12:00:00Z');if(Number.isNaN(d.getTime()))return start;d.setUTCDate(d.getUTCDate()+3653);return d.toISOString().slice(0,10);};
const safeOccurrenceCount=(session:Any)=>{try{return recurrenceCount(session);}catch{return 0;}};
const [newSessionId,setNewSessionId]=useState<string|null>(null);
const [bookedWaiverPending,setBookedWaiverPending]=useState(false);
const [applyOwnerMembership,setApplyOwnerMembership]=useState(true),[bookedCovered,setBookedCovered]=useState(false);
const [ownerClient,setOwnerClient]=useState({...emptyOwnerBookingClient}),[ownerClientLookup,setOwnerClientLookup]=useState('');
const ownerBookingKey=useRef('');
const [savedBookingPrice,setSavedBookingPrice]=useState<number|null>(null);
const [pastBooking,setPastBooking]=useState(false),[pastBookingReason,setPastBookingReason]=useState('');
function createSession(past=false){
 const id=crypto.randomUUID(),clock=easternClock();
 const initialDate=past?(date<clock.date?date:new Date(Date.parse(clock.date+'T12:00:00Z')-86400000).toISOString().slice(0,10)):date;
 setConfig((c:Any)=>({...c,bookableSessions:[...(c.bookableSessions||[]),{id,date:initialDate,service:c.staff[0]?.services[0]||c.services[0]?.id||'',staff:c.staff[0]?.id||'',start:Math.max(0,(c.open||9)*60),capacity:10,membershipCreditAllowed:true,onlyScheduledTime:true,autoAssignStaff:true,defaultTeamIds:[]}]}));
 setNewSessionId(id);
}
const updateSession=(id:string,update:Any)=>setConfig((c:Any)=>({...c,bookableSessions:(c.bookableSessions||[]).map((item:Any)=>item.id===id?{...item,...update}:item)}));
const removeSession=(id:string)=>{if(window.confirm('Remove this bookable session from future scheduling? Past dates and their client rosters stay on the calendar. Existing customer bookings, pending requests, payments and history will be retained. Save business settings to finish removal.'))setConfig((c:Any)=>removeBookableSession(c,id));};
const sessionBookings=(id:string)=>appointments.filter((a:Any)=>a.sessionId===id&&!['Cancelled','No-show'].includes(a.status)).length;
async function toggleSessionFull(full:boolean){
 if(!selectedRosterSession)return;
 const result=await action({action:'session_full',sessionId:selectedRosterSession.id,date:selectedRosterSession.date,full});
 if(result?.ok){
  setConfig((c:Any)=>({...c,fullSessionIds:result.fullSessionIds}));
  setSavedConfig(previous=>JSON.stringify({...JSON.parse(previous),fullSessionIds:result.fullSessionIds}));
  setRosterAddOpen(false);
  setToast(full?'Session marked full. New bookings are blocked.':'Session reopened. Available seats can be booked.');
 }
}
async function addRosterCustomer(){
 setRosterError('');
 if(!selectedRosterSession||!selectedSessionRoster||selectedSessionRoster.remaining<=0){setRosterError('No seats are available.');return;}
 if(!rosterService){setRosterError('Session service not found.');return;}
 const result=await action({
  action:'book',key:rosterBookingKey.current,weeklyOverride:rosterWeekly,sessionId:rosterIsPast?selectedRosterSession.id:undefined,
  memberNumber:rosterClient.memberNumber,dateOfBirth:rosterClient.dateOfBirth,
  rosterWaiverEmail:rosterService.requiresWaiver===true?(rosterWaiverEmail??rosterIsPast):undefined,
  applyPastMembership:rosterIsPast&&rosterUseCredit&&rosterCredit.covered,
  couponCode:rosterCoupon,pastSessionOverride:rosterIsPast,
  overrideReason:rosterOverrideReason.trim()||'Owner recorded a past session from Schedule',
  date:selectedRosterSession.date,staff:selectedRosterSession.staff,start:selectedRosterSession.start,
  services:[rosterService.id],expectedPrice:rosterService.price,expectedDuration:rosterService.duration,
  name:rosterClient.name.trim(),email:rosterClient.email.trim(),phone:rosterClient.phone.trim(),
  customAnswers:rosterAnswers,channel:'Front desk'
 },setRosterError);
 if(result?.ok){
  resetRosterAdd();
  await refresh();
  const message=result.membershipUsage?'Customer checked in and one membership session used.':'Customer added to this session.';
  setToast(message+(result.waiverFollowup?.status==='pending'?' Waiver signing email queued.':''));
 }
}
async function removeRosterCustomer(client:Any){
 if(!window.confirm('Remove '+client.name+' from this session? Their booking will be cancelled and the seat released.'))return;
 const result=await action({action:'status',id:client.bookingId,status:'Cancelled'});
 if(result?.ok){await refresh();setToast('Customer removed and seat released.');}
}
function resetRosterAdd(){
 setRosterWeekly(false);setRosterWaiverEmail(null);setRosterClient({...emptyOwnerBookingClient});setRosterLookup('');
 setRosterUseCredit(true);setRosterCoupon('');setRosterOverrideReason('');
 setRosterError('');setRosterAnswers({});setRosterAddOpen(false);
 rosterBookingKey.current=crypto.randomUUID();
}
function openSessionRoster(session:Any){setScheduleDeleteError('');resetRosterAdd();setRosterSelection({id:session.id,date:session.date});}
const selectedRosterSession=rosterSelection?ownerCalendarSessions(config,rosterSelection.date,undefined)
 .find((session:Any)=>session.id===rosterSelection.id):null;
const selectedSessionRoster=selectedRosterSession?sessionRosterForOwner(selectedRosterSession,scheduleBookings):null;
const rosterService=config.services.find((service:Any)=>service.id===selectedRosterSession?.service);
const rosterClock=easternClock();
const rosterIsPast=!!selectedRosterSession&&(selectedRosterSession.date<rosterClock.date||selectedRosterSession.date===rosterClock.date&&selectedRosterSession.start+Number(rosterService?.duration||0)<=rosterClock.minutes);
const rosterCredit=ownerBookingQuote({services:config.services.filter((service:Any)=>service.id===selectedRosterSession?.service),session:selectedRosterSession,date:selectedRosterSession?.date||'',past:true,membership:rosterClient.membership,loaded:rosterLookup==='loaded'});
useEffect(()=>{
 if(!rosterSelection)return;
 const dismiss=(e:KeyboardEvent)=>{if(e.key==='Escape')setRosterSelection(null);};
 window.addEventListener('keydown',dismiss);
 return ()=>window.removeEventListener('keydown',dismiss);
},[rosterSelection]);
function openSessionReschedule(occurrence:Any,fromCalendar=false){
 setRescheduleError('');
 setRescheduling({sessionId:occurrence.id,seriesId:occurrence.seriesId||occurrence.id,
  sourceDate:occurrence.date,expectedStart:occurrence.start,expectedStaff:occurrence.staff,
  expectedService:occurrence.service,date:occurrence.date,start:occurrence.start,
  staff:occurrence.staff,service:occurrence.service,
  expectedCapacity:occurrence.capacity,capacity:occurrence.capacity,capacityEdited:false});
 // Schedule changes stay separate from unsaved setup fields.
}
useEffect(()=>{
 if(!rescheduling)return;
 const previous=document.activeElement as HTMLElement|null,dialog=document.getElementById('sf-reschedule-dialog');
 const scroll=document.body.style.overflow;document.body.style.overflow='hidden';dialog?.focus();
 const keyboard=(event:KeyboardEvent)=>{
  if(event.key==='Escape'&&!rescheduleBusy){event.preventDefault();setRescheduling(null);}
  if(event.key==='Tab'){
   const items=Array.from(dialog?.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled])')||[]).filter(el=>el.getClientRects().length);
   const first=items[0],last=items[items.length-1];
   if(event.shiftKey&&(document.activeElement===first||document.activeElement===dialog)){event.preventDefault();last?.focus();}
   else if(!event.shiftKey&&document.activeElement===last){event.preventDefault();first?.focus();}
  }
 };
 document.addEventListener('keydown',keyboard);
 return()=>{document.body.style.overflow=scroll;document.removeEventListener('keydown',keyboard);previous?.focus();};
},[!!rescheduling,rescheduleBusy]);
async function saveSessionReschedule(){
 if(!rescheduling||rescheduleBusy)return;
 const destinationService=config.services.find((item:Any)=>item.id===rescheduling.service);
 const destinationStaff=config.staff.find((item:Any)=>item.id===rescheduling.staff);
 if(!destinationService||!destinationStaff||!destinationStaff.services.includes(rescheduling.service)){
  setRescheduleError('Choose a valid service and team member.');return;
 }
 const count=sessionBookings(rescheduling.sessionId);
 const capacity=rescheduling.capacityEdited?rescheduling.capacity:rescheduling.expectedCapacity;
 if(capacity<count){
  setRescheduleError('There are '+count+' confirmed customers. Session capacity must be at least '+count+'.');return;
 }
 const message='Reschedule this session to '+rescheduling.date+' at '+timeLabel(rescheduling.start)+
  ' Eastern with '+destinationStaff.name+' for '+destinationService.name+'?\n\n'+
  count+' confirmed customer(s) will keep their booking IDs and original customer answers. Pending requests will move too. Payments are not modified.\n\n'+
  (rescheduling.capacityEdited?'Capacity will be '+capacity+' seats.':'All '+rescheduling.expectedCapacity+' total seats and remaining availability will stay exactly the same.')+'\n\nSave other business settings first; this change takes effect immediately.';
 if(!window.confirm(message))return;
 setRescheduleBusy(true);setRescheduleError('');
 try{
  const response=await fetch('/api/studio/sessions/reschedule',{
   method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify(rescheduling),cache:'no-store'
  });
  const result=await response.json();
  if(!response.ok)throw Error(result.error||'Unable to move this session.');
  await refresh();
  setRescheduling(null);
  setDate(rescheduling.date);
  setToast('Session transferred · '+result.seatsAfter?.remaining+'/'+result.seatsAfter?.capacity+' slots left · '+result.confirmedCustomersRetained+' confirmed customer(s) retained · '+
   result.pendingRequestsRetained+' pending request(s) retained. Notify customers of their new schedule.');
  window.dispatchEvent(new Event('selahflow:booking-reviewed'));
 }catch(error){setRescheduleError((error as Error).message);}
 finally{setRescheduleBusy(false);}
}
const sessionsOn=(d:string,staffId?:string)=>ownerCalendarSessions(config,d,staffId).filter((session:Any)=>session.archived||config.services.some((v:Any)=>v.id===session.service));
const sessionLeft=(session:Any)=>(session.manuallyFull===true||(config.fullSessionIds||[]).includes(session.id))?0:Math.max(0,session.capacity-sessionBookings(session.id));
const sessionLabel=(session:Any)=>{const service=config.services.find((v:Any)=>v.id===session.service);return (session.serviceName||service?.name||'Session')+' · '+sessionLeft(session)+'/'+session.capacity+' slots left'+(session.manuallyFull?' · Session full':'');};
const studioDate=(d:string)=>d.includes('T')?new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(d)):d;
const inRange=(raw:string)=>financialDateInRange(raw,range,today(),reportDates);
const sales=events.filter(e=>e.kind==='cash_sale'&&inRange(e.created));const membershipPayments=events.filter(e=>e.kind==='membership_payment'&&inRange(e.created));const revenue=sales.reduce((n,e)=>n+Number(e.total||0),0)+membershipPayments.reduce((n,e)=>n+Number(e.total||0),0);const paidTransactions=[...sales,...membershipPayments].sort((a,b)=>Date.parse(b.created)-Date.parse(a.created));const reportAppointments=appointments.filter(a=>inRange(a.date));
const appointmentEstimate=(a:Any)=>{
 const dataPrice=Number(a.price);
 if(Number.isFinite(dataPrice)&&dataPrice>=0&&a.price!==null&&a.price!==undefined&&a.price!=='')return dataPrice;
 const ids=Array.isArray(a.serviceIds)?a.serviceIds:[];
 if(ids.length)return ids.reduce((sum:number,id:string)=>sum+Number(config.services.find((svc:Any)=>svc.id===id)?.price||0),0);
 const names=Array.isArray(a.services)?a.services:[];
 return names.reduce((sum:number,name:string)=>sum+Number(config.services.find((svc:Any)=>svc.name===name)?.price||0),0);
};
const projectedAppointments:Any[]=unpaidAppointmentForecast(reportAppointments,appointmentEstimate);
const projectedTotal=projectedAppointments.reduce((sum:number,a:Any)=>sum+appointmentEstimate(a),0);
const futureProjection=projectedAppointments.filter((a:Any)=>a.status!=='Completed'&&a.date>=today()).reduce((sum:number,a:Any)=>sum+appointmentEstimate(a),0);
const selections=config.services.filter((s:Any)=>selected.includes(s.id));const duration=selections.reduce((n:number,s:Any)=>n+s.duration,0),price=selections.reduce((n:number,s:Any)=>n+s.price,0);
useEffect(()=>{setApplyOwnerMembership(true);},[ownerClient.memberNumber]);
const ownerQuote=ownerBookingQuote({services:selections,session:slot===null?null:findBookingSession(config,date,provider,selections,slot),membership:ownerClient.membership,date,past:pastBooking&&!portal,applyMembership:!(pastBooking&&!portal)||applyOwnerMembership,loaded:ownerClientLookup==='loaded'});
const eligible=config.staff.filter((s:Any)=>selected.every(id=>s.services.includes(id)));
function removeCatalogService(id:string){
 setConfig((c:Any)=>{
  const services=c.services.filter((s:Any)=>s.id!==id);
  const removed:string[]=[];
  const custom=(c.bookingCustomFields||[]).flatMap((f:Any)=>{
   if(!f.serviceIds?.includes(id))return [f];
   const remaining=f.serviceIds.filter((serviceId:string)=>serviceId!==id);
   if(remaining.length)return [{...f,serviceIds:remaining}];
   if(f.forms?.includes('membership'))return [{...f,forms:['membership'],serviceIds:[],sessionIds:[]}];
   removed.push(f.id);return [];
  });
  const keep=(value:string)=>!removed.includes(value);
  return {...c,services,
   staff:c.staff.map((member:Any)=>({...member,services:member.services.filter((sid:string)=>sid!==id)})),
   bookingCustomFields:custom,bookingQuestionOrder:(c.bookingQuestionOrder||[]).filter(keep),
   membershipQuestionOrder:(c.membershipQuestionOrder||[]).filter(keep),
   bookingPushFields:(c.bookingPushFields||[]).filter(keep),
   ...(Array.isArray(c.bookingApprovalVisibleFields)?{bookingApprovalVisibleFields:c.bookingApprovalVisibleFields.filter(keep)}:{}),
   bookableSessions:(c.bookableSessions||[]).map((s:Any)=>({...s,...(s.questionRequired?{questionRequired:Object.fromEntries(Object.entries(s.questionRequired).filter(([key])=>keep(key)))}:{})}))
  };
 });
}
function startBooking(isPortal=false){ownerBookingKey.current=crypto.randomUUID();setOwnerClient({...emptyOwnerBookingClient});setOwnerClientLookup('');setPastBooking(false);setPastBookingReason('');setOwnerAnswers({});slotRequest.current++;setPortal(isPortal);setSelected([]);setProvider('');setSlots([]);setOwnerEarliestStart(null);setOwnerFirstAvailable(null);setSlot(null);setBooked('');setBookedMembershipUsage(null);setBookedCovered(false);setBookedWaiverPending(false);setApplyOwnerMembership(true);setError('');setStep(1);setModal(true);}
async function getSlots(staff=provider){const request=++slotRequest.current;if(!staff||!selected.length)return;const d=await action({action:'availability',pastSessionOverride:pastBooking&&!portal,date,staff,services:selected});if(d&&request===slotRequest.current){setSlots(d.slots);setOwnerEarliestStart(typeof d.earliestStart==='number'?d.earliestStart:null);setOwnerFirstAvailable(typeof d.firstAvailable==='number'?d.firstAvailable:null);setSlot(current=>current!==null&&d.slots.includes(current)?current:null);}}
useEffect(()=>{if(modal&&step===2&&provider&&selected.length)void getSlots(provider);},[modal,step,provider,date,selected.join(','),pastBooking,portal]);
useEffect(()=>{if(!modal)return;const body=document.querySelector<HTMLElement>('#sf-owner-booking-dialog .modal-body');if(body){body.scrollTop=0;body.focus({preventScroll:true});}},[modal,step,booked,error]);
function changeDay(n:number){const d=new Date(date+'T12:00:00');if(view==='Calendar'&&calendarMode==='month'){const original=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(original,last));}else d.setDate(d.getDate()+n*(view==='Calendar'&&calendarMode==='week'?7:1));setDate(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0'));}
async function status(a:Any,s:string){
 if(s==='No-show'&&!window.confirm('Mark '+a.name+' as a no-show without at least 24 hours’ notice? Use cancellation for timely notice. One session will be deducted from an active membership, if not already charged. You can correct attendance later without another deduction.'))return;
 const result=await action({action:'status',id:a.id,status:s,weeklyOverride:a.weeklyOverride});
 if(result){
  await refresh();
  setAppointmentDetail((old:Any)=>old?.id===a.id?{...old,status:s}:old);
  const base=s==='No-show'?'Appointment marked no-show':s==='Checked in'?'Client checked in':'Appointment '+s.toLowerCase();
  setToast(base+(result.membershipDeducted?' · 1 membership session deducted · '+result.membershipSessionsRemaining+' remaining':result.membershipExhausted?' · Package exhausted: treated as a regular booking (no deduction)':result.alreadyDeducted?' · Membership session already deducted; no extra charge':''));
  return true;
 }
}
function openAppointmentDetail(booking:Any){
 setScheduleDeleteError('');
 setAppointmentDetail(booking);
}
const deleteOwnerBooking:DeleteOwnerBooking=async(appointment,onError=setScheduleDeleteError)=>{
 if(view!=='Calendar'&&view!=='Clients')return false;
 const label=appointment.bookingRequest?'booking request':'appointment';
 if(!window.confirm('Permanently delete the '+label+' for '+appointment.name+' on '+appointment.date+' at '+timeLabel(appointment.start)+'?'))return false;
 setScheduleDeleteError('');
 const result=await action({action:'deleteAppointments',ids:[appointment.id],bookingRequest:appointment.bookingRequest===true},onError);
 if(result){
  setAppointmentDetail(null);
  window.dispatchEvent(new Event('selahflow:schedule-booking-deleted'));
  await refresh();
  const message=appointment.bookingRequest?'Booking request deleted.':'Appointment deleted.';
  setToast(message+(result.creditsRestored===1?' Membership session credit restored.':result.creditsRestored>1?' Membership session credits restored.':''));
 }
 return !!result;
};

function download(){downloadExcel('Appointments',reportAppointments.map(a=>({...a,teamMember:config.staff.find((s:Any)=>s.id===a.staff)?.name||a.staff})),['Date','Name','Email','Phone','Member Number','Services','Status','Price']);}
function add(item:Any){setCart(old=>old.some(x=>x.id===item.id)?old.map(x=>x.id===item.id?{...x,qty:x.qty+1}:x):[...old,{...item,qty:1}]);}

const activeSection=activeWorkspaceSection(view,settingsTab);
function openWorkspace(section:string){const target=workspaceDestinations[section];if(!setView(target?.view||section))return false;if(target)setSettingsTab(target.area as typeof settingsTab);else if(section==='Settings')setSettingsTab('business');setMobile(false);setSearch('');window.scrollTo({top:0,behavior:'instant'});return true;}
function openDayReports(){setRange('Custom date range');setReportDates({from:date,to:date});setView('Reports');}
function openAppointmentList(){setAppointmentListOpen(true);requestAnimationFrame(()=>document.getElementById('owner-appointment-list')?.scrollIntoView({behavior:'smooth',block:'start'}));}
const title=workspaceLabels[activeSection]||view;
const description=workspaceDescriptions[activeSection]||config.name;
const visibleWorkspace=filteredWorkspaceGroups(search);
const cashBooking=appointments.find(a=>a.id===cashBookingId);
const cashSubtotalCents=cart.reduce((n,p)=>n+Math.round(p.price*100)*p.qty,0);
const cashQuote=cashBooking?(cashBooking.processingFee||processingFeeQuote(Math.round(cashBooking.price*100),0)):processingFeeQuote(cashSubtotalCents,processingFeeRate(config));
const cashTax=cashBooking?0:Math.round(cashQuote.totalCents*Number(config.tax||0)/100);
return <div className="app-shell" data-business-slug={publicSlug||businessSlug} data-selah-theme="true" style={{...themeStyles(savedTheme,brandPrimary,brandBackground),'--brand-primary':brandPrimary,'--purple':brandPrimary,'--bg':brandBackground} as CSSProperties}><a className="sf-skip-link" href="#owner-main">Skip to workspace content</a><aside ref={sidebar} id="owner-workspace-menu" aria-label="Business workspace" role={mobile?'dialog':undefined} aria-modal={mobile?true:undefined} className={mobile?'sidebar show':'sidebar'}><button type="button" className="sf-menu-close outline" onClick={()=>setMobile(false)} aria-label="Close workspace menu"><X size={20}/> Close menu</button><a className="brand" href="/" aria-label="SelahFlow home"><img className="selah-logo" src="/brand/logo-reversed.svg?v=1.3.99" alt="SelahFlow" width="380" height="68"/></a><a className="studio-switch studio-switch-link" href={businessPath(publicSlug||businessSlug)} aria-label={"Open "+config.name+" business homepage"} title={"View "+config.name+" business homepage"} onClick={()=>setMobile(false)}>{hasLogo?<img src={'/api/branding/logo?slug='+encodeURIComponent(publicSlug||businessSlug)} alt="" style={{width:40,height:40,objectFit:'contain'}}/>:<span className="mini-logo" aria-hidden="true"><img src="/brand/app-icon.png?v=1.3.99" alt="" width="32" height="32"/></span>}<div className="studio-switch-text"><b translate="no">{config.name}</b><small>Client website · View home</small></div><ArrowUpRight className="studio-switch-go" size={17} aria-hidden="true"/></a><label className="sf-workspace-search"><Search size={16} aria-hidden="true"/><input type="search" aria-label="Find a workspace tool" placeholder="Find a workspace tool" value={search} onChange={event=>setSearch(event.target.value)}/></label><nav aria-label="Workspace sections">{visibleWorkspace.map(group=><section key={group.title}><h2 className="nav-label">{group.title}</h2>{group.items.map(n=>{const I=n==='Sessions'?CalendarDays:n==='Team'?Users:n==='Payments'?CreditCard:nav.find(([name])=>name===n)?.[1]||Settings;return <button type="button" key={n} className={activeSection===n?'nav-item selected':'nav-item'} aria-current={activeSection===n?'page':undefined} onClick={()=>openWorkspace(n)}><I size={18} aria-hidden="true"/><span>{workspaceLabels[n]||n}</span>{n==='Receptionist'&&<span className="tiny-new">BETA</span>}</button>;})}</section>)}{!visibleWorkspace.length&&<p className="sf-nav-empty" role="status">No sections match. Try calendar, clients or settings.</p>}</nav><div className="sidebar-bottom"><div className="booking-link"><div className="small-icon"><ExternalLink size={19}/></div><b>Client booking link</b><p>Share your booking page. No customer login required.</p><a className="outline full" href={publicSlug?`/book/${publicSlug}`:"/book"} target="_blank" rel="noopener noreferrer">Open client booking page <ExternalLink size={14}/></a><button onClick={async()=>{try{await navigator.clipboard.writeText(window.location.origin+(publicSlug?'/book/'+publicSlug:'/book'));setToast('Client booking link copied.');}catch{setToast('Your customer link: '+window.location.origin+'/book');}}}>Copy customer link</button>{publicSlug&&<a className="outline full" href={"/check-in/"+encodeURIComponent(publicSlug)} target="_blank" rel="noopener noreferrer">Open check-in page</a>}<details className="sf-workspace-links"><summary>More business links</summary><a className="outline full" href={"/"+publicSlug}>Public business page</a><button type="button" className="outline full" onClick={()=>{if(setView('Settings')){setSettingsTab('business');setMobile(false);}}}>Edit business profile</button><a className="outline full" href="/pricing">Subscription plans</a><a className="outline full" href="/discover">Discover businesses</a></details></div><div className="account"><span className="avatar dark">SF</span><div><b>Business owner</b><small>Owner account</small></div><Settings size={17}/></div></div></aside>
{mobile&&<button type="button" className="sf-menu-backdrop" aria-label="Close workspace menu" onClick={()=>setMobile(false)}/>}<div className="main-wrap" inert={mobile}><header className="topbar"><div className="breadcrumb"><button ref={menuButton} aria-expanded={mobile} aria-controls="owner-workspace-menu" className="mobile-menu icon-btn" onClick={()=>setMobile(!mobile)} aria-label="Toggle menu"><Menu/></button><span>Workspace</span><span>/</span><b>{workspaceLabels[activeSection]||view}</b></div><div className="top-actions">{isPlatformAdmin&&<a className="outline small" href="/admin/platform" aria-label="Open platform administrator dashboard"><Settings size={15}/> Platform admin</a>}{!supportBusinessName&&<div className="sf-owner-notification-actions" role="group" aria-label="Notifications"><OwnerNotificationBell onOpen={()=>openNotificationDestination.current('#booking-notifications')}/><OwnerDeviceNotifications/></div>}<button className="outline small" onClick={async()=>{if(configDirty&&!window.confirm('Sign out and discard your unsaved changes?'))return;const r=await fetch('/api/auth/logout',{method:'POST'});if(r.ok)window.location.assign('/login');else setToast('Could not sign out. Try again.');}}>Sign out</button></div></header><main id="owner-main" tabIndex={-1}>{supportBusinessName&&<div role="status" className="sf-support-banner"><strong>Administrator support · {supportBusinessName}</strong><span>Changes apply to this business. There is no support time limit while you are signed in. Access is audited.</span><button type="button" className="outline" onClick={async()=>{if(configDirty&&!window.confirm('Exit support and discard unsaved changes?'))return;const r=await fetch('/api/platform/support',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'end'})});if(r.ok)window.location.assign('/admin/platform');else setToast('Could not exit support. Try again.');}}>Exit support</button></div>}<div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div><div className="page-heading-actions">{(view==='Clients'||view==='Reports')&&<ExcelDownload href="/api/studio/clients?export=xlsx&scope=business">Export business to Excel</ExcelDownload>}{['Overview','Calendar','Clients'].includes(view)&&<button className="primary" onClick={()=>startBooking()}><Plus size={18}/> New booking</button>}</div></div>

{view==='Guide'&&<OwnerGuide onBack={()=>setView('Overview')}/>}
{error&&<div className="alert" role="alert"><b>Business data could not be loaded.</b> {error} <button onClick={()=>refresh()}>Retry</button></div>}
{loading&&<div className="sf-section-loading" role="status">Loading your business workspace…</div>}

{(view==='Overview'||view==='Calendar')&&<div id="owner-request-inbox"><OwnerCancellationRequests compactEmpty onChanged={()=>void refresh()}/><OwnerMembershipRequests onChanged={()=>void refresh()}/><OwnerBookingApprovals staff={config.staff} showHistory={false} compactEmpty/></div>}
{view==='Settings'&&settingsTab==='sessions'&&<OwnerCoupons quickAdd/>}
{view==='Overview'&&<section className="sf-owner-quick-actions" aria-label="Everyday tasks"><h2>What would you like to do?</h2><div>
 <button type="button" onClick={()=>setView('Calendar')}><CalendarDays size={21}/><span><b>View schedule</b><small>Sessions, bookings and attendance</small></span><ArrowUpRight size={16}/></button>
 <button type="button" onClick={()=>setView('Clients')}><Users size={21}/><span><b>Find a client</b><small>Details, visits and memberships</small></span><ArrowUpRight size={16}/></button>
 <button type="button" onClick={()=>{if(setView('Settings'))setSettingsTab('sessions');}}><Plus size={21}/><span><b>Create a session</b><small>Choose a service, date and seats</small></span><ArrowUpRight size={16}/></button>
 <button type="button" onClick={()=>setView('Memberships')}><CreditCard size={21}/><span><b>Memberships &amp; Packages</b><small>Manage plans, credits and renewals</small></span><ArrowUpRight size={16}/></button>
 </div></section>}
{(view==='Overview'||view==='Calendar')&&<>{view==='Calendar'&&<div className="sf-calendar-modes" role="group" aria-label="Calendar view">{(['day','week','month'] as const).map(mode=><button type="button" key={mode} className={calendarMode===mode?'primary':'outline'} aria-pressed={calendarMode===mode} onClick={()=>setCalendarMode(mode)}>{mode==='day'?'Daily':mode==='week'?'Weekly':'Monthly'}</button>)}</div>}
<div className="toolbar"><div className="date-controls"><button className="outline small" onClick={()=>setDate(today())}>Today</button><button className="icon-btn" onClick={()=>changeDay(-1)} aria-label={view==='Calendar'?'Previous calendar period':'Previous day'}><ChevronLeft size={18}/></button><input aria-label="Calendar date" type="date" value={date} onChange={e=>{if(e.target.value)setDate(e.target.value);}}/><button className="icon-btn" onClick={()=>changeDay(1)} aria-label={view==='Calendar'?'Next calendar period':'Next day'}><ChevronRight size={18}/></button></div><select aria-label="Filter team member" value={staffFilter} onChange={e=>setStaffFilter(e.target.value)}><option value="all">All team members</option>{config.staff.map((s:Any)=><option translate="no" key={s.id} value={s.id}>{s.name}</option>)}</select></div>
{view==='Overview'&&<><div className="stats"><Stat onClick={()=>setView('Calendar')} title="Appointments" value={day.filter(a=>a.status!=='Cancelled').length} icon={<CalendarDays size={19}/>} sub={'Scheduled for selected day'}/><Stat onClick={openDayReports} title="Collected revenue" value={cash(events.filter(e=>['cash_sale','membership_payment'].includes(e.kind)&&studioDate(e.created)===date).reduce((n,e)=>n+Number(e.total||0),0))} icon={<CreditCard size={19}/>} sub="Services, retail & memberships · selected day"/><Stat onClick={()=>setView('Calendar')} title="Booked time" value={Math.round(day.filter(a=>!['Cancelled','No-show'].includes(a.status)).reduce((n,a)=>n+a.duration,0)/((config.close-config.open)*60*(staffFilter==='all'?config.staff.length:1))*100)+'%'} icon={<Clock size={19}/>} sub="Of configured opening hours"/><Stat onClick={openDayReports} title="Upcoming value" value={cash(unpaidAppointmentForecast(day.filter(a=>['Confirmed','Scheduled'].includes(a.status)),appointmentEstimate).reduce((n:number,a:Any)=>n+a.estimatedAmount,0))} icon={<Shapes size={19}/>} sub={'Unpaid confirmed quotes · not revenue'}/></div><div className="overview-grid"><section className="panel chart-panel"><div className="panel-title"><div><h2>Booking rhythm</h2><p>{'Scheduled appointments'} by time of day</p></div><span className="legend"><i/> Appointments</span></div><div className="bar-chart">{[9,10,11,12,13,14,15,16,17].map(hour=>{const count=day.filter(a=>Math.floor(a.start/60)===hour&&a.status!=='Cancelled').length;return <div className="bar-col" key={hour}><div className="bar-track"><div className="bar" style={{height:`${count?Math.max(18,count*42):3}%`}}><span>{count}</span></div></div><span>{hour%12||12}{hour<12?'a':'p'}</span></div>})}</div></section><section className="reception-card"><div className="reception-icon"><Sparkles size={25}/></div><span className="beta-label">RECEPTIONIST PREVIEW</span><h2>A warm welcome.<br/>Even when you’re busy.</h2><p>Your service and policy assistant is ready to try. Connect AI and messaging to expand its capabilities.</p><button onClick={()=>setChat(true)}>Try your assistant <MessageCircle size={16}/></button></section></div></>}
<section className="panel schedule-panel"><div className="panel-title"><div><h2>{view==='Overview'?(overviewAll?'All appointments':'Today’s appointments'):'Team calendar'} <span className="count">{day.length}</span></h2><p>{new Date(date+'T12:00:00').toLocaleDateString('en-US',{weekday:'long',month:'long',day:'numeric',year:'numeric'})} · Eastern time</p></div><div>{view==='Overview'&&<button type="button" className="outline" onClick={()=>setOverviewAll(v=>!v)}>{overviewAll?'Show selected day':'Show all appointments'}</button>}</div><div className="legend-set sf-business-service-legend" aria-label={businessTypes.length?'Service types offered by this business':undefined}>{businessTypes.map((type:{name:string;color:string})=><span key={type.name}><i className="dot" style={{backgroundColor:type.color}} aria-hidden="true"/><span translate="no">{type.name}</span></span>)}</div></div>
{view==='Calendar'&&<div className="padded"><div className="sf-inline-actions"><button className="primary" type="button" onClick={()=>setCalendarAction({date,staff:staffFilter==='all'?undefined:staffFilter})}>Book a client / block time off</button><button className="outline" type="button" onClick={()=>{if(setView('Settings'))setSettingsTab('sessions');}}>Manage group sessions</button></div><p className="muted">Click a day or an open hour to plan an appointment or personal time off.</p></div>}
{view==='Calendar'&&<OwnerKiosk/>}
{view==='Calendar'&&<OwnerTeamTracking selectedDate={date} onDateChange={setDate} onChanged={()=>void refresh()}/>}
{view==='Calendar'&&<section id="owner-appointment-list" className="panel padded" style={{margin:'16px 0'}}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',gap:12,flexWrap:'wrap'}}><div><h3>All bookings · List view</h3><p className="muted">View appointments and booking requests across all dates and statuses.</p></div><button type="button" className="outline" onClick={()=>setAppointmentListOpen(v=>!v)}>{appointmentListOpen?'Hide list':'Show all bookings ('+scheduleBookings.length+')'}</button></div>
 {appointmentListOpen&&<>
 <div className="table-wrap"><SortableTable><thead><tr><th>Date</th><th>Time</th><th>Client</th><th>Service</th><th>Team member</th><th>Status</th><th>Action</th></tr></thead><tbody>{[...scheduleBookings].sort((a:Any,b:Any)=>b.date.localeCompare(a.date)||a.start-b.start).map((a:Any)=><tr key={a.id}><td>{a.date}</td><td data-sort-value={a.start}>{timeLabel(a.start)}</td><td translate="no">{a.name}</td><td>{(a.services||[]).join(', ')}</td><td>{config.staff.find((m:Any)=>m.id===a.staff)?.name||a.staff}</td><td>{a.status}</td><td>{!a.bookingRequest&&<><OwnerOnsitePayment appointment={a} config={config} onChanged={refresh}/><AttendanceActions appointment={a} busy={busy} onStatus={(a,s)=>void status(a,s)}/></>}<button type="button" className="text-button" onClick={()=>openAppointmentDetail(a)}>{a.bookingRequest?'View request':'View appointment'}</button></td></tr>)}</tbody></SortableTable>{scheduleBookings.length===0&&<p className="muted">No bookings yet.</p>}</div></>}
 </section>}
{view==='Calendar'&&calendarMode!=='day'?<div className="sf-calendar-period"><h3>{calendarMode==='week'?'Week of '+weekStart.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric'}) : new Date(date+'T12:00:00').toLocaleDateString('en-US',{month:'long',year:'numeric'})}</h3>
 <div className="sf-calendar-period-grid">{Array.from({length:calendarMode==='week'?7:new Date(Number(date.slice(0,4)),Number(date.slice(5,7)),0).getDate()},(_,i)=>{
 const base=calendarMode==='week'?new Date(weekStart):new Date(date+'T12:00:00');
 base.setDate(calendarMode==='week'?base.getDate()+i:1+i);
 const key=base.getFullYear()+'-'+String(base.getMonth()+1).padStart(2,'0')+'-'+String(base.getDate()).padStart(2,'0');
 const bookings=scheduleBookings.filter((a:Any)=>a.date===key&&(staffFilter==='all'||a.staff===staffFilter));
 const periodSessions=sessionsOn(key,staffFilter==='all'?undefined:staffFilter);
 const belongs=(a:Any,s:Any)=>a.sessionId===s.id&&a.date===s.date&&a.staff===s.staff&&a.start===s.start;
 return <div key={key} className={'sf-calendar-period-day'+(key===date?' selected':'')}>
  <button type="button" className="sf-calendar-day-open" onClick={()=>{setDate(key);setCalendarAction({date:key,staff:staffFilter==='all'?undefined:staffFilter});}} aria-label={'Plan appointments or time off on '+key}>
   <strong>{base.toLocaleDateString('en-US',{weekday:'short',month:'short',day:'numeric'})}</strong>
   <span>{bookings.length} booking{bookings.length===1?'':'s'}</span>

  </button>
  {bookings.filter((a:Any)=>!periodSessions.some((s:Any)=>belongs(a,s))).map((a:Any)=><button type="button" className="outline" key={a.id} onClick={()=>openAppointmentDetail(a)}>{timeLabel(a.start)} · <span translate="no">{a.name}</span> · {a.status}</button>)}
  {periodSessions.map((session:Any)=><section className="sf-period-session" key={session.id}><button
   type="button" className="sf-session-chip sf-session-roster-trigger" key={session.id}
   style={{'--sf-service-accent':serviceAccent(config.services.find((v:Any)=>v.id===session.service)?.name||'')||'#387459'} as CSSProperties}
   onClick={()=>openSessionRoster(session)} aria-label={'View registered customers for '+sessionLabel(session)+' on '+key}>
   <Users size={13} aria-hidden="true"/> {timeLabel(session.start)} · {sessionLabel(session)} · {sessionLeft(session)}/{session.capacity} slots left · View clients
  </button><div className="sf-period-session-clients">{bookings.filter((a:Any)=>belongs(a,session)).map((a:Any)=><button type="button" className="sf-session-client" key={a.id} onClick={()=>openAppointmentDetail(a)}><b translate="no">{a.name}</b><span>{a.status}</span></button>)}</div></section>)}
 </div>;
 })}</div></div>:null}
{view==='Calendar'&&calendarMode==='day'?<OwnerDayCalendar config={config} appointments={scheduleBookings} sessions={sessionsOn(date,staffFilter==='all'?undefined:staffFilter)} date={date} staffFilter={staffFilter} serviceAccent={serviceAccent} sessionLeft={sessionLeft} onAppointment={openAppointmentDetail} onSession={openSessionRoster} onPlan={setCalendarAction}/>:<div className="table-wrap"><SortableTable><thead><tr><th>CLIENT</th><th>SERVICE</th><th>TEAM MEMBER</th><th>DATE</th><th>TIME</th><th>STATUS</th><th></th></tr></thead><tbody>{day.map(a=><tr key={a.id}><td><div className="person"><span className="avatar neutral">{a.name.split(' ').map((n:string)=>n[0]).slice(0,2).join('')}</span><div><span className="sf-client-name-membership"><b translate="no">{a.name}</b>{<MembershipBadge memberNumber={a.memberNumber} membershipName={a.membershipName} membershipStatus={a.membershipStatus} sessionsIncluded={a.membershipSessionsIncluded} sessionsUsed={a.membershipSessionsUsed} badge={a.membershipBadge}/>}</span><small translate="no">{a.email}</small></div></div></td><td>{a.services.join(' + ')}<small>{a.duration} min · {cash(a.price)}</small></td><td><span className={'dot '+config.staff.find((s:Any)=>s.id===a.staff)?.color}/>{config.staff.find((s:Any)=>s.id===a.staff)?.name}</td><td>{a.date}</td><td data-sort-value={a.start}>{timeLabel(a.start)}</td><td><span className={'status '+a.status.toLowerCase().replace(' ','-')}>{a.status}</span></td><td><div style={{display:'flex',gap:10,alignItems:'center',flexWrap:'wrap'}}><OwnerOnsitePayment appointment={a} config={config} onChanged={refresh}/><AttendanceActions appointment={a} busy={busy} onStatus={(a,s)=>void status(a,s)}/>{['Confirmed','Checked in'].includes(a.status)&&<button type="button" className="icon-btn" disabled={busy} aria-label={'Cancel '+a.name} onClick={()=>{if(confirm('Cancel this appointment? No payment or membership session will be refunded automatically.'))void status(a,'Cancelled');}}><X size={15}/></button>}</div></td></tr>)}</tbody></SortableTable>{day.length===0&&<div className="empty"><CalendarDays/><h3>A little space for something great.</h3><p>No appointments on this day.</p><button className="primary" onClick={()=>startBooking()}>Add appointment</button></div>}</div>}</section></>}
{view==='History'&&<OwnerHistory/>}
{view==='Clients'&&<OwnerClientDirectory waivers={<OwnerWaivers config={config} setConfig={setConfig} dirty={configDirty} saving={busy} onSave={saveItemSettings}/>} slug={businessSlug} onAttendance={status} onDeleteBooking={deleteOwnerBooking} onOpenPayments={()=>{setSettingsTab('payments');setView('Settings');}} onBook={()=>startBooking()}/>}
{view==='Overview'&&<OwnerTermTracker services={config.services} compact/>}
{view==='Services'&&<><div className="toolbar"><div className="tabs">{['All',...businessTypes.map((type:{name:string;color:string})=>type.name)].map(c=><button key={c} className={category===c?'active':''} onClick={()=>setCategory(c)}>{c}</button>)}</div><button className="outline" onClick={()=>{if(setView('Settings'))setSettingsTab('catalog');}}>Edit services</button></div><div className="service-grid">{config.services.filter((s:Any)=>category==='All'||s.category===category).map((s:Any)=><article className="service-card panel" key={s.id}><span className="service-icon" style={{background:'color-mix(in srgb, '+(serviceAccent(s.name)||brandPrimary)+' 14%, var(--sf-card))',color:serviceAccent(s.name)||'var(--sf-on-card)'}}><Shapes size={24}/></span><span className="category-label">{s.category}</span><h2 translate="no">{s.name}</h2><p>{s.description}</p><div className="service-bottom"><span><Clock size={15}/> {durationLabel(s)}</span><b>{cash(s.price)}</b></div><button disabled={isTermUnit(s.durationUnit||'minutes')} className="outline" onClick={()=>{startBooking();setSelected([s.id]);}}>{isTermUnit(s.durationUnit||'minutes')?'Track enrollment below':'Book this service'}</button></article>)}</div><OwnerTermTracker services={config.services}/></>}
{view==='Memberships'&&<OwnerMemberships onOpenPayments={()=>{setSettingsTab('payments');setView('Settings');}} slug={businessSlug}/>}
{view==='Checkout'&&<div className="checkout-grid"><section><div className="notice">Record cash payments here. Manage payment providers in Business settings → Payment setup; client online payments use secure checkout links.</div><h2>Services</h2><div className="product-grid">{config.services.map((p:Any)=><button className="product-tile" key={p.id} onClick={()=>add(p)}><Shapes aria-hidden="true"/><b translate="no">{p.name}</b><span>{cash(p.price)}</span><Plus size={17}/></button>)}</div><h2 className="section-gap">Products</h2><p>Product purchases use the product shop for client identification, local tax and first-purchase commission.</p><a className="outline" href={"/shop/"+(publicSlug||businessSlug)}>Open product shop</a><button className="outline" onClick={()=>{setView("Settings");setSettingsTab("catalog");}}>Manage products &amp; confirm cash / Zelle receipts</button></section><section className="panel receipt"><h2>Current sale</h2><p>Cash · manually recorded</p><label>Link this cash sale to a booking<select value={cashBookingId} onChange={e=>setCashBookingId(e.target.value)}><option value="">Unlinked service sale</option>{appointments.filter(a=>['Confirmed','Scheduled','Checked in','Checked-in','Completed','No-show'].includes(a.status)&&a.paymentStatus!=='paid'&&!a.membershipCovered&&Number(a.price)>0).map(a=><option translate="no" key={a.id} value={a.id}>{a.date} · {a.name} · {cash(a.price)}</option>)}</select></label>{(cashBookingId||cart.some(p=>config.services.some((s:Any)=>s.id===p.id)))&&<label>Client ID (for cash services; use the booking ID if already registered)<input value={cashClientId} onChange={e=>setCashClientId(e.target.value.toUpperCase())} maxLength={8} placeholder="Use the matching client directory ID"/></label>}<small>Enter the client ID for service payments when commissions are enabled. Link a booking when this payment settles an existing appointment. A linked booking uses the services and total from its saved quote. A booking with an existing card checkout must be resolved first.</small>{!cart.length&&!cashBooking&&<div className="empty"><ShoppingBag/><p>Add a service to begin.</p></div>}{cashBooking?<p>{cashBooking.services?.join(', ')}</p>:cart.map(p=><div className="receipt-line" key={p.id}><div><b translate="no">{p.name}</b><small>{p.qty} × {cash(p.price)}</small></div><span>{cash(p.price*p.qty)}</span><button className="icon-btn" aria-label={'Remove '+p.name} onClick={()=>setCart(c=>c.filter(x=>x.id!==p.id))}><X size={15}/></button></div>)}<div className="receipt-line"><span>Subtotal</span><b>{cash(cashQuote.subtotalCents/100)}</b></div><div className="receipt-line"><span>Processing fee</span><b>{cash(cashQuote.feeCents/100)}</b></div><div className="receipt-line"><span>Tax</span><b>{cash(cashTax/100)}</b></div><div className="receipt-total"><span>Total</span><b>{cash((cashQuote.totalCents+cashTax)/100)}</b></div><button className="primary full" disabled={(!cart.length&&!cashBooking)||busy} onClick={async()=>{if(!confirm('Confirm that '+cash((cashQuote.totalCents+cashTax)/100)+' cash was received for this sale?'))return;if(await action({action:'sale',bookingId:cashBookingId,memberNumber:cashClientId,expectedTotalCents:cashQuote.totalCents+cashTax,items:cart.map(p=>({id:p.id,qty:p.qty}))})){setCart([]);setCashBookingId('');setCashClientId('');await refresh();setToast('Cash sale recorded.');}}}>Record cash received</button><small>Only record money you have actually received. Inventory tracking is not enabled in this release.</small></section></div>}
{view==='Checkout'&&<OwnerPaymentSetup/>}
{view==='Reports'&&<OwnerReports appointments={reportAppointments.map(a=>({...a,estimatedAmount:appointmentEstimate(a)}))} allAppointments={appointments} projected={projectedAppointments.map(a=>({...a,estimatedAmount:appointmentEstimate(a)}))} upcoming={projectedAppointments.filter(a=>a.status!=='Completed'&&a.date>=today()).map(a=>({...a,estimatedAmount:appointmentEstimate(a)}))} sales={sales} memberships={membershipPayments} allPaid={events.filter(e=>['cash_sale','membership_payment'].includes(e.kind))} range={range} onRange={setRange} customDates={reportDates} onCustomDates={setReportDates} onExport={download} onReset={refresh} businessName={reportBusinessName||config.name} config={config} selectedDate={today()}/>}
{view==='Receptionist'&&<div className="two-col"><section className="panel padded"><span className="service-icon purple"><Sparkles/></span><h2>Your digital welcome desk</h2><p className="muted">A business assistant that searches your current published page wording, services, memberships, schedules, questions and policies. Save changes before testing the published answers.</p><div className="report-row"><span>Business knowledge assistant</span><span className="status confirmed">Ready to try</span></div>{['Generative AI','SMS & WhatsApp','Phone receptionist'].map(n=><div className="report-row" key={n}><span>{n}</span><span className="muted">Not connected</span></div>)}<button className="primary section-gap" onClick={()=>setChat(true)}><MessageCircle size={18}/> Test assistant</button><p className="muted">The assistant cannot charge customers or modify appointments. Booking always requires confirmation in the booking form.</p></section><section className="panel padded"><h2>Human handoff inbox</h2><p className="muted">Requests saved by the assistant. Notifications are not enabled.</p>{events.filter(e=>e.kind==='handoff').map(e=><div className="handoff" key={e.id}><span className="status confirmed">Open</span><p>{e.message}</p><small>{new Date(e.created).toLocaleString()}</small></div>)}{!events.some(e=>e.kind==='handoff')&&<div className="empty"><CheckCircle2/><h3>All quiet here.</h3><p>Client requests for a human will appear here.</p></div>}</section></div>}
{view==='Branding'&&<OwnerBranding slug={publicSlug||businessSlug} config={config} setConfig={setConfig} busy={busy} dirty={configDirty} onProfileSaved={profile=>{const changes={name:profile.name,business_model:profile.business_model};setConfig((c:Any)=>({...c,...changes}));setSavedConfig(previous=>JSON.stringify({...JSON.parse(previous),...changes}));}} onSave={async()=>{if(await action({action:'settings',config})){await refresh(true);setToast('Branding page changes published.');window.dispatchEvent(new Event('selahflow:theme-updated'));}}}/>}
{view==='Security'&&<PasswordChange/>}
{view==='Settings'&&<form className="sf-settings-form" data-settings-tab={settingsTab} noValidate onSubmit={async e=>{e.preventDefault();setSettingsError('');if(await action({action:'settings',config},setSettingsError)){await refresh(true);setToast('Settings saved successfully.');}}}>
{settingsError&&<div className="alert" role="alert"><b>Settings were not saved.</b><p>{settingsError}</p><p>Your changes are still here. Review the details and try again.</p></div>}
<details className="sf-settings-intro"><summary>Workspace plan & setup information</summary>
 <span className="sf-settings-eyebrow"><Settings size={15}/> OWNER WORKSPACE</span>
 <h2>Business settings, made simple.</h2>
 <p>Choose a category to update just what you need. Everything stays private to this business. Save once when you're done.</p>
 <div className="sf-settings-status"><span><CheckCircle2 size={15}/> All settings in one place</span><span><Clock size={15}/> Eastern Time · customizable booking intervals</span></div>
 {planBenefits&&<div className="sf-settings-plan-summary" aria-label="Your business subscription plan and limits">
  <div><b><span translate="no">{planBenefits.name}</span> plan</b><span>Current assigned benefits · <a href="/pricing">Compare plans ↗</a></span></div>
  <div className="sf-settings-plan-limits">
   <span>{config.staff.length}/{teamLimit} team members</span>
   <span>{config.services.length}/{planBenefits.limits.services} services</span>
   <span>{(config.bookingCustomFields||[]).length}/{planBenefits.limits.bookingFields} custom questions (booking + membership)</span>
   <span>{(config.bookableSessions||[]).length}/{planBenefits.limits.sessionSeries} session templates</span>
   <span>Up to {planBenefits.limits.membershipPlans} active membership offers</span>
  </div>
 </div>}
</details>
<label className="sf-settings-category-picker">Choose what to update<select value={settingsTab} onChange={e=>setSettingsTab(e.target.value as typeof settingsTab)}>{SETTINGS_AREAS.map(area=><option key={area.id} value={area.id}>{area.title}</option>)}</select></label>
<div className="sf-settings-layout">
 <nav className="sf-settings-nav" aria-label="Business settings categories">{SETTINGS_AREAS.map(area=>{const AreaIcon=area.icon;return <button type="button" key={area.id} className={'sf-settings-nav-item'+(settingsTab===area.id?' active':'')} aria-current={settingsTab===area.id?'page':undefined} onClick={()=>setSettingsTab(area.id)}><AreaIcon size={19} aria-hidden="true"/><span><b>{area.title}</b><small>{area.description}</small></span><ChevronRight size={15} aria-hidden="true"/></button>;})}</nav>
 <div className="sf-settings-main">
 <div className="sf-settings-section-heading"><div><span className="sf-settings-section-kicker">SETTINGS / {String(SETTINGS_AREAS.find(area=>area.id===settingsTab)?.title||'')}</span><h3>{SETTINGS_AREAS.find(area=>area.id===settingsTab)?.title}</h3><p>{SETTINGS_AREAS.find(area=>area.id===settingsTab)?.description}</p></div></div>
 <div className="two-col sf-settings-panels">{settingsTab==='urls'&&<OwnerImportantUrls slug={publicSlug} config={JSON.parse(savedConfig)} settingsAreas={SETTINGS_AREAS.map(a=>({id:a.id,title:a.title}))}/>} <section className="panel padded sf-settings-card" data-sf-settings-group="payments">{settingsTab==='payments'&&<><OwnerPaymentSetup/><fieldset>
 <legend>Processing fee</legend>
 <label className="sf-toggle-row"><input type="checkbox" checked={config.processingFeeEnabled===true}
 onChange={e=>setConfig((current:Any)=>({...current,processingFeeEnabled:e.target.checked,processingFeeBps:current.processingFeeBps||290}))}/> Apply the processing fee to all payment methods</label>
 <label>Processing fee (%)<input type="number" min="0.01" max="100" step="0.01" disabled={!config.processingFeeEnabled}
 key={config.processingFeeBps??290} defaultValue={(config.processingFeeBps??290)/100}
 onBlur={e=>setConfig((current:Any)=>({...current,processingFeeBps:Math.round(Number(e.target.value)*100)}))}/></label>
 <p className="muted">Example · $60.00 + {cash(processingFeeQuote(6000,processingFeeRate(config)).feeCents/100)} fee = {cash(processingFeeQuote(6000,processingFeeRate(config)).totalCents/100)}.</p>
 </fieldset></>}</section><section className="panel padded sf-settings-card" data-sf-settings-group="communications">{settingsTab==='communications'&&<OwnerCommunications/>}</section><section className="panel padded sf-settings-card" data-sf-settings-group="questions"><RegistrationQuestionSettings config={config} setConfig={setConfig} limit={planBenefits?.limits.bookingFields??5}/></section><section className="panel padded sf-settings-card" data-sf-settings-group="business"><h2>Business details</h2><label>Description of services (required)<textarea required maxLength={600} rows={4} value={config.servicesDescription||''} onChange={e=>setConfig({...config,servicesDescription:e.target.value})}/></label><p className="muted">Discover searches this description for your services and specialties. Changes appear in search after saving.</p><label>Business name<input required value={config.name} onChange={e=>setConfig({...config,name:e.target.value})}/></label><AddressAutocomplete label="Business street address" value={/^Add your /i.test(config.address||'')?'':config.address||''} onChange={address=>setConfig((old:Any)=>({...old,address}))} onSelect={item=>setConfig((old:Any)=>({...old,address:item.label,city:item.city,region:canonicalState(item.region)||old.region}))}/>{displayBusinessAddress(config.address)?<a className="sf-directions-link" href={googleMapsDirections(config.address)} target="_blank" rel="noopener noreferrer">Open business directions in Google Maps ↗</a>:null}<label>City<input maxLength={80} value={config.city||''} onChange={e=>setConfig({...config,city:e.target.value})}/></label><label>U.S. state<select value={canonicalState(config.region||'')} onChange={e=>setConfig({...config,region:e.target.value})}><option value="">Select state</option>{US_STATES.map(([code,label])=><option value={label} key={code}>{label}</option>)}</select></label><label>Business phone<input value={config.phone} onChange={e=>setConfig({...config,phone:e.target.value})}/></label><div className="form-row"><label>Opening hour (24-hour clock)<input type="number" min="0" max="23" value={config.open} onChange={e=>setConfig({...config,open:+e.target.value})}/></label><label>Closing hour (24-hour clock)<input type="number" min="1" max="24" value={config.close} onChange={e=>setConfig({...config,close:+e.target.value})}/></label></div><p className="muted">Booking dates and times use Eastern Time (America/New_York). The next 15-minute slot can be booked without a one-hour advance notice when the team member is free.</p></section><section className="panel padded sf-settings-card" data-sf-settings-group="sessions">
 <h2>Create & manage sessions</h2>
 <p className="muted">Schedule one-time or recurring group sessions. Choose the service, team member, date, start time and total seats. Recurring sessions can repeat daily, weekly or monthly until an end date. Customers book each date independently, and available seats appear in both calendars.</p>
 {Array.isArray(config.sessionTemplateSuggestions)&&config.sessionTemplateSuggestions.length>0&&<p className="muted">Suggested session template for your business: <strong>{config.sessionTemplateSuggestions.join(', ')}</strong>. Use Create session to choose a real date, service, team member, time and capacity. Nothing is scheduled automatically.</p>}
 <button type="button" className="outline sf-add-session" disabled={!!planBenefits&&(config.bookableSessions||[]).length>=planBenefits.limits.sessionSeries} title={planBenefits?'Your plan allows '+planBenefits.limits.sessionSeries+' scheduled session templates':''} onClick={()=>createSession(false)}><Plus size={16}/> Create session</button>
 <button type="button" className="outline sf-add-session" disabled={!!planBenefits&&(config.bookableSessions||[]).length>=planBenefits.limits.sessionSeries} onClick={()=>createSession(true)}><Plus size={16}/> Create past session</button>
 <p className="muted">Past sessions accept any valid earlier date and time within business hours. Save the session, then open that date in Calendar to add clients with the owner override. Past sessions are not offered for new public bookings.</p>
 <p className="muted">Remove a session to stop offering its dates for new bookings. Existing customer records are kept. Save business settings to apply changes.</p>
 {(config.bookableSessions||[]).length===0&&<p className="muted sf-session-empty">No sessions configured yet. Create a session to publish a one-time date or a repeating schedule.</p>}
 {(config.bookableSessions||[]).map((x:Any,i:number)=><SessionEditorDialog key={x.id} open={newSessionId===x.id} sessionNumber={i+1} onOpen={()=>setNewSessionId(x.id)} summary={<><p>{x.name||config.services.find((v:Any)=>v.id===x.service)?.name||"Session"}</p><p>{x.date} · {timeLabel(x.start)} · {x.capacity} seats</p><p>{config.staff.find((v:Any)=>v.id===x.staff)?.name||"Team member"} · {x.repeat?"Recurring":"One-time"}</p></>} busy={busy} onClose={()=>setNewSessionId(null)} onSave={async()=>{
  let failure='';
  const result=await action({action:'settings',config},message=>{failure=message;});
  if(!result)throw Error(failure||'Session was not saved. Please sign in and try again.');
  await refresh(true);setNewSessionId(null);setToast('Session and business settings saved successfully.');return true;
 }}><div className="sf-session-editor sf-recurring-session-editor">
  <div className="sf-session-editor-heading">
   <div><span className="sf-session-editor-eyebrow">SESSION {i+1}</span><h3>{config.services.find((v:Any)=>v.id===x.service)?.name||'New session'}</h3>
    <small>{x.repeat?'Recurring schedule':'One-time session'} · {timeLabel(x.start)} Eastern</small></div>
   <div className="sf-session-editor-buttons">
    <button type="button" className="outline sf-session-remove" onClick={()=>removeSession(x.id)}>Remove session</button>
   </div>
  </div>
  <div className="sf-session-input-grid">
   <label>First session date<input type="date" value={x.date} onChange={e=>{
    const newDate=e.target.value;
    updateSession(x.id,{date:newDate,...(x.repeat&&x.repeat.until<newDate?{repeat:{...x.repeat,until:recurrenceEndDefault(newDate)}}:{})});
   }}/></label>
   <label>Service<select value={x.service} onChange={e=>{
    const service=e.target.value;
    updateSession(x.id,{service,staff:config.staff.some((t:Any)=>t.id===x.staff&&t.services.includes(service))?x.staff:(config.staff.find((t:Any)=>t.services.includes(service))?.id||x.staff)});
   }}>{config.services.map((v:Any)=><option translate="no" key={v.id} value={v.id}>{v.name}</option>)}</select></label>
   <label>Default session host<select value={x.staff} onChange={e=>updateSession(x.id,{staff:e.target.value})}>
    {config.staff.filter((v:Any)=>v.services.includes(x.service)).map((v:Any)=><option translate="no" key={v.id} value={v.id}>{v.name}</option>)}
   </select></label>
   <label>Start time (Eastern)<input type="time" step={900} value={String(Math.floor(x.start/60)).padStart(2,'0')+':'+String(x.start%60).padStart(2,'0')} onChange={e=>{
    const [hour,minute]=e.target.value.split(':').map(Number);
    if(Number.isFinite(hour)&&Number.isFinite(minute))updateSession(x.id,{start:hour*60+minute});
   }}/></label>
   <label className="sf-toggle-row"><input type="checkbox" checked={x.autoAssignStaff===true} onChange={e=>updateSession(x.id,{autoAssignStaff:e.target.checked})}/> Use the assigned host automatically — clients do not pick a team member</label><small>Hidden hosts stay private and are assigned automatically regardless of this option.</small>
   <fieldset className="sf-session-default-team"><legend>Default tracking team · owner only</legend><p className="muted">Choose the default team members for internal accountability, including whether to track the session host. Hidden hosts remain private and are assigned without a public dropdown. These private assignments do not change capacity.</p>{config.staff.map((m:Any)=><label key={m.id} className="sf-toggle-row"><input type="checkbox" checked={m.id===x.staff?x.trackSessionHost!==false:(x.defaultTeamIds||[]).includes(m.id)} onChange={e=>updateSession(x.id,m.id===x.staff?{trackSessionHost:e.target.checked}:{defaultTeamIds:e.target.checked?[...(x.defaultTeamIds||[]),m.id]:(x.defaultTeamIds||[]).filter((id:string)=>id!==m.id)})}/><span translate="no">{m.name}</span>{m.bookingVisible===false?' · hidden from clients':''}</label>)}</fieldset>
   <label><input type="checkbox" checked={x.onlyScheduledTime!==false} onChange={e=>updateSession(x.id,{onlyScheduledTime:e.target.checked})}/> Only offer scheduled session start times for this service and team member</label>
   <label>Maximum customers per occurrence<input type="number" min={1} max={100} value={x.capacity} onChange={e=>updateSession(x.id,{capacity:Number(e.target.value)})}/></label>
   <label><input type="checkbox" checked={x.membershipCreditAllowed!==false} onChange={e=>updateSession(x.id,{membershipCreditAllowed:e.target.checked})}/> Membership session credit allowed</label>
  </div>
  <label className="sf-session-repeat-toggle"><input type="checkbox" checked={!!x.repeat}
   onChange={e=>updateSession(x.id,{repeat:e.target.checked?{
    frequency:'weekly',every:1,until:recurrenceEndDefault(x.date)
   }:null})}/>
   <span><b>Repeat this session</b><small>Automatically create bookable dates with their own seat limits.</small></span>
  </label>
  {x.repeat&&<div className="sf-session-recurrence-fields">
   <div className="sf-session-repeat-grid">
    <label>Repeat frequency<select value={x.repeat.frequency} onChange={e=>updateSession(x.id,{repeat:{...x.repeat,frequency:e.target.value}})}>
     <option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option>
    </select></label>
    <label>Repeat every <span className="sf-session-number-inline">
     <input type="number" min={1} max={12} step={1} value={x.repeat.every} onChange={e=>updateSession(x.id,{repeat:{...x.repeat,every:Number(e.target.value)}})}/>
     <span>{x.repeat.frequency==='daily'?'day(s)':x.repeat.frequency==='weekly'?'week(s)':'month(s)'}</span></span></label>
    <label>End date (inclusive)<input type="date" min={x.date} max={recurrenceMaxDate(x.date)} value={x.repeat.until}
     onChange={e=>updateSession(x.id,{repeat:{...x.repeat,until:e.target.value}})}/></label>
   </div>
   <p className="sf-session-repeat-description">
    {x.repeat.frequency==='daily'?'Repeat on the selected daily interval.':x.repeat.frequency==='weekly'?'Repeat on the same weekday as the first date.':'Repeat on the same day of the month; months without that date are skipped.'}
    {' '}Each date has {x.capacity} seats and its own remaining-slot count.
   </p>
   <div className="sf-session-series-preview"><CalendarDays size={17}/>
    <span>{safeOccurrenceCount(x)>0?<><b>{safeOccurrenceCount(x)} occurrence{safeOccurrenceCount(x)===1?'':'s'}</b> · First {x.date} · Last {x.repeat.until}</>:
     <>Review the repetition interval and end date before saving.</>}</span>
   </div>
  </div>}

  <p className="sf-session-capacity"><b>{sessionLeft(firstSeriesOccurrence(config,x.id)||x)}/{(firstSeriesOccurrence(config,x.id)||x).capacity} slots left</b> on the first occurrence · {sessionBookings((firstSeriesOccurrence(config,x.id)||x).id)} confirmed customer{sessionBookings((firstSeriesOccurrence(config,x.id)||x).id)===1?'':'s'}{x.repeat&&<> · Later dates have independent availability</>}</p>

 </div></SessionEditorDialog>)}
 <p className="muted sf-session-save-hint">To change a booked date, open <b>Schedule</b>, click the session and choose <b>Reschedule session</b>. This keeps customers and saves immediately. Use <b>Save business settings</b> for session setup changes.</p>
</section><section className="panel padded sf-settings-card" data-sf-settings-group="availability"><h2>Booking rules & sales</h2><BookingBlockoutSettings config={config} setConfig={setConfig}/><div className="sf-settings-booking-rule"><Clock size={20} aria-hidden="true"/><div><strong>Booking start intervals: {config.bookingInterval||15} minutes</strong><p>Customers can choose available start times on the selected interval. Same-day bookings begin at the next eligible mark, with no extra one-hour notice.</p><small>Existing appointments and scheduled group sessions retain their original times.</small></div></div><label>Booking interval<select value={config.bookingInterval||15} onChange={e=>setConfig({...config,bookingInterval:Number(e.target.value)})}>{[5,10,15,20,30,60].map(n=><option key={n} value={n}>Every {n} minutes</option>)}</select></label><label>Time between bookings (minutes)<input type="number" min="0" max="60" step="15" value={config.buffer} onChange={e=>setConfig({...config,buffer:+e.target.value})}/></label><label>Cancellation policy<textarea value={config.policy} onChange={e=>setConfig({...config,policy:e.target.value})}/></label><label>Checkout tax (%)<input type="number" min="0" max="20" step="0.01" value={config.tax} onChange={e=>setConfig({...config,tax:+e.target.value})}/></label><p className="muted">One configurable tax rate. Set the correct rate before recording sales; item-specific tax rules are not yet enabled.</p></section></div><section className="panel padded sf-settings-card" data-sf-settings-group="notifications"><h2>Booking approvals & notifications</h2>
{!supportBusinessName&&<DevicePushControls/>}<p className="muted">Use Require approval in the service catalog to choose which new bookings need approval before payment. Enable booking approval notifications to alert the owner and selected team reviewer. Each device must enable push separately above. Incoming requests also appear in the dashboard inbox. Email and SMS require their own provider setup; device push uses the configured push service.</p><label className="sf-toggle-row"><input type="checkbox" checked={config.bookingApprovalEnabled===true} onChange={e=>setConfig({...config,bookingApprovalEnabled:e.target.checked})}/> Enable booking approval notifications</label><label>Where should booking review notifications be sent?<select value={config.bookingApprovalReviewer||'owner'} disabled={!config.bookingApprovalEnabled} onChange={e=>setConfig({...config,bookingApprovalReviewer:e.target.value})}><option value="owner">Business owner (dashboard inbox)</option>{config.staff.map((s:Any)=><option translate="no" key={s.id} value={s.id}>{s.name} · Team reviewer</option>)}</select></label><div className="sf-notification-checkboxes"><label className="sf-toggle-row"><input type="checkbox" checked={config.bookingNotifyEmail===true} onChange={e=>setConfig({...config,bookingNotifyEmail:e.target.checked})}/> Send booking details and Accept/Decline link by email</label>
 <label className="sf-toggle-row"><input type="checkbox" checked={config.bookingNotifySms===true} onChange={e=>setConfig({...config,bookingNotifySms:e.target.checked})}/> Send booking details and Accept/Decline link by SMS (text message)</label></div>
 {config.bookingApprovalReviewer==='owner'||!config.bookingApprovalReviewer?<div className="sf-notification-contacts"><label>Owner notification email (optional override)<input type="email" autoComplete="email" maxLength={254} value={config.bookingNotifyOwnerEmail||''} placeholder="Leave blank to use your account email" onChange={e=>setConfig({...config,bookingNotifyOwnerEmail:e.target.value})}/></label><label>Owner mobile number (for text messages)<input type="tel" maxLength={16} placeholder="+18135550123" value={config.bookingNotifyOwnerPhone||''} onChange={e=>setConfig({...config,bookingNotifyOwnerPhone:e.target.value})}/></label></div>:<p className="muted">The designated team member's email and phone number can be edited under Your team below. Save these settings before testing delivery.</p>}
 <NotificationProviderStatus/>
 <p className="muted">Owners can review every request. Each signed-in team member can also approve or decline bookings assigned to their name in their workspace, even when notifications are off. After selecting a notification reviewer, save settings and you can also generate a private staff dashboard link. Pending requests do not hold the calendar until accepted. Clicking a received link does not approve automatically.</p><OwnerReviewInvite enabled={config.bookingApprovalEnabled===true} reviewer={config.bookingApprovalReviewer||'owner'} team={config.staff}/><div className="section-gap"><label className="sf-toggle-row"><input type="checkbox" aria-describedby="daily-payment-reminder-help" checked={config.dailyPaymentReminders!==false} onChange={e=>setConfig({...config,dailyPaymentReminders:e.target.checked})}/> Send daily payment reminder emails</label><p id="daily-payment-reminder-help" className="muted">One reminder per client each day after 9:00 AM Eastern for eligible unpaid sessions, memberships and packages. Reminders begin at least 24 hours after the payment request and stop when paid. Onsite payment choices are preserved.</p></div></section><section className="panel padded sf-settings-card" data-sf-settings-group="catalog"><h2>Service catalog <button className="outline" type="button" disabled={!!planBenefits&&config.services.length+productCount>=planBenefits.limits.services} title={planBenefits?'Your plan allows '+planBenefits.limits.services+' services and products combined':''} onClick={()=>{const id=crypto.randomUUID();setNewCatalogItem(id);setConfig({...config,services:[...config.services,{id,name:'New service',category:'Other',description:'',duration:30,durationUnit:'minutes',durationValue:30,maxSlots:1,price:0,paymentOptions:'both'}]});}}><Plus size={15}/> Add service type</button></h2><div className="sf-item-grid">{config.services.map((s:Any,i:number)=><ItemEditor key={s.id} title={s.name||"Service"} initialOpen={newCatalogItem===s.id} draft busy={busy} onSave={saveItemSettings} summary={<dl><dt>Type</dt><dd>{s.category}</dd><dt>Duration</dt><dd>{durationLabel(s)}</dd><dt>Price</dt><dd>{cash(s.price)}</dd><dt>Capacity</dt><dd>{s.maxSlots??1} · {s.shareTeamSlots?'Shared team slots':'One booking per team member'}</dd><dt>Default team</dt><dd>{config.staff.find((m:Any)=>m.id===s.defaultStaffId)?.name||'Client chooses'}</dd><dt>Payment</dt><dd>{s.paymentOptions==='online'?'Online':s.paymentOptions==='onsite'?'Onsite':'Online or onsite'}</dd><dt>Approval</dt><dd>{s.requiresApproval!==false?'Required':'Not required'}</dd><dt>Waiver</dt><dd>{s.requiresWaiver?'Required':'Not required'}</dd><dt>Visibility</dt><dd>{s.hiddenFromClients?'Hidden':'Public'}</dd></dl>}><div><strong>Service name</strong><input aria-label="Service name" value={s.name} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,name:e.target.value}:v)})}/></div><div><strong>Service type</strong><input aria-label={s.name+' service type'} value={s.category} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,category:e.target.value}:v)})}/></div><div><strong>Duration quantity</strong><input aria-label={s.name+' duration quantity'} type="number" min={(s.durationUnit||'minutes')==='minutes'?15:1} max={(s.durationUnit||'minutes')==='minutes'?480:(s.durationUnit||'minutes')==='hours'?8:365} step={(s.durationUnit||'minutes')==='minutes'?15:1} value={normalizedDuration(s).value} onChange={e=>{const unit=s.durationUnit||'minutes',v=+e.target.value;setConfig({...config,services:config.services.map((item:Any,j:number)=>j===i?{...item,durationValue:v,durationUnit:unit,duration:unit==='minutes'?v:unit==='hours'?v*60:0}:item)})}}/></div><div><strong>Duration unit</strong><select aria-label={s.name+' duration unit'} value={s.durationUnit||'minutes'} onChange={e=>{const unit=e.target.value,v=unit==='minutes'?30:1;setConfig({...config,services:config.services.map((item:Any,j:number)=>j===i?{...item,durationUnit:unit,durationValue:v,duration:unit==='minutes'?v:unit==='hours'?60:0}:item)})}}>{DURATION_UNITS.map(unit=><option key={unit} value={unit}>{unit==='days'?'Days':unit==='weeks'?'Weeks':unit==='months'?'Monthly (months)':unit==='years'?'Annually (years)':unit==='hours'?'Hours':'Minutes'}</option>)}</select></div><div><strong>Price ($)</strong><input aria-label={s.name+' price'} type="number" min="0" step="0.01" value={s.price} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,price:+e.target.value}:v)})}/></div><div><strong>Capacity and shared slots</strong><input aria-label={s.name+' maximum simultaneous slots'} type="number" min="1" max="20" step="1" value={s.maxSlots??1} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,maxSlots:+e.target.value}:v)})}/><label style={{display:"flex",alignItems:"center",gap:8,marginTop:8}}><input type="checkbox" checked={s.shareTeamSlots===true} aria-label={s.name+" shares team slots"} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,shareTeamSlots:e.target.checked}:v)})}/> Allow overlapping bookings with one team member</label><small>Bookings can overlap with the same team member when sharing is enabled for each service. The lowest capacity among overlapping services limits how many bookings the team member can take at once.</small></div><div><strong>Default team member</strong><select aria-label={s.name+' default team member'} value={s.defaultStaffId||''} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,defaultStaffId:e.target.value}:v)})}><option value="">Client chooses team</option>{config.staff.filter((m:Any)=>m.services.includes(s.id)).map((m:Any)=><option translate="no" key={m.id} value={m.id}>{m.name}{m.bookingVisible===false?' · hidden from clients':''}</option>)}</select></div><div><strong>Payment options</strong><select aria-label={s.name+' payment buttons'} value={s.paymentOptions||'both'} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,paymentOptions:e.target.value}:v)})}><option value="both">Make payment + Pay onsite</option><option value="online">Make payment</option><option value="onsite">Pay onsite</option></select></div><div><strong>Appointment approval</strong><label style={{display:"flex",alignItems:"center",gap:8,whiteSpace:"nowrap"}}><input type="checkbox" aria-label={s.name+" requires appointment approval"} checked={s.requiresApproval!==false} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,requiresApproval:e.target.checked}:v)})}/> Require approval</label></div><div><strong>Client visibility</strong><label><input type="checkbox" checked={s.hiddenFromClients===true} onChange={e=>setConfig({...config,services:config.services.map((v:Any,j:number)=>j===i?{...v,hiddenFromClients:e.target.checked}:v)})}/> Hide from clients</label></div><div><strong>Remove service</strong> <button type="button" className="outline" onClick={()=>removeCatalogService(s.id)}>Remove service</button></div></ItemEditor>)}</div>
<OwnerProducts serviceCount={config.services.length} onCount={setProductCount}/>

 </section><p className="muted section-gap" data-sf-settings-group="catalog">Payment buttons appear during customer booking. Make payment uses your connected online payment provider after approval; Pay onsite leaves payment due for collection at the business. Save settings to publish your choices.</p><p className="muted section-gap" data-sf-settings-group="catalog">Slots mean the maximum number of concurrent confirmed bookings for each service across your qualified team. Each individual staff member can still serve only one appointment at a time.</p><p className="muted section-gap" data-sf-settings-group="catalog">Minutes and hours reserve a calendar appointment (maximum 8 hours). Day, week, month and year services are enrolled and tracked in the Services section, without blocking all-day appointment slots or automatically charging customers.</p>{settingsTab==='team-access'&&<OwnerTeamSettings/>}<section className="panel padded sf-settings-card" data-sf-settings-group="team"><h2>Your team ({config.staff.length} / {teamLimit})</h2>
 <p className="muted">{currentPlan.toUpperCase()} plan. Standard limits: Free 1, Professional 3, Business 10. Each approved ad hoc request provides one additional business-specific slot without changing the plan. Existing team members are preserved if your allowance is later reduced.</p>
 <button type="button" className="outline" disabled={config.staff.length>=teamLimit} onClick={()=>{const id=crypto.randomUUID();setNewCatalogItem(id);setConfig({...config,staff:[...config.staff,{id,name:'New team member',bookingVisible:true,role:'Professional',notificationEmail:'',notificationPhone:'',initials:'NM',color:'blue',services:config.services.map((v:Any)=>v.id)}]});}}><Plus size={15}/> Add team member</button>
 {config.staff.length>=teamLimit&&<p role="status" className="notice section-gap">Team member allowance reached. You can request an extra team member below without upgrading or paying a subscription. Your existing team remains unchanged.</p>}
 <OwnerExtraTeamSeatRequest plan={currentPlan} teamLimit={teamLimit} onRefreshLimit={refreshTeamAllowance}/><div className="sf-item-grid">{config.staff.map((s:Any,i:number)=><ItemEditor key={s.id} title={s.name||"Team member"} initialOpen={newCatalogItem===s.id} draft busy={busy} onSave={saveItemSettings} summary={<><p>{s.role} · {s.bookingVisible===false?"Hidden from clients":"Visible to clients"}</p><p>{s.notificationEmail||"No notification email"}</p><p>{s.notificationPhone||"No SMS number"}</p><p>{config.services.filter((v:Any)=>s.services.includes(v.id)).map((v:Any)=>v.name).join(", ")||"No services assigned"}</p></>}><span>Team member name</span><input aria-label="Team member name" value={s.name} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,name:e.target.value,initials:e.target.value.split(' ').map(n=>n[0]).join('').slice(0,2)}:v)})}/><span>Role</span><input aria-label="Team member role" value={s.role} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,role:e.target.value}:v)})}/>
 <span className="sf-team-booking-visibility"><input type="checkbox" aria-label={'Hide '+s.name+' from client booking'} checked={s.bookingVisible===false} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,bookingVisible:!e.target.checked}:v)})}/> Hide from client booking</span><small>Hidden members are omitted from the client team dropdown. They remain available for private assignments and session hosting.</small>
 <span>Notification email</span><input aria-label="Notification email" type="email" maxLength={254} placeholder="team.member@example.com" value={s.notificationEmail||''} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,notificationEmail:e.target.value}:v)})}/>
 <span>Mobile number for SMS</span><input aria-label="Mobile number for SMS" type="tel" maxLength={16} placeholder="+18135550123" value={s.notificationPhone||''} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,notificationPhone:e.target.value}:v)})}/>
 <span>Services offered</span><div className="service-assign">{config.services.map((service:Any)=><div key={service.id} className="service-check"><input aria-label={s.name+' offers '+service.name} type="checkbox" checked={s.services.includes(service.id)} onChange={e=>setConfig({...config,staff:config.staff.map((v:Any,j:number)=>j===i?{...v,services:e.target.checked?[...v.services,service.id]:v.services.filter((id:string)=>id!==service.id)}:v)})}/><span translate="no">{service.name}</span></div>)}</div>
 <button type="button" className="outline" onClick={()=>setConfig({...config,staff:config.staff.filter((_:Any,j:number)=>j!==i)})}>Remove team member</button><small>Saving a removal closes their workspace and stops future workspace subscription renewals.</small></ItemEditor>)}</div></section><div className="settings-save sf-settings-save"><span className="muted" role="status"><CheckCircle2 size={16}/> {configDirty?'Unsaved changes — save when ready.':'All business settings saved.'}</span><button type="button" className="outline" disabled={busy||!configDirty} onClick={()=>{if(window.confirm('Discard all unsaved business settings changes?'))setConfig(JSON.parse(savedConfig));}}>Discard changes</button><button className="primary" disabled={busy} type="submit"><Check size={18}/>{busy?'Saving…':'Save business settings'}</button></div></div></div></form>}
<footer><span>Your bookings flow. You breathe.</span><span>SelahFlow · Smart booking & AI receptionist.</span></footer></main></div>
{toast&&<div role="status" className="toast"><CheckCircle2 size={18}/>{toast}<button className="icon-btn" onClick={()=>setToast('')} aria-label="Dismiss"><X size={16}/></button></div>}
{appointmentDetail&&<div className="sf-roster-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setAppointmentDetail(null);}}>
 <section id="sf-owner-appointment-dialog" tabIndex={-1} className="sf-roster-dialog" role="dialog" aria-modal="true" aria-labelledby="sf-appointment-detail-title">
 <header className="sf-roster-header"><div><span className="sf-roster-eyebrow"><CalendarDays size={15}/> {appointmentDetail.bookingRequest?'PRIVATE BOOKING REQUEST':'PRIVATE BUSINESS APPOINTMENT'}</span><h2 id="sf-appointment-detail-title">{appointmentDetail.services?.join(' + ')||'Appointment'}</h2><p>{appointmentDetail.date} · {timeLabel(appointmentDetail.start)} · {config.staff.find((v:Any)=>v.id===appointmentDetail.staff)?.name||'Team member'}</p></div><button type="button" className="sf-roster-close" aria-label="Close appointment details" onClick={()=>setAppointmentDetail(null)}><X size={20}/></button></header>
 <div style={{padding:24,display:'grid',gap:16}}>
 <h3><span translate="no">{appointmentDetail.name}</span> <span className={'status '+String(appointmentDetail.status).toLowerCase().replace(' ','-')}>{appointmentDetail.status}</span></h3>
 {!appointmentDetail.bookingRequest&&<AttendanceActions key={appointmentDetail.id} appointment={appointmentDetail} busy={busy} onStatus={(a,s)=>void status(a,s)}/>}
 {!appointmentDetail.clientProfileDeleted&&['Confirmed','Scheduled'].includes(appointmentDetail.status)&&<WhatsAppShare key={appointmentDetail.id} name={appointmentDetail.name} phone={appointmentDetail.phone} confirmation={config.name+' · Booking confirmation\n'+appointmentDetail.name+' · '+appointmentDetail.services.join(', ')+'\n'+appointmentDetail.date+' at '+timeLabel(appointmentDetail.start)+' Eastern time\nStatus: '+appointmentDetail.status}/>}
 {view==='Calendar'&&!appointmentDetail.clientProfileDeleted&&['Confirmed','Scheduled','Checked in','Checked-in','Completed','Attended','No-show'].includes(appointmentDetail.status)&&(appointmentDetail.date<rosterClock.date||(appointmentDetail.date===rosterClock.date&&Number(appointmentDetail.start)+Number(appointmentDetail.duration)<=rosterClock.minutes))&&<CalendarMembershipCredit key={appointmentDetail.id} visit={appointmentDetail} onSaved={async message=>{await refresh();setAppointmentDetail(null);setToast(message);}}/>}
 {view==='Calendar'&&<button type="button" className="outline" disabled={busy} onClick={()=>void deleteOwnerBooking(appointmentDetail)}>{appointmentDetail.bookingRequest?'Delete booking request':'Delete appointment'}</button>}
 {scheduleDeleteError&&<p className="alert" role="alert">{scheduleDeleteError}</p>}
 {appointmentDetail.memberNumber&&<p><strong>Member ID:</strong> <span translate="no">{appointmentDetail.memberNumber}</span></p>}
 {appointmentDetail.dateOfBirth&&<p><strong>Date of birth:</strong> {appointmentDetail.dateOfBirth}</p>}
 <p><strong>Booking reference:</strong> {appointmentDetail.id}</p>
 <p><strong>Email:</strong> {appointmentDetail.email?<a translate="no" href={'mailto:'+appointmentDetail.email}>{appointmentDetail.email}</a>:'Not provided'}</p>
 <p><strong>Phone:</strong> {appointmentDetail.phone?<a translate="no" href={'tel:'+appointmentDetail.phone}>{appointmentDetail.phone}</a>:'Not provided'}</p>
 <p><strong>Service:</strong> {appointmentDetail.services?.join(' + ')}</p>
 <p><strong>Quoted price:</strong> {cash(appointmentDetail.price||0)}</p>
 <p><strong>Duration:</strong> {appointmentDetail.duration} minutes</p>
 {appointmentDetail.waiverFollowup&&<p role="status">{appointmentDetail.waiverFollowup.status==='signed'?'Waiver signed after booking.':'Waiver pending · Signing link requested by email.'}</p>}
 {!appointmentDetail.bookingRequest&&<OwnerOnsitePayment appointment={appointmentDetail} config={config} onChanged={async()=>{await refresh();setAppointmentDetail(null);}}/>}{appointmentDetail.customAnswers&&Object.keys(appointmentDetail.customAnswers).length>0&&<div><h3>Booking questions</h3>{Object.entries(appointmentDetail.customAnswers).map(([question,answer])=><p key={question}><strong>{appointmentDetail.customFieldLabels?.[question]||config.bookingCustomFields?.find((field:Any)=>field.id===question)?.label||question}:</strong> {String(answer)}</p>)}</div>}
 </div></section></div>}
  {rescheduling&&<div className="sf-roster-overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!rescheduleBusy)setRescheduling(null);}}><section id="sf-reschedule-dialog" className="sf-roster-dialog sf-session-reschedule-panel" role="dialog" aria-modal="true" aria-labelledby="sf-reschedule-title" tabIndex={-1}>
   <div className="sf-session-reschedule-heading">
    <div><span>KEEP ALL REGISTERED CUSTOMERS</span><h3 id="sf-reschedule-title">Change this session’s schedule</h3>
     <p>The customers' booking IDs, answers, payment records and attendance history are preserved. Current attendees and pending requests follow the new session date and time.</p></div>
    <button type="button" className="outline" disabled={rescheduleBusy} onClick={()=>setRescheduling(null)} aria-label="Close session reschedule editor"><X size={16}/></button>
   </div>
   <p className="notice">Selected session: {rescheduling.sourceDate} · {timeLabel(rescheduling.expectedStart)} Eastern. Only this occurrence changes.</p>
   <div className="sf-session-input-grid sf-session-reschedule-grid">
    <label>New date<input type="date" value={rescheduling.date} onChange={e=>setRescheduling((v:Any)=>({...v,date:e.target.value}))}/></label>
    <label>New start time (Eastern)<input type="time" step={900} value={String(Math.floor(rescheduling.start/60)).padStart(2,'0')+':'+String(rescheduling.start%60).padStart(2,'0')}
     onChange={e=>{const [h,m]=e.target.value.split(':').map(Number);if(Number.isFinite(h)&&Number.isFinite(m))setRescheduling((v:Any)=>({...v,start:h*60+m}));}}/></label>
    <label>Service<select value={rescheduling.service} onChange={e=>{
     const service=e.target.value;
     setRescheduling((v:Any)=>({...v,service,staff:config.staff.some((team:Any)=>team.id===v.staff&&team.services.includes(service))?v.staff:(config.staff.find((team:Any)=>team.services.includes(service))?.id||v.staff)}));
    }}>{config.services.filter((service:Any)=>['minutes','hours'].includes(service.durationUnit||'minutes')&&service.duration<=480).map((service:Any)=><option translate="no" key={service.id} value={service.id}>{service.name}</option>)}</select></label>
    <label>Assigned team member<select value={rescheduling.staff} onChange={e=>setRescheduling((v:Any)=>({...v,staff:e.target.value}))}>
     {config.staff.filter((member:Any)=>member.services.includes(rescheduling.service)).map((member:Any)=><option translate="no" key={member.id} value={member.id}>{member.name}</option>)}
    </select></label>
    <div className="sf-session-capacity-preserved">
     <b>Session capacity: {rescheduling.expectedCapacity} total seats</b>
     <small>Moving a session to another team member keeps the same capacity, booked customers and remaining slots.</small>
     <label className="sf-session-capacity-edit-toggle"><input type="checkbox" checked={rescheduling.capacityEdited===true}
      onChange={e=>setRescheduling((v:Any)=>({...v,capacityEdited:e.target.checked,
       capacity:e.target.checked?v.capacity:v.expectedCapacity}))}/>
      <span>Change customer capacity separately</span>
     </label>
     {rescheduling.capacityEdited&&<label>New total customer capacity<input type="number" min={1} max={100}
      value={rescheduling.capacity} onChange={e=>setRescheduling((v:Any)=>({...v,capacity:Number(e.target.value)}))}/></label>}
    </div>
   </div>
   <div className="sf-session-retained-summary"><Users size={16}/>
    <span><strong>{sessionBookings(rescheduling.sessionId)} confirmed customers retained</strong>
     · {Math.max(0,(rescheduling.capacityEdited?rescheduling.capacity:rescheduling.expectedCapacity)-sessionBookings(rescheduling.sessionId))}/{rescheduling.capacityEdited?rescheduling.capacity:rescheduling.expectedCapacity} slots left after transfer</span></div>
   {rescheduleError&&<p className="sf-session-reschedule-error" role="alert">{rescheduleError}</p>}
   <div className="sf-session-reschedule-actions">
    <button type="button" className="primary" disabled={rescheduleBusy} onClick={()=>void saveSessionReschedule()}>
     <Check size={16}/>{rescheduleBusy?'Updating bookings…':'Save new session schedule · keep customers'}
    </button>
    <button type="button" className="outline" disabled={rescheduleBusy} onClick={()=>setRescheduling(null)}>Cancel</button>
   </div>
   <p className="sf-session-reschedule-footnote">Session capacity counts belong to the original session ID, not the assigned team member. Capacity changes only when you explicitly choose to edit it. Customers are not automatically emailed; inform them of changed dates, times, or coaches. Payments are not changed.</p>
  </section></div>}
{rosterSelection&&<div className="sf-roster-overlay" onMouseDown={e=>{if(e.target===e.currentTarget)setRosterSelection(null);}}>
 <section id="sf-owner-roster-dialog" tabIndex={-1} className="sf-roster-dialog" role="dialog" aria-modal="true" aria-labelledby="sf-roster-title" aria-describedby="sf-roster-description">
  <header className="sf-roster-header">
   <div><span className="sf-roster-eyebrow"><Users size={15}/> PRIVATE BUSINESS SESSION ROSTER</span>
    <h2 id="sf-roster-title">{selectedRosterSession?(selectedRosterSession.serviceName||config.services.find((v:Any)=>v.id===selectedRosterSession.service)?.name||'Bookable session'):'Session not found'}</h2>
    <p id="sf-roster-description">{rosterSelection.date} · {selectedRosterSession?timeLabel(selectedRosterSession.start):'—'} Eastern · {selectedRosterSession?(selectedRosterSession.staffName||config.staff.find((v:Any)=>v.id===selectedRosterSession.staff)?.name||'Team member'):'—'}</p>
   </div>
   <button type="button" className="sf-roster-close" aria-label="Close session roster" onClick={()=>setRosterSelection(null)}><X size={20}/></button>
  </header>
  {selectedRosterSession&&selectedSessionRoster?<div className="sf-roster-content">
   {!selectedRosterSession.archived&&<><label className="sf-toggle-row" style={{marginBottom:8}}><input type="checkbox" checked={selectedRosterSession.manuallyFull===true} disabled={busy} onChange={e=>void toggleSessionFull(e.target.checked)}/> Mark session as full</label>
   <p className="muted" style={{marginBottom:16}}>Saves immediately for this date only. The session stays visible and existing customers keep their bookings. Uncheck to reopen available seats.</p>
   <div style={{display:'flex',gap:10,flexWrap:'wrap',marginBottom:16}}>
 <button type="button" className="primary" disabled={busy||selectedSessionRoster.remaining<=0} onClick={()=>setRosterAddOpen(v=>!v)}><Plus size={16}/> Add customer</button>
 <small style={{alignSelf:'center'}}>{selectedSessionRoster.remaining<=0?'Session is full':'Add a customer directly to this session'}</small>
 </div>
 </>}
 {rosterAddOpen&&<form onSubmit={e=>{e.preventDefault();void addRosterCustomer();}} style={{display:'grid',gap:10,marginBottom:18}}>
 <OwnerBookingClientFields slug={publicSlug} client={rosterClient} setClient={setRosterClient} setAnswers={setRosterAnswers} setLookup={setRosterLookup}/>
 {!rosterIsPast&&rosterClient.membership&&<label className="sf-toggle-row"><input type="checkbox" checked={rosterWeekly} onChange={e=>setRosterWeekly(e.target.checked)}/> Override weekly limit for this session</label>}
 <label>Coupon code (optional)<input maxLength={40} value={rosterCoupon} onChange={e=>setRosterCoupon(e.target.value)}/></label>
 {rosterIsPast&&<fieldset>
  <legend>Past session</legend>
  <p>This records the visit on its original date without charging the client or sending a booking confirmation.</p>
  {rosterCredit.covered&&<label className="sf-toggle-row"><input type="checkbox" checked={rosterUseCredit} onChange={e=>setRosterUseCredit(e.target.checked)}/> Check in and use 1 current membership session</label>}
  {rosterLookup==='loaded'&&!rosterCredit.covered&&<p>{rosterCredit.message} You can still record this visit.</p>}
  <label>Note (optional)<input minLength={5} maxLength={500} value={rosterOverrideReason} onChange={e=>setRosterOverrideReason(e.target.value)}/></label>
 </fieldset>}
 <RegistrationFields config={config} form="booking" customOnly sessionId={selectedRosterSession.id} serviceIds={[selectedRosterSession.service]} values={{}} answers={rosterAnswers} onValue={()=>{}} onAnswer={(id,value)=>setRosterAnswers(a=>({...a,[id]:value}))}/>
 {rosterService?.requiresWaiver===true&&<div>
  <label className="sf-toggle-row"><input type="checkbox" checked={rosterWaiverEmail??rosterIsPast} disabled={busy} onChange={e=>setRosterWaiverEmail(e.target.checked)}/> Email a waiver signing link</label>
  <small className="muted">If a signed waiver is missing, send a private link to the email above. Leave unchecked to require a signed waiver before adding the customer.</small>
 </div>}
 {rosterError&&<p className="sf-session-reschedule-error" role="alert">{rosterError}</p>}
 <button type="submit" className="primary" disabled={busy||!rosterClient.name.trim()||!rosterClient.email.trim()||!!rosterClient.memberNumber&&rosterLookup!=='loaded'}>{busy?'Saving…':'Confirm and add customer'}</button>
 </form>}
 <div className="sf-roster-metrics">
    <div><small>Customers registered</small><b>{selectedSessionRoster.booked}</b></div>
    <div><small>Available seats</small><b>{selectedSessionRoster.remaining}/{selectedSessionRoster.capacity}</b></div>
   </div>
   {selectedSessionRoster.clients.length?<div className="sf-roster-list" role="list">
    {selectedSessionRoster.clients.map((client:Any,i:number)=>{
     const booking=scheduleById.get(client.bookingId);
     const isAppointment=booking&&!booking.bookingRequest;
     return <article className="sf-roster-client" role="listitem" key={client.bookingId||i}>
     {isAppointment&&<><OwnerOnsitePayment appointment={booking} config={config} onChanged={refresh}/><AttendanceActions appointment={booking} busy={busy} onStatus={(a,s)=>void status(a,s)}/></>}
     <div className="sf-roster-client-top"><div><strong>{i+1}. <span translate="no">{client.name}</span></strong><span className="sf-roster-status">{client.status}</span></div><small>Booking #{client.bookingId.slice(0,8)}</small></div>
     {isAppointment&&!['Cancelled','Declined'].includes(client.status)&&<button type="button" className="outline" disabled={busy} style={{margin:'12px 0',minHeight:42}} onClick={()=>void removeRosterCustomer(client)}>Cancel booking</button>}
     {view==='Calendar'&&booking&&<button type="button" className="outline" onClick={()=>{setRosterSelection(null);openAppointmentDetail(booking);}}>{booking.bookingRequest?'View request':'View appointment'}</button>}
     {view==='Calendar'&&booking&&<button type="button" className="outline" disabled={busy} onClick={()=>void deleteOwnerBooking(booking)}>{booking.bookingRequest?'Delete booking request':'Delete this appointment'}</button>}
     <dl className="sf-roster-client-details">
      <div><dt>Email</dt><dd>{client.email?<a translate="no" href={'mailto:'+client.email}>{client.email}</a>:'Not provided'}</dd></div>
      <div><dt>Phone</dt><dd>{client.phone?<a translate="no" href={'tel:'+client.phone}>{client.phone}</a>:'Not provided'}</dd></div>
      <div><dt>Service</dt><dd>{client.services.join(', ')||'Session service'}</dd></div>
      <div><dt>Quoted price</dt><dd>{client.quotedPrice===null?'Not quoted':cash(client.quotedPrice)}</dd></div>
     </dl>
     {Object.keys(client.customAnswers||{}).length>0&&<div className="sf-roster-answers">
      <b>Booking questions</b>
      {Object.entries(client.customAnswers).map(([id,value])=><p key={id}>
       <span>{client.customFieldLabels?.[id]||config.bookingCustomFields?.find((field:Any)=>field.id===id)?.label||id}: </span>
       {typeof value==='boolean'?(value?'Yes':'No'):String(value||'—')}
      </p>)}
     </div>}
    </article>;})}
   </div>:<p className="sf-roster-empty">No bookings or requests for this session.</p>}
   {scheduleDeleteError&&<p className="alert" role="alert">{scheduleDeleteError}</p>}
   <div className="sf-roster-actions">
    <button type="button" className="primary" onClick={()=>{setRosterSelection(null);setView('Clients');}}><Users size={16}/> Open client directory</button>
    {selectedRosterSession.archived?<button type="button" className="outline" disabled={busy} onClick={async()=>{
     if(!window.confirm('Delete this date from calendar history? Client appointment records are kept.'))return;
     if(await action({action:'delete_archived_occurrence',sessionId:selectedRosterSession.id,date:selectedRosterSession.date})){setRosterSelection(null);await refresh();}
    }}>Delete this session date</button>:<button type="button" className="outline" onClick={()=>{const session=selectedRosterSession;setRosterSelection(null);openSessionReschedule(session,true);}}><CalendarDays size={16}/> Reschedule session</button>}
   </div>
  </div>:<div className="sf-roster-content"><p>This session was changed or removed. Refresh your calendar to see its latest schedule.</p></div>}
 </section>
</div>}
{calendarAction&&<TeamCalendarDialog onClose={()=>setCalendarAction(null)}><TeamCalendar owner config={config} appointments={appointments} timeOff={config.teamTimeOff||[]} initialDate={calendarAction.date} initialStaff={calendarAction.staff} initialStart={calendarAction.start} onChanged={refresh}/></TeamCalendarDialog>}
{modal&&<div className="modal-backdrop"><section id="sf-owner-booking-dialog" tabIndex={-1} className="booking-modal" role="dialog" aria-modal="true" aria-labelledby="booking-title"><div className="modal-header"><div><div className="eyebrow">{portal?'CLIENT BOOKING PREVIEW':'CREATE A BOOKING'}</div><h2 id="booking-title">{booked?'You’re on the calendar.':portal?config.name:'Create a booking.'}</h2></div><button className="icon-btn" onClick={()=>setModal(false)} aria-label="Close booking"><X/></button></div>{booked?<div className="booking-success"><span className="success-icon"><Check size={32}/></span><h2>Appointment saved</h2><p>{selections.map((s:Any)=>s.name).join(' + ')}</p><b>{date} at {timeLabel(slot!)} · {config.staff.find((s:Any)=>s.id===provider)?.name}</b><p>{bookedCovered||bookedMembershipUsage?'Covered by membership · No separate payment due':cash(savedBookingPrice??price)+' · Payment arranged with the business'}</p>{bookedMembershipUsage&&<p role="status">Checked in · 1 membership session deducted · {bookedMembershipUsage.remaining} sessions remaining.</p>}{bookedWaiverPending&&<p role="status">Waiver pending · A private signing link is queued for the client’s email. The visit is saved; the waiver has not been signed yet.</p>}<small>Reference: {booked.slice(0,8).toUpperCase()}<br/>No payment has been taken by this form. Check the booking record and payment status before requesting payment.</small><button className="primary" onClick={()=>setModal(false)}>Back to workspace</button></div>:<><div className="steps">{['Services','Time & team','Your details'].map((s,i)=><div className={step===i+1?'current':step>i+1?'done':''} key={s}><span>{step>i+1?<Check size={14}/>:i+1}</span>{s}</div>)}</div><div className="modal-body" tabIndex={-1}>{error&&<div className="notice error" role="alert">{error}</div>}{step===1&&<><h3>What are we doing today?</h3><p className="muted">Choose one service per booking.</p><div className="booking-services">{config.services.map((s:Any)=><button disabled={isTermUnit(s.durationUnit||'minutes')} className={selected.includes(s.id)?'booking-service picked':'booking-service'} key={s.id} onClick={()=>setSelected([s.id])}><span className="select-check">{selected.includes(s.id)&&<Check size={14}/>}</span><div><b translate="no">{s.name}</b><small>{durationLabel(s)} · {s.description}{isTermUnit(s.durationUnit||'minutes')?' · Enroll via Services tab':''}</small></div><b>{cash(s.price)}</b></button>)}</div></>}{step===2&&<><h3>Find your perfect time.</h3><label>Team member<select value={provider} onChange={e=>{setProvider(e.target.value);setSlots([]);setOwnerEarliestStart(null);setOwnerFirstAvailable(null);setSlot(null);}}><option value="">Choose a team member</option>{eligible.map((s:Any)=><option translate="no" value={s.id} key={s.id}>{s.name} · {s.role}</option>)}</select></label>{!eligible.length&&<div className="notice">No team member offers all selected services. Go back and change your selection.</div>}{!portal&&<fieldset><legend>Owner booking date</legend><label className="sf-toggle-row"><input type="checkbox" checked={pastBooking} onChange={e=>{setPastBooking(e.target.checked);setSlots([]);setSlot(null);slotRequest.current++;if(e.target.checked&&date>easternClock().date)setDate(easternClock().date);}}/> Record a booking that already took place</label>{pastBooking&&<><p>Choose a past date and an ended time slot. No payment is collected. Service eligibility and capacity still apply. If a required waiver is missing, the visit is saved and a private signing link is emailed to the client.</p></>}</fieldset>}<label>Booking date<input type="date" min={pastBooking&&!portal?undefined:today()} max={pastBooking&&!portal?easternClock().date:undefined} value={date} onChange={e=>{setDate(e.target.value);setSlots([]);setOwnerEarliestStart(null);setOwnerFirstAvailable(null);setSlot(null);}}/></label><button className="outline full" disabled={!provider||busy} onClick={()=>getSlots()}>{busy?'Checking…':slots.length?'Refresh available times':'Check available times'}</button><div className="slot-grid">{slots.map(t=><button className={slot===t?'picked':''} key={t} type="button" aria-pressed={slot===t} onClick={()=>{slotRequest.current++;setSlot(t);setError('');setStep(3);}}>{slot===t&&<Check size={16} aria-hidden="true"/>}{timeLabel(t)}</button>)}</div>{ownerFirstAvailable!==null&&<div className="sf-booking-earliest-note"><Clock size={17}/><div><b>First available booking: {timeLabel(ownerFirstAvailable)} Eastern</b>{ownerEarliestStart!==null&&<p>Next possible 15-minute mark: {timeLabel(ownerEarliestStart)}. No automatic one-hour waiting period.</p>}</div></div>}<p className="muted">Eastern time · Includes a {config.buffer}-minute preparation buffer. If no times appear, try another date or team member.</p></>}{step===3&&<form id="booking-form" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const d=await action({action:'book',couponCode:String(f.get('ownerCoupon')||''),key:ownerBookingKey.current,pastSessionOverride:pastBooking&&!portal,overrideReason:pastBooking&&!portal?'Owner recorded a past booking'+(pastBookingReason.trim()?': '+pastBookingReason.trim():''):undefined,weeklyOverride:!portal&&f.get('weeklyOverride')==='on',applyPastMembership:pastBooking&&!portal&&f.get('applyPastMembership')==='on',memberNumber:f.get('memberNumber'),dateOfBirth:f.get('dateOfBirth'),name:f.get('name'),email:f.get('email'),phone:f.get('phone'),staff:provider,date,start:slot,services:selected,customAnswers:ownerAnswers,channel:portal?'Booking portal':'Front desk',expectedPrice:price,expectedDuration:duration},setError);if(d){setBookedMembershipUsage(d.membershipUsage||null);setSavedBookingPrice(d.chargedPrice??null);setBookedCovered(d.membershipCovered===true);setBookedWaiverPending(d.waiverFollowup?.status==='pending');setBooked(d.id);await refresh();}}}><h3>A few details and you’re all set.</h3><label>Coupon code (optional)<input name="ownerCoupon" maxLength={40}/></label>{pastBooking&&!portal&&<label>Past booking note (optional)<input maxLength={450} value={pastBookingReason} onChange={e=>setPastBookingReason(e.target.value)}/><small>The original session date and your owner override are recorded automatically.</small></label>}<OwnerBookingClientFields slug={publicSlug} client={ownerClient} setClient={setOwnerClient} setAnswers={setOwnerAnswers} setLookup={setOwnerClientLookup}/>{!portal&&ownerClient.memberNumber&&!pastBooking&&<label><input type="checkbox" name="weeklyOverride"/> Override weekly limit for this session</label>}{pastBooking&&!portal&&ownerClient.membership?.pastCreditAvailable&&<label className="consent"><input key={ownerClient.memberNumber} type="checkbox" name="applyPastMembership" checked={applyOwnerMembership} onChange={e=>setApplyOwnerMembership(e.target.checked)}/><span>Use 1 membership session and mark this past visit Checked in. This deducts from the current available balance, including visits before activation or outside the weekly schedule. If credits cannot be applied, nothing is saved. Uncheck to record without a deduction.</span></label>}<RegistrationFields config={config} form="booking" customOnly sessionId={slot===null?null:findBookingSession(config,date,provider,selections,slot)?.id||null} serviceIds={selected} values={{}} answers={ownerAnswers} onValue={()=>{}} onAnswer={(id,value)=>setOwnerAnswers(a=>({...a,[id]:value}))}/><div className="booking-summary"><b>{selections.map((s:Any)=>s.name).join(' + ')}</b><p>{date} · {timeLabel(slot!)} · {duration} minutes</p><p>{config.staff.find((s:Any)=>s.id===provider)?.name} · <span translate="no">{config.name}</span></p><b>{cash(processingFeeQuote(Math.round(ownerQuote.price*100),config.processingFeeEnabled?config.processingFeeBps:0).totalCents/100)} · {ownerQuote.covered?'Covered by membership':'Payment arranged with the business'}</b>{ownerQuote.message&&<p role="status">{ownerQuote.message}</p>}{ownerQuote.covered&&<p>1 membership session · {ownerQuote.remaining} sessions remaining before this visit. Availability is verified again when saving.</p>}<p>Service quote. This form does not collect an online payment. {pastBooking&&!portal&&ownerClient.memberNumber?'When Use 1 membership session is checked, the covered visit has no separate service charge.':''}</p></div><label className="consent"><input type="checkbox" required/> <span>I confirm these appointment details and accept the policy: {config.policy}</span></label><p className="muted">This form does not include marketing consent. Booking notifications depend on the business notification settings.</p></form>}</div><div className="modal-footer"><div>{step===2&&<p role="status">{slot===null?'Select a time above to continue to client details.':'Selected: '+timeLabel(slot)+' · Continue to client details.'}</p>}<b>{cash(processingFeeQuote(Math.round((step===3?ownerQuote.price:price)*100),config.processingFeeEnabled?config.processingFeeBps:0).totalCents/100)}</b>{step===3&&ownerQuote.covered&&<small>Covered by membership</small>}<small>{duration} minutes · {selected.length} service{selected.length!==1?'s':''}</small></div><div className="button-row">{step>1&&<button className="outline" onClick={()=>setStep(step-1)}>Back</button>}{step<3?<button className="primary" disabled={step===1?!selected.length:slot===null} onClick={()=>setStep(step+1)}>Continue</button>:<button className="primary" type="submit" form="booking-form" disabled={busy||!!ownerClient.memberNumber&&ownerClientLookup!=='loaded'}>{busy?'Saving…':'Confirm appointment'}</button>}</div></div></>}</section></div>}
<BusinessAssistant hidden={mobile||modal} slug={publicSlug} name={reportBusinessName||config.name} open={chat} onOpenChange={setChat} onHandoff={async message=>!!await action({action:'handoff',message})}/>
</div>;
}
function Stat({title,value,sub,icon,onClick}:{title:string,value:Any,sub:string,icon:Any,onClick:()=>void}){return <button type="button" className="stat sf-stat-action" onClick={onClick}><span className="sf-stat-title"><span>{title}</span><span className="stat-icon">{icon}</span></span><strong>{value}</strong><span className="sf-stat-description">{sub}</span><span className="sf-stat-link">View details <ArrowUpRight size={14} aria-hidden="true"/></span></button>}
