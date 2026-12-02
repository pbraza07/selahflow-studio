'use client';

import {useRef,useState} from 'react';

export default function MembershipPause({id,paused,stripeBilling,creditsUntil}:{id:string;paused:boolean;stripeBilling:boolean;creditsUntil?:string|null}){
 const [busy,setBusy]=useState(false);
 const [feedback,setFeedback]=useState('');
 const [error,setError]=useState(false);
 const request=useRef<{action:string;id:string}|null>(null);
 const creditEnd=creditsUntil?new Date(creditsUntil):null;
 const creditEndLabel=creditEnd&&creditEnd>new Date()?creditEnd.toLocaleDateString('en-US',{month:'short',day:'numeric',year:'numeric',timeZone:'America/New_York'}):null;
 const action=paused?'resume':'pause';
 async function change(){
  const prompt=paused
   ? stripeBilling
    ? 'Resume this membership? Stripe will restart collection on the existing billing schedule. Access returns for a paid period.'
    : 'Resume this membership? Access returns for a paid period. You can record the next payment if the prior period ended.'
   : 'Pause this membership? Automatic payments stop now. Remaining credits stay available until the current paid cycle ends. New credits are on hold until you resume.';
  if(busy||!window.confirm(prompt))return;
  if(request.current?.action!==action)request.current={action,id:crypto.randomUUID()};
  setBusy(true);setFeedback('');setError(false);
  try{
   const response=await fetch('/api/studio/membership-billing',{method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({id,action,operationId:request.current.id})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Unable to update this membership.');
   request.current=null;
   setFeedback(data.status==='paused'?'Membership paused.':data.status==='expired'?'Membership resumed. Access returns after payment.':'Membership resumed.');
   window.dispatchEvent(new Event('selahflow:memberships-updated'));
  }catch(err){setError(true);setFeedback((err as Error).message);}
  finally{setBusy(false);}
 }
 return <div>
  <button type="button" className="outline" disabled={busy} onClick={()=>void change()}>{busy?(paused?'Resuming…':'Pausing…'):(paused?'Resume membership':'Pause membership')}</button>
  {paused&&<small>{creditEndLabel?'Billing paused. Remaining credits expire '+creditEndLabel+'.':'Billing paused. The paid credit cycle has ended.'}</small>}
  {feedback&&<small role={error?'alert':'status'}>{feedback}</small>}
 </div>;
}
