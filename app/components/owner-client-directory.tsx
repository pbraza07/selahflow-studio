'use client';
import PlayerWeeklyOverride from './player-weekly-override';
import CreditCarryover from './credit-carryover';
import MembershipPause from './membership-pause';
import ClientMembershipBilling from './client-membership-billing';
import OwnerMemberships from './owner-memberships';
import ClientCardPayments,{type CardPayments} from './client-card-payments';
import AttendanceActions from './attendance-actions';
import {distinctImportedFields} from '../../server/current-profile-questions.mjs';
import ExcelDownload from './excel-download';
import ExpandableDetailsGroup from './expandable-details-group';
import OwnerHistory from './owner-history';
import OwnerBookingStatus,{type DeleteOwnerBooking} from './owner-booking-status';
import SortableTable from './sortable-table';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {ArrowLeft,CalendarDays,CheckCircle2,ChevronRight,Download,Upload,RefreshCw,Search,Users,UserPlus,Pencil,Trash2,RotateCcw,ArchiveRestore} from 'lucide-react';
import ClientEditor,{type ClientDetails} from './client-editor';
import MembershipBadge,{type MembershipBadgeDesign} from './membership-badge';
import {membershipDisplayStatus} from '../../server/member-badge-state.mjs';
import {timeLabel} from '../../lib/defaults';
import {registrationFieldCatalog,filterRegistrationClients} from '../../server/client-registration-filters.mjs';
import {displayAnswer,dateOnly} from '../../server/client-registration-fields.mjs';

type Answer={id:string;label:string;value:string|boolean;type?:string};
type MembershipAttendance={attended:number;noShows:number;other:number;balanceDifference:number};
type MembershipDetails={registeredAt?:string|null;paidThrough?:string|null;lastPaidAt?:string|null;interval?:string;priceCents?:number;sessionsIncluded?:number;sessionsUsed?:number};
type FormField={id:string;label:string;type:string;options?:string[]};
type ClientCoupon={code:string;discountAmountUSD:number;duration?:string};
export type Visit={membershipCredits?:{plan:string;periodStart:string|null;scope:string}[];sample?:boolean;bookingRequest?:boolean;paymentEmailStatus?:string;paymentEmailAt?:string;coupon?:ClientCoupon|null;
 paymentTracking?:string;bookingTimeline?:{status:string;at:string|null}[];id:string;date:string;time:number;duration:number;serviceNames:string[];serviceTypes:string[];
 staff:string;status:string;attended:boolean;sessionType:string;quotedPrice:number;
 answers?:Answer[];originalAnswers?:Answer[];customerName?:string;customerEmail?:string;customerPhone?:string;customerMemberNumber?:string;dateOfBirth?:string;firstName?:string;lastName?:string;
 originalSubmission?:{customerName:string;customerEmail:string;customerPhone:string;customAnswers?:Record<string,string|boolean>}|null;submittedAt?:string|null;policyAccepted?:boolean;policyAcceptedAt?:string|null;
};
type Client={ownerNote?:string;ownerNoteUpdatedAt?:string|null;currentQuestions?:Answer[];cardPayments?:CardPayments;balances?:{id:string;name:string;status:string;used:number;left:number;total:number;recurring:boolean;attendance?:MembershipAttendance;periodAttended?:number|null;canPause?:boolean;pausedCreditUntil?:string|null;stripeBilling?:boolean;billingAmount?:number;billingInterval?:string;billingIntervalCount?:number;weeklySessions?:number|null;weeklyOverride?:boolean;carryCreditCount?:number;carryCredit?:boolean;periodEnd?:string;nextDate:string|null;nextTotal:number|null}[];enrollmentIds?:string[];paymentEmails?:number;membershipCoupons?:(ClientCoupon&{membershipId:string;planName:string})[];idUsesSequence?:boolean;
 membershipBadge?:MembershipBadgeDesign|null;memberNumber?:string;membershipName?:string;membershipStatus?:string;membershipAnswers?:Answer[];membershipDetails?:MembershipDetails;membershipRegistration?:{name:string;firstName:string;lastName:string;email:string;phone:string;dateOfBirth:string;memberNumber:string};dateOfBirth?:string;
 id:string;firstName?:string;lastName?:string;editToken?:string;previousMemberNumbers?:string[];profileUpdatedAt?:string;name:string;email:string;phone:string;bookedSessions:number;attendedSessions:number;
 attendanceDays:string[];serviceTypes:string[];serviceNames:string[];latestDate:string;history:Visit[];notes?:string;importColumns?:Record<string,string|boolean>;registrationAnswers?:Record<string,string|boolean>;registrationFieldLabels?:Record<string,string>;managed?:boolean;firstBooking?:Visit|null;latestBookingAnswers?:Answer[];
};
const humanDate=(date:string)=>date?new Date(date+'T12:00:00Z').toLocaleDateString('en-US',
 {month:'short',day:'numeric',year:'numeric',timeZone:'UTC'}):'—';
