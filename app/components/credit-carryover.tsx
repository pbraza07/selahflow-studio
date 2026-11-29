'use client';
import {useState} from 'react';

export default function CreditCarryover({id,periodEnd,checked,left,onSaved}:{id:string;periodEnd:string;checked:boolean;left:number;onSaved:()=>Promise<void>}){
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
 return <div><label className="sf-toggle-row"><input type="checkbox" checked={checked} disabled={saving||(!checked&&left<1)} onChange={e=>void change(e.target.checked)}/> Carry 1 unused credit into next membership month</label>
  {saving&&<small role="status">Saving carryover…</small>}{error&&<small role="alert">{error}</small>}</div>;
}
