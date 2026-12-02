'use client';
import {useState} from 'react';

export default function CreditCarryover({id,periodEnd,checked,count,left,onSaved}:{id:string;periodEnd:string;checked:boolean;count?:number;left:number;onSaved:()=>Promise<void>}){
 const [draft,setDraft]=useState<{enabled:boolean;quantity:string}|null>(null);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState('');
 const saved=checked?(count||1):0;
 const quantity=Number(draft?.quantity??saved);
 const maximum=saved+Math.max(0,left);
 const enabled=draft?.enabled??checked;
 const valid=Number.isInteger(quantity)&&quantity>0&&quantity<=maximum;
 async function save(enabled:boolean,quantity?:number){
  setSaving(true);setError('');
  try{
   const response=await fetch('/api/studio/memberships',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action:'setCreditCarryover',id,periodEnd,enabled,count:quantity})});
   const data=await response.json();
   if(!response.ok)throw Error(data.error||'Unable to save the carryover.');
   await onSaved();
   setDraft(null);
  }catch(e){setError((e as Error).message);}finally{setSaving(false);}
 }
 return <div><label className="sf-toggle-row"><input type="checkbox" checked={enabled} disabled={saving||(!enabled&&maximum<1)} onChange={e=>{setDraft({enabled:e.target.checked,quantity:String(saved||1)});setError('');}}/> Carry unused sessions into the next membership month</label>
  {enabled&&<div>
   <label>Credits to carry<input type="number" min={1} max={maximum} step={1} inputMode="numeric" value={draft?.quantity??saved} disabled={saving} onChange={e=>setDraft({enabled:true,quantity:e.target.value})}/></label>
   <small>Only unused, unreserved credits can be carried.</small>
   <div className="button-row">
    <button type="button" className="outline" disabled={saving||!valid||quantity===saved} onClick={()=>void save(true,quantity)}>Save carryover</button>
    {left>0&&<button type="button" className="outline" disabled={saving} onClick={()=>void save(true)}>Carry all available</button>}
   </div>
  </div>}
  {!enabled&&saved>0&&<button type="button" className="outline" disabled={saving} onClick={()=>void save(false)}>Remove carryover</button>}
  {saved>0&&<small>{saved} {saved===1?'credit':'credits'} set aside for next month.</small>}
  {saving&&<small role="status">Saving carryover…</small>}{error&&<small role="alert">{error}</small>}</div>;
}