const noteTime=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',timeZoneName:'short'});
function ClientNote({client,onSave,onReload}:{client:Client;onSave:(note:string,expectedUpdatedAt:string|null)=>Promise<void>;onReload:()=>void}){
 const savedText=client.ownerNote??'';
 const savedAt=client.ownerNoteUpdatedAt??null;
 const [draft,setDraft]=useState<{text:string;basedOn:string|null}|null>(null);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 async function save(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  if(!draft||saving||draft.text.trim()===savedText)return;
  setSaving(true);
  setError('');
  try{await onSave(draft.text,draft.basedOn);setDraft(null);}
  catch(error){setError((error as Error).message);}
  finally{setSaving(false);}
 }
 return <form className="sf-client-note" onSubmit={save}>
  <label>Note
   <textarea aria-label={'Note for '+client.name} rows={3} maxLength={1000} value={draft?.text??savedText} disabled={saving}
    onChange={event=>setDraft({text:event.target.value,basedOn:draft?draft.basedOn:savedAt})}/>
  </label>
  <div className="sf-client-note-actions">
   <button type="submit" className="outline" disabled={saving||!draft||draft.text.trim()===savedText}>{saving?'Saving…':'Save note'}</button>
   {draft&&<button type="button" className="outline" disabled={saving} onClick={()=>{setDraft(null);setError('');onReload();}}>Discard changes</button>}
   {savedAt&&<small role="status">Last saved <time dateTime={savedAt}>{noteTime.format(new Date(savedAt))}</time></small>}
  </div>
  {error&&<small role="alert">{error}</small>}
 </form>;
}
function MembershipCreditBreakdown({attendance}:{attendance:MembershipAttendance}){
 const {attended,noShows,other,balanceDifference}=attendance;
 return <small>{attended} attended with a credit · {noShows} no-show{noShows===1?'':'s'}
  {other>0&&<> · {other} other booking or unlinked credit{other===1?'':'s'}</>}
  {balanceDifference!==0&&<> · {Math.abs(balanceDifference)} {balanceDifference>0?'additional credits in balance':'more linked credits than balance'}</>}
 </small>;
}

