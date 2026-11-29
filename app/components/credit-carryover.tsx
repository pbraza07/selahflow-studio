'use client';
import {useState} from 'react';

export default function CreditCarryover({id,periodEnd,checked,count,left,onSaved}:{id:string;periodEnd:string;checked:boolean;count?:number;left:number;onSaved:()=>Promise<void>}){
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 async function change(enabled:boolean){
  setSaving(true);setError('');
  try{
   const response=await fetch('/api/studio/memberships',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'setCreditCarryover',id,periodEnd,enabled})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Unable to save the carryover.');
   await onSaved();
  }catch(e){setError((e as Error).message);}finally{setSaving(false);}
 }
 return <div><label className="sf-toggle-row"><input type="checkbox" checked={checked} disabled={saving||(!checked&&left<1)} onChange={e=>void change(e.target.checked)}/> Carry all unused, unreserved sessions into the next membership month</label>
  {checked&&<small>{count||1} {(count||1)===1?'session':'sessions'} set aside for next month.</small>}
  {checked&&left>0&&<button type="button" disabled={saving} onClick={()=>void change(true)}>Include any newly available sessions</button>}
  {saving&&<small role="status">Saving carryover…</small>}{error&&<small role="alert">{error}</small>}</div>;
}
