'use client';
import {useCallback,useEffect,useRef,useState} from 'react';

type Card={id:string;brand:string;last4:string;month:number;year:number;isDefault:boolean;canRemove:boolean};
type Billing={cards:Card[];canManage:boolean;canRetry:boolean;amountDue:number|null;invoiceId:string|null;updatedAt:string|null;linkOpen:boolean};
const dollars=(cents:number)=>new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'}).format(cents/100);

export default function ClientMembershipBilling({id,amount,interval,intervalCount}:{id:string;amount:number;interval:string;intervalCount:number}){
 const [open,setOpen]=useState(false),[billing,setBilling]=useState<Billing|null>(null);
 const [busy,setBusy]=useState(''),[notice,setNotice]=useState(''),[error,setError]=useState('');
 const active=useRef(false),sequence=useRef(0);
 const request=useCallback(async(action:string,method?:string,invoice?:Billing|null)=>{
  const response=await fetch('/api/studio/membership-billing',{method:'POST',headers:{'Content-Type':'application/json'},
   body:JSON.stringify({id,action,method,operationId:action==='view'?undefined:crypto.randomUUID(),invoiceId:invoice?.invoiceId,amountDue:invoice?.amountDue}),
   signal:AbortSignal.timeout(55000),cache:'no-store'});
  const data=await response.json();
  if(!response.ok)throw Error(data.error||'Membership billing is temporarily unavailable.');
  return data;
 },[id]);
 const load=useCallback(async()=>{
  const next=++sequence.current;
  try{
   const response=await request('view');
   if(next===sequence.current){setBilling(response);setError('');}
  }catch(error){if(next===sequence.current)setError((error as Error).message);}
 },[request]);
 useEffect(()=>{
  if(!open)return;
  void load();
  const timer=window.setInterval(()=>{if(!document.hidden&&!active.current)void load();},30000);
  return ()=>{window.clearInterval(timer);sequence.current++;};
 },[open,load]);
 async function act(action:string,card?:Card){
  if(active.current)return;
  if(action==='remove'&&!window.confirm('Permanently remove the saved card ending in '+card?.last4+' from Stripe?'))return;
  if(action==='retry'&&!window.confirm('Retry the outstanding membership payment of '+dollars(billing?.amountDue||0)+' using the default payment method?'))return;
  active.current=true;sequence.current++;setBusy(action);setNotice('');setError('');
  try{
   const result=await request(action,card?.id,action==='retry'?billing:null);
   await load();
   setNotice(action==='send'?'Secure card update email submitted.':action==='default'?'Default payment method updated in Stripe.':action==='remove'?'Card removed from Stripe.':result.paid?'Stripe confirmed payment. Membership status will refresh after settlement.':'Stripe received the retry. Check the invoice status before trying again.');
   if(action==='retry')window.dispatchEvent(new Event('selahflow:memberships-updated'));
  }catch(error){setError((error as Error).message);}
  finally{active.current=false;setBusy('');}
 }
 return <div className="sf-client-card-attendance">
  {amount>0&&<p><strong>{dollars(amount)}</strong> {intervalCount>1?'every '+intervalCount+' '+interval+'s':'per '+(interval||'billing period')}</p>}
  <details onToggle={e=>setOpen(e.currentTarget.open)}>
   <summary>Update payment method</summary>
   {open&&!billing&&!error&&<p role="status">Loading cards from Stripe…</p>}
   {notice&&<p role="status">{notice}</p>}
   {error&&<p role="alert">{error} <button type="button" className="outline" disabled={!!busy} onClick={()=>void load()}>Refresh billing</button></p>}
   {billing&&<>
    {billing.updatedAt&&<p role="status">Client updated their card on {new Date(billing.updatedAt).toLocaleString('en-US',{timeZone:'America/New_York'})} Eastern.</p>}
    {!billing.cards.length&&<p>No saved cards for this Stripe membership.</p>}
    {billing.cards.map(card=><div className="sf-client-history-mini" key={card.id}>
     <p><strong>{card.brand.charAt(0).toUpperCase()+card.brand.slice(1)} •••• {card.last4}</strong> · Expires {String(card.month).padStart(2,'0')}/{card.year}{card.isDefault?' · Default payment method':''}</p>
     {billing.canManage&&!card.isDefault&&<div className="button-row">
      <button type="button" className="outline" disabled={!!busy} onClick={()=>void act('default',card)}>Set as default</button>
      {card.canRemove&&<button type="button" className="outline sf-client-remove" disabled={!!busy} onClick={()=>void act('remove',card)}>Remove card</button>}
     </div>}
    </div>)}
    {billing.canManage&&<button type="button" className="outline" disabled={!!busy} onClick={()=>void act('send')}>{busy==='send'?'Sending…':'Send secure card update link'}</button>}
    {billing.linkOpen&&<p>Waiting for the client to complete their Stripe update.</p>}
    {billing.canRetry&&billing.amountDue!==null&&<button type="button" className="outline" disabled={!!busy} onClick={()=>void act('retry')}>{busy==='retry'?'Retrying…':'Retry failed payment · '+dollars(billing.amountDue)}</button>}
   </>}
  </details>
 </div>;
}
