'use client';
import {useEffect,useRef,useState} from 'react';
import {Bell,X} from 'lucide-react';
type Notice={kind?:string;id:string;date:string;start_minute:number;created_at:string;customerName:string;services:string[];unread:boolean};
export default function OwnerNotificationBell({onOpen}:{onOpen:()=>void}){
 const [items,setItems]=useState<Notice[]>([]),[open,setOpen]=useState(false);
 const [dismissing,setDismissing]=useState<string|null>(null),[error,setError]=useState('');
 const loadSequence=useRef(0);
 const unread=items.filter(item=>item.unread).length;
 async function load(){
  const sequence=++loadSequence.current;
  try{
   const r=await fetch('/api/push/inbox',{cache:'no-store'}),d=await r.json();
   if(r.ok&&sequence===loadSequence.current)setItems(d.items||[]);
  }catch{}
 }
 useEffect(()=>{load();const timer=setInterval(load,15000);const handler=()=>load();window.addEventListener('selahflow:booking-reviewed',handler);return()=>{clearInterval(timer);window.removeEventListener('selahflow:booking-reviewed',handler);};},[]);
 async function updateInbox(body:Record<string,unknown>){
  return fetch('/api/push/inbox',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
 }
 async function toggle(){
  const newOpen=!open;setOpen(newOpen);
  if(newOpen&&unread){
   const ids=items.filter(x=>x.unread).slice(0,200).map(x=>x.id);
   try{
    const r=await updateInbox({action:'markRead',ids});
    if(r.ok){
     loadSequence.current++;
     setItems(current=>current.map(i=>ids.includes(i.id)?{...i,unread:false}:i));
    }
   }catch{}
  }
 }
 async function dismiss(item:Notice){
  if(dismissing)return;
  setDismissing(item.id);setError('');
  try{
   const response=await updateInbox({action:'dismiss',id:item.id,kind:item.kind});
   if(!response.ok&&response.status!==404)throw Error('Could not dismiss this alert. Try again.');
   loadSequence.current++;
   setItems(current=>current.filter(i=>i.id!==item.id||i.kind!==item.kind));
   void load();
  }catch{setError('Could not dismiss this alert. Try again.');}
  finally{setDismissing(null);}
 }
 return <div className="sf-notification-bell">
 <button className="sf-bell-button" aria-label={'Request alerts: '+unread+' unread'} aria-expanded={open} type="button" onClick={toggle}><Bell size={21}/>{unread>0&&<span className="sf-bell-count">{unread>99?'99+':unread}</span>}</button>
 {open&&<div className="sf-bell-popover"><div className="sf-bell-heading"><strong>Booking and membership alerts</strong><button type="button" onClick={()=>setOpen(false)} aria-label="Close notifications">×</button></div>
  <p className="sf-bell-meta">{items.length} alerts · New items marked read when opened</p>
  {items.length?items.slice(0,8).map(item=><div className="sf-bell-item sf-bell-owner-item" key={item.id}>
   <div className="sf-bell-item-copy"><strong>{item.kind==='cancellation'?'CANCELLATION REQUEST · ':item.kind==='membership'?'MEMBERSHIP REQUEST · ':item.kind==='membership_card_update'?'CARD UPDATED · ':''}<span translate="no">{item.customerName||'Customer'}</span></strong><span>{item.date||'Membership'} · {(item.services||[]).join(', ')}</span></div>
   {(item.kind==='membership'||item.kind==='membership_card_update')&&<button type="button" className="sf-bell-dismiss"
    aria-label={'Dismiss alert for '+(item.customerName||'customer')} disabled={!!dismissing} onClick={()=>void dismiss(item)}><X size={18} aria-hidden="true"/></button>}
  </div>):<p className="sf-bell-empty">No alerts.</p>}
  {error&&<p role="alert">{error}</p>}
  <button type="button" className="sf-bell-review" onClick={()=>{setOpen(false);onOpen();}}>Open approval inbox →</button>
 </div>}
 </div>;
}
