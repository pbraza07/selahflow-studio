'use client';
import {useState} from 'react';

type Props={id:string;checked:boolean;onSaved:(enabled:boolean)=>Promise<void>};

export default function PlayerWeeklyOverride({id,checked,onSaved}:Props){
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 async function change(enabled:boolean){
  setSaving(true);
  setError('');
  try{
   const response=await fetch('/api/studio/memberships',{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({action:'setWeeklyLimitOverride',id,enabled})
   });
   const result=await response.json();
   if(!response.ok)throw Error(result.error||'Unable to save the weekly session limit.');
   await onSaved(result.weeklyLimitOverride);
  }catch(e){setError((e as Error).message);}finally{setSaving(false);}
 }
 return <div>
  <label className="sf-toggle-row"><input type="checkbox" checked={checked} disabled={saving} aria-describedby={'player-weekly-help-'+id} onChange={e=>void change(e.target.checked)}/> Override weekly session limit</label>
  <small id={'player-weekly-help-'+id}>Allow extra sessions in the same week using this membership’s available credits.</small>
  {saving&&<small role="status">Saving weekly limit…</small>}
  {error&&<small role="alert">{error}</small>}
 </div>;
}