const money=(amount:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(amount||0);

type SaveAttendance=(appointment:{id:string;name:string;weeklyOverride?:boolean},status:string)=>Promise<boolean|undefined>;

function ClientAttendance({client,onSave}:{client:Client;onSave:SaveAttendance}){
 const [selectedId,setSelectedId]=useState('');
 const [saving,setSaving]=useState(false);
 const savingRef=useRef(false);
 const visits=client.history.filter(v=>!v.sample&&['Confirmed','Scheduled','Checked in','Checked-in','No-show'].includes(v.status));
 if(!visits.length)return null;
 const visit=visits.length===1?visits[0]:visits.find(v=>v.id===selectedId);
 const label=(v:Visit)=>[humanDate(v.date),timeLabel(v.time),v.serviceNames.join(', ')||v.sessionType,v.staff,v.status].filter(Boolean).join(' · ');
 async function save(options:{weeklyOverride?:boolean},status:string){
  if(!visit||savingRef.current)return;
  savingRef.current=true;
  setSaving(true);
  try{await onSave({id:visit.id,name:client.name,...(options.weeklyOverride?{weeklyOverride:true}:{})},status);}
  finally{savingRef.current=false;setSaving(false);}
 }
 return <details className="sf-client-card-attendance"><summary>Attendance</summary>
  {visits.length===1?<p>{label(visits[0])}</p>:<label>Appointment<select disabled={saving} value={visit?.id||''} onChange={e=>setSelectedId(e.target.value)}>
   <option value="">Choose an appointment</option>
   {visits.map(v=><option key={v.id} value={v.id}>{label(v)}</option>)}
  </select></label>}
  {visit&&<AttendanceActions key={visit.id} appointment={{...visit,memberNumber:client.memberNumber,status:visit.status==='Checked-in'?'Checked in':visit.status}} busy={saving} onStatus={save}/>}
 </details>;
}

export default function OwnerClientDirectory({onBook,slug,onOpenPayments,onAttendance,onDeleteBooking,waivers}:{waivers?:React.ReactNode;slug:string;onOpenPayments:()=>void;onBook:()=>void;onAttendance:SaveAttendance;onDeleteBooking:DeleteOwnerBooking}){
 const [assignment,setAssignment]=useState<{name:string;email:string;phone:string;memberNumber?:string}|null>(null);
 const importInput=useRef<HTMLInputElement>(null);
 const [importing,setImporting]=useState(false),[importMessage,setImportMessage]=useState('');
 const [bookingRows,setBookingRows]=useState<(Visit&{clientName:string;clientEmail:string;clientPhone:string;clientMemberNumber:string})[]>([]),[directoryView,setDirectoryView]=useState('clients');
 const [clients,setClients]=useState<Client[]>([]),[selectedId,setSelectedId]=useState<string|null>(null);
 const [search,setSearch]=useState(''),[busy,setBusy]=useState(true),[error,setError]=useState('');
 const [formFields,setFormFields]=useState<FormField[]>([]);
 const [registrationConfig,setRegistrationConfig]=useState<any>({});
 const [membershipLevel,setMembershipLevel]=useState(''),[filterField,setFilterField]=useState(''),[filterValue,setFilterValue]=useState('');
 const [attendedOnly,setAttendedOnly]=useState(false);
 const [profileTab,setProfileTab]=useState('History');
 const [advancedFilters,setAdvancedFilters]=useState(false);
 const [permanentDeletions,setPermanentDeletions]=useState<{id:string;deleted_at:string}[]>([]);
 const [archived,setArchived]=useState<{id:string;name:string;email:string;phone:string}[]>([]);
 const [editing,setEditing]=useState<Client|'new'|null>(null),[saving,setSaving]=useState(false),[editError,setEditError]=useState('');
 const [removedSelection,setRemovedSelection]=useState<string[]>([]);
 const [showWaivers,setShowWaivers]=useState(false);
 const [showRemoved,setShowRemoved]=useState(false),[actionBusy,setActionBusy]=useState(''),[actionError,setActionError]=useState('');
 const [removing,setRemoving]=useState<Client|null>(null);
 const loadSequence=useRef(0);
 const reload=useCallback(async(background=false)=>{
  const request=++loadSequence.current;
  if(!background)setBusy(true);
  try{
   const r=await fetch('/api/studio/clients',{cache:'no-store'});
   const result=await r.json();
   if(request!==loadSequence.current)return;
   if(!r.ok)throw Error(result.error||'Client records are unavailable.');
   setBookingRows(result.bookings||[]);setClients(result.clients||[]);setArchived(result.archived||[]);setPermanentDeletions(result.permanentDeletions||[]);setFormFields(result.formFields||[]);setRegistrationConfig(result.registrationConfig||{});setError('');
  }catch(e){if(request===loadSequence.current)setError((e as Error).message);}finally{if(request===loadSequence.current)setBusy(false);}
 },[]);
 useEffect(()=>{const timer=window.setInterval(()=>{if(!document.hidden)void reload(true);},15000);const focus=()=>void reload(true);window.addEventListener('focus',focus);return()=>{clearInterval(timer);window.removeEventListener('focus',focus);};},[reload]);
 useEffect(()=>{void reload();const changed=()=>void reload();window.addEventListener('selahflow:booking-reviewed',changed);window.addEventListener('selahflow:memberships-updated',changed);
  return ()=>{window.removeEventListener('selahflow:booking-reviewed',changed);window.removeEventListener('selahflow:memberships-updated',changed);};},[reload]);
 const registrationFields=useMemo(()=>registrationFieldCatalog(clients,formFields) as {key:string;label:string;type:string;options:string[]}[],[clients,formFields]);
 const membershipLevels=useMemo(()=>[...new Set(clients.map(c=>c.membershipName).filter((name):name is string=>!!name))].sort((a,b)=>a.localeCompare(b)),[clients]);
 const chosenField=registrationFields.find(field=>field.key===filterField);
 const filtered=useMemo(()=>filterRegistrationClients(clients,{search,membershipLevel,fieldKey:filterField,fieldValue:filterValue}) as Client[],[clients,search,membershipLevel,filterField,filterValue]);
 const resetFilters=()=>{setSearch('');setMembershipLevel('');setFilterField('');setFilterValue('');};
 const selected=clients.find(c=>c.id===selectedId);
 const visited=selected?selected.history.filter(v=>!attendedOnly||v.attended):[];
 const totalAttended=clients.reduce((n,c)=>n+c.attendedSessions,0);
 const totalDays=clients.reduce((n,c)=>n+c.attendanceDays.length,0);
 const exported=(id?:string)=>'/api/studio/clients?export=xlsx'+(id?'&clientId='+encodeURIComponent(id):'');
 async function postClient(action:string,body:Record<string,unknown>={}){
  const response=await fetch('/api/studio/clients',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({action,...body}),cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Unable to save this client.');
  return data as {ok:boolean;clientId:string;ownerNote?:string;ownerNoteUpdatedAt?:string|null};
 }
 async function saveNote(client:Client,note:string,expectedUpdatedAt:string|null){
  const result=await postClient('saveNote',{clientId:client.id,note,expectedUpdatedAt});
  setClients(current=>current.map(item=>item.id===client.id
   ?{...item,id:result.clientId,ownerNote:result.ownerNote,ownerNoteUpdatedAt:result.ownerNoteUpdatedAt}:item));
  setSelectedId(current=>current===client.id?result.clientId:current);
  await reload(true);
 }
 async function saveClient(details:ClientDetails){
  if(!editing)return;
  setSaving(true);setEditError('');
  try{
   const created=editing==='new';
   const result=await postClient(created?'create':'update',{...(created?{}:{clientId:editing.id}),...details});
   window.dispatchEvent(new Event('selahflow:clients-updated'));
   setEditing(null);
   if(!created&&selectedId===editing.id)setSelectedId(result.clientId);
   await reload();
  }catch(error){setEditError((error as Error).message);}finally{setSaving(false);}
 }
 async function removeClient(client:Client){
  setActionError('');setRemoving(client);
 }
 async function replaceLegacyId(client:Client){
  if(!window.confirm('Replace this legacy registration ID with a new eight-character ID? Current registration and membership will use the new ID. Historical bookings, payments and attendance remain unchanged; the former ID remains in historical references.'))return;
  setActionBusy(client.id);setActionError('');
  try{await postClient('replaceLegacyId',{clientId:client.id,oldMemberNumber:client.memberNumber});await reload();}
  catch(error){setActionError((error as Error).message);}finally{setActionBusy('');}
 }
 async function confirmRemoveClient(recoverable=false){
  const client=removing;
  if(!client)return;
  setActionBusy(client.id);setActionError('');
  try{
   await postClient(recoverable?'archive':'delete',{clientId:client.id,confirmPhrase:'DELETE CLIENT'});
   if(recoverable)setShowRemoved(true);
   setSelectedId(null);setRemoving(null);await reload();
  }catch(error){setActionError((error as Error).message);}finally{setActionBusy('');}
 }
 async function restoreClient(id:string){
  setActionBusy(id);setActionError('');
  try{await postClient('restore',{clientId:id});await reload();}
  catch(error){setActionError((error as Error).message);}finally{setActionBusy('');}
 }
 async function deleteRemoved(){
  if(!removedSelection.length)return;
  const phrase=window.prompt('Delete '+removedSelection.length+' removed client profiles? Their registration and membership will be deleted. Calendar entries keep the client details and answers saved with each booking. Type DELETE REMOVED CLIENTS to confirm:');
  if(phrase!=='DELETE REMOVED CLIENTS')return;
  setActionBusy('delete-removed');setActionError('');
  try{await postClient('deleteArchived',{clientIds:removedSelection,confirmPhrase:phrase});setRemovedSelection([]);await reload();}
  catch(error){setActionError((error as Error).message);}finally{setActionBusy('');}
 }
 async function importSpreadsheet(file:File){
  setImporting(true);setImportMessage('');setActionError('');
  try{
   const form=new FormData();form.append('file',file);
   const response=await fetch('/api/studio/clients/import',{method:'POST',body:form});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Import failed.');
   setImportMessage('Imported '+result.created+' new clients; matched '+result.updated+' existing profiles. All '+result.columns.length+' spreadsheet columns were preserved.');
   await reload();
  }catch(e){setActionError((e as Error).message);}finally{setImporting(false);if(importInput.current)importInput.current.value='';}
 }
 const beginEdit=(client:Client|'new')=>{setEditing(client);setEditError('');};

 return <section className="sf-clients-page">
  <header className="sf-clients-heading">
   <div><div className="sf-clients-eyebrow">CUSTOMER RELATIONSHIPS</div><h2>Client directory & attendance</h2>
    <p>Explore session and service history for customers who have booked with this business. Attendance is counted only after check-in or completion.</p></div>
   <div className="sf-clients-actions">
   <button type="button" className="outline" aria-expanded={showWaivers} aria-controls="client-waivers" onClick={()=>setShowWaivers(v=>!v)}>{showWaivers?'Hide waivers':'See waivers'}</button>
   <button type="button" className="outline sf-client-removed-toggle" aria-expanded={showRemoved} onClick={()=>setShowRemoved(v=>!v)}>
    <ArchiveRestore size={16}/>{showRemoved?'Hide deleted clients':'Deleted clients ('+(archived.length+permanentDeletions.length)+')'}
   </button>
    <input ref={importInput} type="file" accept=".xlsx,.csv,text/csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" style={{display:'none'}} aria-label="Choose Excel or CSV client spreadsheet" onChange={e=>{const file=e.target.files?.[0];if(file)void importSpreadsheet(file);}}/>
    <button type="button" className="outline" disabled={importing} onClick={()=>importInput.current?.click()}><Upload size={17}/> {importing?'Importing…':'Import clients from Excel'}</button>
    <button type="button" className="primary" onClick={()=>beginEdit('new')}><UserPlus size={17}/> Add client</button>
    <ExcelDownload className="primary sf-clients-export" href={exported()}><Download size={16}/> Export all to Excel</ExcelDownload>
   </div>
  </header>
  <section id="client-waivers" hidden={!showWaivers} aria-label="Client waivers">{showWaivers&&waivers}</section>
  <div className="sf-client-removed-section">
   {showRemoved&&<div className="sf-client-removed-list">
    <p className="muted">Select Restore to return a client to the active directory.</p>
    {archived.length?<div className="sf-client-removed-toolbar"><label><input type="checkbox" checked={archived.every(c=>removedSelection.includes(c.id))} onChange={e=>setRemovedSelection(e.target.checked?archived.map(c=>c.id):[])}/> Select all</label><button type="button" className="outline sf-client-remove" disabled={!removedSelection.length||!!actionBusy} onClick={()=>void deleteRemoved()}><Trash2 size={16}/> Delete selected ({removedSelection.length})</button></div>:null}
    {archived.length?archived.map(c=><div key={c.id} className="sf-client-removed-row"><label><input type="checkbox" aria-label={'Select '+c.name} checked={removedSelection.includes(c.id)} onChange={e=>setRemovedSelection(prev=>e.target.checked?[...prev,c.id]:prev.filter(id=>id!==c.id))}/></label><div><b translate="no">{c.name}</b><small>{c.email||c.phone||'No contact details'}</small></div>
     <button type="button" className="outline" disabled={!!actionBusy} onClick={()=>void restoreClient(c.id)}><RotateCcw size={15}/> Restore</button>
    </div>):<p className="muted">No clients available to restore.</p>}
    {permanentDeletions.length>0&&<div><h3>Permanent deletions</h3><p>Only the deletion date is retained here. These profiles cannot be restored from the directory.</p>{permanentDeletions.map(d=><p key={d.id}>Client permanently deleted · {new Date(d.deleted_at).toLocaleString()}</p>)}</div>}
   </div>}
  </div>
  <div className="sf-clients-stats" aria-label="Client directory totals">
   <div><Users size={19}/><small>Clients in directory</small><strong>{clients.length}</strong></div>
   <div><CheckCircle2 size={19}/><small>Sessions attended (all time)</small><strong>{totalAttended}</strong></div>
  </div>
  {error&&<p role="alert" className="alert">{error}</p>}
  {actionError&&<p role="alert" className="alert">{actionError}</p>}
  {importMessage&&<p role="status" className="notice">{importMessage}</p>}
  {busy&&<p role="status" className="muted">Loading client attendance and services…</p>}
  <div className="sf-client-directory-tools"><button type="button" className="outline" onClick={()=>setDirectoryView(directoryView==='clients'?'bookings':'clients')}>{directoryView==='clients'?'View all appointments':'Back to clients'}</button></div>
  {directoryView==='bookings'?<OwnerBookingStatus bookings={bookingRows} onDelete={async(booking,onError)=>{
   const deleted=await onDeleteBooking(booking,onError);
   if(deleted)await reload(true);
   return deleted;
  }}/>:selected?<>
   <div className="sf-client-detail-nav">
    <button type="button" className="outline" onClick={()=>{setSelectedId(null);setAttendedOnly(false);}}><ArrowLeft size={17}/> Back to clients</button>
    <div className="sf-client-management-buttons">
     <button type="button" className="outline" onClick={()=>beginEdit(selected)}><Pencil size={16}/> Edit client</button><button type="button" className="outline" onClick={()=>{setAssignment({name:selected.name,email:selected.email,phone:selected.phone,memberNumber:selected.memberNumber});setProfileTab('Membership');}}>Add membership</button>
     <ExcelDownload className="primary sf-clients-export" href={exported(selected.id)}><Download size={16}/> Export this client to Excel</ExcelDownload>
     <button type="button" className="outline sf-client-remove" disabled={!!actionBusy} onClick={()=>void removeClient(selected)}><Trash2 size={16}/> Delete permanently</button>
     {selected.memberNumber&&!selected.idUsesSequence&&!/^[A-Z]{2}[0-9]{6}$/.test(selected.memberNumber)&&<button type="button" className="outline" disabled={!!actionBusy} onClick={()=>void replaceLegacyId(selected)}>Replace legacy ID with eight characters</button>}
    </div>
   </div>
   <div className="sf-client-profile-tabs" role="group" aria-label="Client profile sections">{[{id:'History',label:'Overview'},{id:'Sessions',label:'Visits'},{id:'Membership',label:'Membership & Payments'},{id:'Details',label:'Details'}].map(tab=><button type="button" key={tab.id} className={profileTab===tab.id?'primary':'outline'} aria-pressed={profileTab===tab.id} onClick={()=>setProfileTab(tab.id)}>{tab.label}</button>)}</div>
   <article className="sf-client-profile">
    <div className="sf-client-profile-heading"><span className="sf-client-avatar" aria-hidden="true">{selected.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase()}</span>
     <div><h3 className="sf-client-name-membership"><span translate="no">{selected.name}</span><MembershipBadge memberNumber={selected.memberNumber} membershipName={selected.membershipName} membershipStatus={selected.membershipStatus} sessionsIncluded={selected.membershipDetails?.sessionsIncluded} sessionsUsed={selected.membershipDetails?.sessionsUsed} badge={selected.membershipBadge}/></h3><p><span translate="no">{selected.email||'No email recorded'}</span>{selected.phone?' · '+selected.phone:''}</p>
      <span className="sf-client-profile-note">{selected.attendedSessions} sessions attended (all time) · {selected.paymentEmails??0} membership payment emails submitted</span></div>
    </div>
    {profileTab==='History'&&<ClientNote key={selected.id} client={selected} onSave={(note,at)=>saveNote(selected,note,at)} onReload={()=>void reload(true)}/>}
    <section hidden={profileTab!=='Details'} className="sf-client-first-booking sf-client-registration-overview">
     <div className="sf-client-history-heading"><h3>Client information & registration</h3><small>Current client record, including original registration details when available</small></div>
     <div className="sf-client-first-details">
      <div><small>Full name</small><b translate="no">{selected.name}</b></div>
      <div><small>First name</small><b>{selected.firstName||selected.name.trim().split(/\s+/)[0]||'Not available'}</b></div>
      <div><small>Last name</small><b>{selected.lastName||selected.name.trim().split(/\s+/).slice(1).join(' ')||'Not available'}</b></div>
      <div><small>Birth date</small><b>{dateOnly(selected.dateOfBirth||selected.firstBooking?.dateOfBirth)?humanDate(dateOnly(selected.dateOfBirth||selected.firstBooking?.dateOfBirth)):'Not recorded'}</b></div>
      <div><small>Email address</small><b translate="no">{selected.email||'Not provided'}</b></div>
      <div><small>Phone number</small><b translate="no">{selected.phone||'Not provided'}</b></div>
      <div><small>Unique membership ID</small><b>{selected.memberNumber||'Not assigned'}</b></div>
      <div><small>Membership level</small><b>{selected.membershipName||'No membership package'}</b></div>
      <div><small>Membership status</small><b>{membershipDisplayStatus({status:selected.membershipStatus,sessionsIncluded:selected.membershipDetails?.sessionsIncluded,sessionsUsed:selected.membershipDetails?.sessionsUsed}).replaceAll('_',' ')}</b></div>
     </div>
    </section>
    {profileTab==='Details'&&<section className="sf-client-first-booking"><h3>Coupons applied</h3>
     {selected.membershipCoupons?.map(coupon=><p key={coupon.membershipId}><strong>{coupon.code}</strong> · {money(coupon.discountAmountUSD)} off · {coupon.planName} ({coupon.duration==='forever'?'each payment':'first payment'})</p>)}
     {selected.history.filter(v=>v.coupon).map(v=><p key={v.id}><strong>{v.coupon!.code}</strong> · {money(v.coupon!.discountAmountUSD)} off · {v.serviceNames.join(', ')} · {v.date}</p>)}
     {!selected.membershipCoupons?.length&&!selected.history.some(v=>v.coupon)&&<p>No recorded coupon applications.</p>}
    </section>}
    {profileTab==='Details'&&<section className="sf-client-current-fields"><h3>Current profile answers</h3><div className="sf-client-original-answers">{(selected.currentQuestions||[]).map(answer=><div key={answer.id}><small>{answer.label}</small><b>{displayAnswer(answer.value)}</b></div>)}</div><button type="button" className="outline" onClick={()=>beginEdit(selected)}>Edit all profile fields</button></section>}
    {selected.membershipName&&<section hidden={profileTab!=='Membership'} className="sf-client-first-booking sf-client-membership-registration">
     <div className="sf-client-history-heading"><h3>Membership registration</h3><small>Membership enrollment details</small></div>
     <div className="sf-client-first-details">
      <div><small>Registered full name</small><b>{selected.membershipRegistration?.name||selected.name}</b></div>
      <div><small>Registered first name</small><b translate="no">{selected.membershipRegistration?.firstName||'Not available'}</b></div>
      <div><small>Registered last name</small><b translate="no">{selected.membershipRegistration?.lastName||'Not available'}</b></div>
      <div><small>Registered email</small><b translate="no">{selected.membershipRegistration?.email||'Not provided'}</b></div>
      <div><small>Registered phone</small><b translate="no">{selected.membershipRegistration?.phone||'Not provided'}</b></div>
      <div><small>Registered birth date</small><b>{selected.membershipRegistration?.dateOfBirth?humanDate(selected.membershipRegistration.dateOfBirth):'Not recorded'}</b></div>
      <div><small>Membership package</small><b>{selected.membershipName}</b></div>
      <div><small>Membership ID</small><b>{selected.memberNumber||'Not assigned'}</b></div>
      <div><small>Enrollment status</small><b>{selected.membershipStatus?.replaceAll('_',' ')||'Not available'}</b></div>
      <div><small>Registered on</small><b>{selected.membershipDetails?.registeredAt?new Date(selected.membershipDetails.registeredAt).toLocaleString('en-US',{timeZone:'America/New_York'}):'Not available'}</b></div>
      <div><small>Membership billing frequency</small><b>{selected.membershipDetails?.interval||'Not available'}</b></div>
      <div><small>Membership price</small><b>{selected.membershipDetails?.priceCents!==undefined?money(selected.membershipDetails.priceCents/100):'Not available'}</b></div>
      <div><small>Sessions included</small><b>{selected.membershipDetails?.sessionsIncluded??'Not available'}</b></div>
      <div><small>Membership credits used</small><b>{selected.membershipDetails?.sessionsUsed??'Not available'}</b></div>
      <div><small>Last payment confirmed</small><b>{selected.membershipDetails?.lastPaidAt?new Date(selected.membershipDetails.lastPaidAt).toLocaleString('en-US',{timeZone:'America/New_York'}):'Not yet recorded'}</b></div>
      <div><small>Paid through</small><b>{selected.membershipDetails?.paidThrough?humanDate(selected.membershipDetails.paidThrough):'Not yet recorded'}</b></div>
     </div>
    </section>}
    <div hidden={profileTab!=='Sessions'} className="sf-client-metrics">
     <div><small>Sessions booked</small><strong>{selected.bookedSessions}</strong></div>
     <div><small>Sessions attended</small><strong>{selected.attendedSessions}</strong></div>
     <div><small>Days attended</small><strong>{selected.attendanceDays.length}</strong></div>
     <div><small>Service types used</small><strong>{selected.serviceTypes.length}</strong></div>
    </div>
    <div hidden={profileTab!=='Sessions'} className="sf-client-service-panel"><h4>Service types utilized</h4><div className="sf-client-tags">{selected.serviceTypes.length?selected.serviceTypes.map(type=><span key={type}>{type}</span>):<small>No current service type recorded</small>}</div>
     <h4>Services utilized</h4><div className="sf-client-tags">{selected.serviceNames.length?selected.serviceNames.map(name=><span key={name}>{name}</span>):<small>No services recorded</small>}</div>
    </div>
    {selected.importColumns&&distinctImportedFields(selected.importColumns,formFields).length>0&&selected.notes!=='Membership registration'&&<section hidden={profileTab!=='Details'} className="sf-client-first-booking"><h4>{selected.notes==='First online booking'?'Saved legacy booking fields':'Imported spreadsheet fields'}</h4><div className="sf-client-first-details">{distinctImportedFields(selected.importColumns,formFields).map(([heading,value])=><div key={heading}><small>{heading}</small><b>{displayAnswer(value)}</b></div>)}</div></section>}
    {selected.notes&&<div hidden={profileTab!=='Details'} className="sf-client-private-notes"><h4>Private business notes</h4><p>{selected.notes}</p></div>}
    <div hidden={profileTab!=='Sessions'} className="sf-client-attendance"><h4>Days attended <span>({selected.attendanceDays.length})</span></h4>
     {selected.attendanceDays.length?<div className="sf-client-day-tags">{selected.attendanceDays.map(day=><time dateTime={day} key={day}>{humanDate(day)}</time>)}</div>:<p>Attendance is recorded when an appointment is marked <strong>Checked in</strong> or <strong>Completed</strong>.</p>}
    </div>
   </article>
   {profileTab==='Membership'&&selected.balances?.map(plan=><section className="sf-client-card-balance" key={plan.id}>
    <header><strong translate="no">{plan.name}</strong><span>{plan.left} / {plan.total} sessions remaining</span></header>
    {plan.attendance&&<MembershipCreditBreakdown attendance={plan.attendance}/>}
    {plan.canPause&&<MembershipPause id={plan.id} paused={plan.status==='paused'} stripeBilling={!!plan.stripeBilling} creditsUntil={plan.pausedCreditUntil}/>}
    {plan.stripeBilling&&<ClientMembershipBilling id={plan.id} amount={plan.billingAmount||0} interval={plan.billingInterval||''} intervalCount={plan.billingIntervalCount||1}/>}
   </section>)}
   {profileTab==='Membership'&&(!!selected.enrollmentIds?.length||assignment)&&<OwnerMemberships prefill={assignment} key={selected.id} slug={slug} onOpenPayments={onOpenPayments} enrollmentIds={selected.enrollmentIds||[]}/>}
   {profileTab==='Membership'&&!selected.membershipName&&<p className="notice">No membership package is recorded for this client.</p>}
   {profileTab==='History'&&(selected.memberNumber||selected.email?<OwnerHistory key={selected.id} memberNumber={selected.memberNumber||''} clientEmail={selected.email} clientName={selected.name} compact/>:<p className="notice">This client has no stable membership ID or email for linking history. Use the business History tab to search retained records.</p>)}
   <section hidden={profileTab!=='Sessions'} className="sf-client-history">
    <div className="sf-client-history-heading"><div><h3>Service & session history</h3><p>Each booking, its services and attendance status.</p></div>
     <label className="sf-client-history-filter"><input type="checkbox" checked={attendedOnly} onChange={e=>setAttendedOnly(e.target.checked)}/> Attended only</label>
    </div>
    {visited.length?<ExpandableDetailsGroup><div className="sf-client-history-scroll"><SortableTable cards className="sf-client-history-table">
     <thead><tr><th>Activity date / time</th><th>Service used</th><th>Service type</th><th>Session</th><th>Team</th><th>Status / booking timeline</th><th>Payment</th><th>Quote</th></tr></thead>
     <tbody>{visited.map(v=><tr key={v.id}>
      <td><b>{humanDate(v.date)}</b><small>{timeLabel(v.time)} Eastern</small></td>
      <td>{v.serviceNames.join(', ')||'Unspecified'}</td><td>{v.serviceTypes.join(', ')||'Not categorized'}</td>
      <td>{v.sessionType}</td><td>{v.staff||'—'}</td>
      <td><span className={'sf-client-visit-status '+(v.attended?'attended':v.status==='No-show'||v.status==='Cancelled'?'missed':'scheduled')}>{v.status}{v.attended?' · Attended':''}</span>
       {v.membershipCredits?.length?v.membershipCredits.map((credit,i)=><small key={i}>Credit used · {credit.plan}{credit.scope&&' · '+credit.scope}{credit.periodStart&&' ('+humanDate(credit.periodStart)+')'}</small>):v.attended&&selected.balances?.length?<small>No membership credit recorded</small>:null}
       <details><summary>+ Booking timeline</summary>{v.paymentEmailStatus&&<p>Payment link email · {v.paymentEmailStatus.replaceAll('_',' ')}{v.paymentEmailAt&&' · '+new Date(v.paymentEmailAt).toLocaleString()}</p>}{v.bookingTimeline?.map((entry,i)=><p key={i}>{entry.status}{entry.at?' · '+new Date(entry.at).toLocaleString():''}</p>)}</details></td><td><span style={{color:v.paymentTracking==='completed'?'#167347':'#b42318',fontWeight:700}}>{v.paymentTracking==='completed'?'Completed':'Pending'}</span></td>
      <td>{money(v.quotedPrice)}</td>
     </tr>)}</tbody></SortableTable></div></ExpandableDetailsGroup>:<p className="sf-client-empty">No {attendedOnly?'attended':'recorded'} sessions to show.</p>}
   </section>
  </>:<>
   <div className="sf-clients-search"><label><Search size={18}/><input type="search" value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search name, contact, service or service type…" aria-label="Search clients"/></label><small>{filtered.length} of {clients.length} clients</small></div>
   <details className="sf-client-advanced-filters" open={advancedFilters} onToggle={e=>setAdvancedFilters(e.currentTarget.open)}>
    <summary>Advanced filters</summary>
   <div className="sf-clients-registration-filters">
    <label>Membership level
     <select aria-label="Filter by membership level" value={membershipLevel} onChange={e=>setMembershipLevel(e.target.value)}>
      <option value="">All membership levels</option>
      {membershipLevels.map(level=><option key={level} value={level}>{level}</option>)}
      <option value="__no_active__">No active membership / ID only</option>
     </select>
    </label>
    <label>Registration field
     <select aria-label="Select registration field to filter" value={filterField} onChange={e=>{setFilterField(e.target.value);setFilterValue('');}}>
      <option value="">All registration fields</option>
      {registrationFields.map(field=><option key={field.key} value={field.key}>{field.label}</option>)}
     </select>
    </label>
    {chosenField&&<label>{chosenField.label}
     {chosenField.type==='select'||chosenField.type==='checkbox'?
      <select aria-label={'Filter by '+chosenField.label} value={filterValue} onChange={e=>setFilterValue(e.target.value)}>
       <option value="">Any answer</option>
       {(chosenField.type==='checkbox'?['Yes','No']:chosenField.options).map(value=><option key={value} value={value}>{value}</option>)}
      </select>:
      <input aria-label={'Filter by '+chosenField.label} type={chosenField.type==='date'?'date':'search'} value={filterValue} placeholder={'Find '+chosenField.label.toLowerCase()} onChange={e=>setFilterValue(e.target.value)}/>
     }
    </label>}
    {(search||membershipLevel||filterField||filterValue)&&<button type="button" className="outline" onClick={resetFilters}>Clear all filters</button>}
   </div></details>
   <p className="muted" role="status">{filtered.length} matching {filtered.length===1?'client':'clients'} · Filters apply together</p>
   {filtered.length?<div className="sf-client-directory-grid">{filtered.map(c=><article className="sf-client-summary" key={c.id}>
    <div className="sf-client-summary-top"><span className="sf-client-avatar" aria-hidden="true">{c.name.split(' ').map(p=>p[0]).join('').slice(0,2).toUpperCase()}</span><div><h3 className="sf-client-name-membership"><span translate="no">{c.name}</span><MembershipBadge memberNumber={c.memberNumber} membershipName={c.membershipName} membershipStatus={c.membershipStatus} sessionsIncluded={c.membershipDetails?.sessionsIncluded} sessionsUsed={c.membershipDetails?.sessionsUsed} badge={c.membershipBadge}/></h3><p>{c.email||c.phone||'Contact not provided'}</p></div></div>
    {c.cardPayments&&<ClientCardPayments phone={c.phone} name={c.name} payments={c.cardPayments} onChange={()=>void reload(true)}/>}
    <ClientAttendance client={c} onSave={async(visit,status)=>{
     const saved=await onAttendance(visit,status);
     if(saved)await reload(true);
     return saved;
    }}/>
    {c.balances?.map(plan=><section className="sf-client-card-balance" key={plan.id} aria-label={plan.name+' session balance'}>
     <header><strong translate="no">{plan.name}</strong><span>{plan.status.replaceAll('_',' ')}</span></header>
     <dl>{[[plan.recurring?'Credits used this period':'Package credits used',plan.used],['Credits left',plan.left],[plan.recurring?'Period total':'Package total',plan.total]].map(([label,count])=><div key={label}><dt>{label}</dt><dd>{count}</dd></div>)}</dl>
     {plan.periodAttended!=null&&<small>{plan.periodAttended} attended this period</small>}
     {plan.attendance&&<MembershipCreditBreakdown attendance={plan.attendance}/>}
     {plan.canPause&&<MembershipPause id={plan.id} paused={plan.status==='paused'} stripeBilling={!!plan.stripeBilling} creditsUntil={plan.pausedCreditUntil}/>}
     {plan.stripeBilling&&<ClientMembershipBilling id={plan.id} amount={plan.billingAmount||0} interval={plan.billingInterval||''} intervalCount={plan.billingIntervalCount||1}/>}
     {plan.nextDate&&<small>Next period · {humanDate(plan.nextDate)} · {plan.nextTotal} sessions on renewal</small>}
     {((plan.recurring&&!!plan.weeklySessions)||plan.weeklyOverride)&&<PlayerWeeklyOverride id={plan.id} checked={!!plan.weeklyOverride} onSaved={async enabled=>{
      setClients(current=>current.map(client=>client.id===c.id?{...client,balances:client.balances?.map(balance=>balance.id===plan.id?{...balance,weeklyOverride:enabled}:balance)}:client));
      await reload(true);
     }}/>}
     {plan.recurring&&plan.periodEnd&&['active','exhausted'].includes(plan.status)&&<CreditCarryover id={plan.id} count={plan.carryCreditCount} checked={!!plan.carryCredit} left={plan.left} periodEnd={plan.periodEnd} onSaved={()=>reload(true)}/>}
    </section>)}
    <ClientNote client={c} onSave={(note,at)=>saveNote(c,note,at)} onReload={()=>void reload(true)}/>
    <div className="sf-client-summary-metrics"><span><b>{c.bookedSessions}</b> sessions booked</span><span><b>{c.attendedSessions}</b> attended (all time)</span><span><b>{c.paymentEmails??0}</b> membership payment emails submitted</span></div>
    {!!c.currentQuestions?.length&&<p className="sf-client-booking-answer-preview">{c.currentQuestions.length} profile question{c.currentQuestions.length===1?'':'s'} answered · See full details</p>}
    <div className="sf-client-summary-types"><small>Service types</small><strong>{c.serviceTypes.join(' · ')||'Not categorized'}</strong></div>
    <p className="sf-client-last-visit"><CalendarDays size={14}/> Latest appointment: {humanDate(c.latestDate)}</p>
    <div className="sf-client-summary-actions"><button type="button" className="primary" onClick={()=>{setAssignment(null);setSelectedId(c.id);setProfileTab('History');setAttendedOnly(false);}}><ChevronRight size={16}/> View client</button>{!!c.enrollmentIds?.length&&<button type="button" className="outline" onClick={()=>{setAssignment(null);setSelectedId(c.id);setProfileTab('Membership');}}>Membership &amp; payments</button>}
     <details className="sf-client-card-more"><summary>More actions</summary><div>
      <button type="button" className="outline" aria-label={'Edit '+c.name} onClick={()=>beginEdit(c)}><Pencil size={15}/> Edit</button>
      <ExcelDownload className="outline sf-clients-export" href={exported(c.id)}><Download size={15}/> Excel</ExcelDownload>
      <button type="button" className="outline sf-client-remove" aria-label={'Delete '+c.name} disabled={!!actionBusy} onClick={()=>void removeClient(c)}><Trash2 size={15}/> Delete</button>
     </div></details></div>
   </article>)}</div>:<div className="sf-client-empty"><Users size={26}/><h3>{clients.length?'No matching clients':'No client bookings yet'}</h3><p>{clients.length?'Try searching for another name or service.':'Client profiles and attendance will appear here as customers book and appointments are marked attended.'}</p><button type="button" className="primary" onClick={onBook}>Create appointment</button></div>}
  </>}
  {editing&&<ClientEditor config={registrationConfig} client={editing==='new'?null:editing}
   onClose={()=>{if(!saving)setEditing(null);}} onSave={saveClient} busy={saving} error={editError}/>}
  {removing&&<div className="sf-client-editor-backdrop" role="presentation"><section className="sf-client-editor" role="dialog" aria-modal="true" aria-labelledby="remove-client-title"><header><div className="sf-client-editor-heading"><Trash2 size={20}/><div><small>CLIENT DIRECTORY</small><h2 id="remove-client-title">Remove <span translate="no">{removing.name}</span>?</h2></div></div></header><p className="sf-client-editor-note">Move to Deleted clients to hide the profile and keep it available to restore. Membership billing and scheduled bookings continue with this option.</p><p className="sf-client-editor-note">Delete permanently removes this client’s registration, membership, and saved payment and email records from this business. Calendar entries keep the booked name, contact details, member ID, date of birth, booking answers and attendance status. This cannot be undone. Provider records at Stripe and emails already delivered are not erased. Unpaid Stripe checkout links are expired before deletion; deletion also cancels linked Stripe subscriptions immediately. Required accounting records and signed waivers are retained separately. Their ID is released immediately and can be reused when they or another client register again.</p>{actionError&&<p role="alert" className="alert">{actionError}</p>}<footer><button type="button" className="outline" disabled={!!actionBusy} onClick={()=>setRemoving(null)}>Keep client</button><button type="button" className="primary" disabled={!!actionBusy} onClick={()=>void confirmRemoveClient(true)}>Move to Deleted clients</button><button type="button" className="primary" disabled={!!actionBusy} onClick={()=>void confirmRemoveClient()}><Trash2 size={16}/>{actionBusy?'Removing…':'Delete permanently'}</button></footer></section></div>}
 </section>;
}
