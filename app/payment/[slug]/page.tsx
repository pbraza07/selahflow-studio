'use client';
import PoweredBySelahFlow from '../../components/powered-by-selahflow';

import {focusClientAction} from '../../../lib/client-flow-focus.mjs';
import {useEffect,useState,useRef} from 'react';
import BookingPayment from '../../components/booking-payment';
import BusinessNavigation from '../../components/business-navigation';
import {themeStyles} from '../../../server/themes.mjs';
import type {CSSProperties} from 'react';
export default function PaymentReturn(){
 const [slug,setSlug]=useState(''),[status,setStatus]=useState('checking'),[amount,setAmount]=useState<number|null>(null),[retry,setRetry]=useState(0);
 const [access,setAccess]=useState<{bookingId:string;token:string}|null>(null);
 const [fee,setFee]=useState(0);
 const [preferOnsite,setPreferOnsite]=useState(false);
 const [description,setDescription]=useState(''),[linkError,setLinkError]=useState('');
 const [business,setBusiness]=useState<any>(null);
 const paymentResult=useRef<HTMLElement>(null);
 useEffect(()=>{if(status!=='checking')focusClientAction(paymentResult.current);},[status]);
 useEffect(()=>{const slug=window.location.pathname.split('/')[2]||'';let stopped=false;void fetch('/api/booking?slug='+encodeURIComponent(slug)).then(r=>r.json()).then(d=>{if(!stopped&&d.config)setBusiness(d.config);}).catch(()=>{});return()=>{stopped=true;};},[]);
 useEffect(()=>{
  const slug=window.location.pathname.split('/')[2]||'';setSlug(slug);
  try{setAccess(JSON.parse(sessionStorage.getItem('selahflow:payment:'+slug)||'null'));}catch{}
  const query=new URLSearchParams(window.location.search),session=query.get('session_id');
  const fragment=new URLSearchParams(window.location.hash.slice(1));setPreferOnsite(fragment.get('choice')==='onsite');
  if(!session&&fragment.has('token')){
   const access={bookingId:fragment.get('booking_id')||'',token:fragment.get('token')||''};
   setAccess(access);let stopped=false;
   void fetch('/api/public/payments/booking',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'preview',slug,...access})}).then(async r=>{const d=await r.json();if(stopped)return;if(!r.ok)throw Error(d.error);setStatus(d.status);setAmount(d.amountCents);setFee(d.processingFeeCents||0);setDescription(d.business+' · '+d.date+' · '+String(Math.floor(d.start/60)).padStart(2,'0')+':'+String(d.start%60).padStart(2,'0')+' Eastern');}).catch(e=>{if(!stopped){setStatus('invalid_link');setLinkError(e.message||'Payment link unavailable.');}});
   return()=>{stopped=true;};
  }
  if(!session){setStatus(query.get('cancelled')?'cancelled':'unavailable');return;}
  let cancelled=false,attempts=0;
  const check=async()=>{try{
   const r=await fetch('/api/public/payments/booking?slug='+encodeURIComponent(slug)+'&session_id='+encodeURIComponent(session),{cache:'no-store'}),d=await r.json();
   if(cancelled)return;if(!r.ok)throw Error();setStatus(d.status);setAmount(d.amountCents);
   if(d.status==='paid'||d.status==='expired'||++attempts>=10)clearInterval(timer);
  }catch{if(!cancelled)setStatus('unavailable');clearInterval(timer);}};
  const timer=setInterval(check,3000);void check();return()=>{cancelled=true;clearInterval(timer);};
 },[retry]);
 return <div data-selah-theme="true" style={business?themeStyles(business.theme,business.brand_primary,business.brand_background) as CSSProperties:undefined}><BusinessNavigation slug={slug} name={business?.name||'Booking payment'}/><main ref={paymentResult} tabIndex={-1} aria-label="Booking payment next step" className="public-loading" style={{maxWidth:640,margin:'40px auto',padding:24}}><h1>{status==='paid'?'Payment received':status==='cancelled'?'Checkout cancelled':preferOnsite?'Pay on Site':'Booking payment'}</h1>
  <p role="status">{status==='covered'?'No payment is due for this free or membership-covered booking.':preferOnsite&&status!=='paid'?'Select Pay on Site below to save your preference. Payment remains due until the business collects it.':status==='onsite'?'Payment is due at the business. Select Pay on Site below to save your preference.':status==='ready'?'Select Make Payment to pay securely with Stripe. Services with approval turned off do not require owner approval.':['full','awaiting_approval'].includes(status)?'':status==='invalid_link'?linkError:status==='paid'?'Your payment has been recorded.':status==='cancelled'?(access?'Checkout was cancelled. Your booking remains saved and unpaid; you can retry below.':'Checkout was cancelled. Your booking remains saved. Check your registration to retry payment.'):status==='unavailable'?'We could not verify the payment yet. Do not pay again if your bank shows a payment; retry verification or contact the business.':status==='expired'?'This checkout link has expired. Check your registration to retry payment.':'Checking your payment with Stripe. Please wait before trying another payment.'}</p>
  {status==='full'&&<p role="status"><strong>Session is now full.</strong> Please choose another session. Booking and payment are unavailable for this request.</p>}
  {status==='awaiting_approval'&&<p role="status">Payment becomes available after the business accepts your booking.</p>}
  {['full','awaiting_approval'].includes(status)&&<button className="outline" onClick={()=>setRetry(v=>v+1)}>Refresh availability</button>}
  {description&&<p>{description}</p>}
  {['paid','ready','onsite'].includes(status)&&amount!==null&&<p>Total: ${(amount/100).toFixed(2)}{fee>0&&<> · Includes ${(fee/100).toFixed(2)} processing fee</>}</p>}
  {['unavailable','pending','checking'].includes(status)&&<button className="outline" onClick={()=>{setStatus('checking');setRetry(v=>v+1);}}>Check payment status</button>}
  {['ready','onsite','awaiting_approval','cancelled','expired'].includes(status)&&access&&<BookingPayment slug={slug} id={access.bookingId} token={access.token} pending={status==='awaiting_approval'} preferOnsite={preferOnsite}/>}
  <p><a href={'/book/'+slug+'#registration-status'}>Check registration &amp; membership</a></p><small>No card details are stored in SelahFlow.</small>
 </main><PoweredBySelahFlow/></div>;
}
