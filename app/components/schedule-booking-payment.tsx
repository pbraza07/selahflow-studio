'use client';
import {useState,useRef} from 'react';
import OwnerOnsitePayment,{onsiteStatusMessage} from './owner-onsite-payment';

const methods:Record<string,string>={cash:'Cash',zelle:'Zelle',stripe:'Card (Stripe)',stripe_checkout:'Card (Stripe)',stripe_terminal:'Card (Stripe)'};
const payableStatuses=['Confirmed','Scheduled','Checked in','Checked-in','Completed','No-show'];
const money=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});

export default function ScheduleBookingPayment({appointment,config,onChanged}:{appointment:any;config:any;onChanged:()=>Promise<void>}){
 const [method,setMethod]=useState(''),[busy,setBusy]=useState(false),[message,setMessage]=useState(''),[error,setError]=useState('');
 const saving=useRef(false);
 const total=Number(appointment.price);
 const paid=appointment.paymentStatus==='paid';
 const recorded=String(appointment.paymentProvider||'');
 const canCorrect=paid&&['cash','zelle'].includes(recorded)&&!!appointment.paymentReference;
 const canCollect=!paid&&!appointment.membershipCovered&&Number.isFinite(total)&&total>0&&payableStatuses.includes(appointment.status);
 const chosen=method||(canCorrect?methods[recorded]:'');
 const manual=chosen==='Cash'||chosen==='Zelle';
 async function save(action:'manualReceipt'|'correctManualMethod'|'check'){
  if(saving.current)return;
  if(action!=='check'&&!manual)return;
  if(action==='manualReceipt'&&!window.confirm('Confirm receipt of '+money.format(total)+' by '+chosen+' for '+appointment.name+'?'))return;
  saving.current=true;setBusy(true);setMessage('');setError('');
  try{
   const response=await fetch('/api/studio/onsite-payment',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action,bookingId:appointment.id,...(action!=='check'?{confirmed:true,paymentMethod:chosen,expectedPrice:total,previousMethod:recorded}:{})})});
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Payment could not be updated.');
   setMessage(action==='check'?onsiteStatusMessage(result):action==='correctManualMethod'?'Payment method updated.':chosen+' payment recorded.');
   if(result.paid)await onChanged();
  }catch(error){setError((error as Error).message);}
  finally{saving.current=false;setBusy(false);}
 }
 return <section className="sf-schedule-payment" aria-label="Appointment payment">
  <h3>Payment</h3>
  <p><strong>{paid?'Paid':appointment.membershipCovered?'Covered by membership':total>0?'Payment due':'No payment due'}</strong>{Number.isFinite(total)&&total>0&&<> · {money.format(total)}</>}{paid&&methods[recorded]&&<> · {methods[recorded]}</>}</p>
  {(canCollect||canCorrect)&&<div className="sf-inline-actions">
   <label>{canCorrect?'Correct payment type':'Payment type'}<select value={chosen} disabled={busy} onChange={event=>setMethod(event.target.value)}>
    <option value="">Choose a payment type</option><option>Cash</option><option>Zelle</option>{canCollect&&<option value="card">Card (Stripe)</option>}
   </select></label>
   {canCollect&&manual&&<button type="button" className="primary" disabled={busy} onClick={()=>void save('manualReceipt')}>{busy?'Recording…':'Confirm payment'}</button>}
   {canCorrect&&<button type="button" className="outline" disabled={busy||chosen===methods[recorded]} onClick={()=>void save('correctManualMethod')}>Save payment type</button>}
  </div>}
  {canCollect&&chosen==='card'&&<div className="sf-inline-actions"><OwnerOnsitePayment appointment={appointment} config={config} cardOnly onChanged={onChanged}/><button type="button" className="outline" disabled={busy} onClick={()=>void save('check')}>{busy?'Checking…':'Verify card payment'}</button></div>}
  {message&&<p role="status">{message}</p>}{error&&<p role="alert">{error}</p>}
 </section>;
}
