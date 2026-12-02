'use client';
import {useRef,useState} from 'react';
import {X} from 'lucide-react';
import MembershipModal from './membership-modal';

export type ClientNote={id:string;text:string;createdAt:string};
const easternTime=new Intl.DateTimeFormat('en-US',{
 timeZone:'America/New_York',year:'numeric',month:'short',day:'numeric',hour:'numeric',minute:'2-digit',second:'2-digit',timeZoneName:'short'
});

export default function OwnerClientNotes({name,notes,onAdd,onDelete}:{
 name:string;notes:ClientNote[];onAdd:(noteId:string,text:string)=>Promise<void>;onDelete:(noteId:string)=>Promise<void>
}){
 const [text,setText]=useState('');
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState('');
 const [removing,setRemoving]=useState<ClientNote|null>(null);
 const operation=useRef<{id:string;text:string}|null>(null);

 async function add(event:React.FormEvent<HTMLFormElement>){
  event.preventDefault();
  const note=text.trim();
  if(!note||busy)return;
  if(operation.current?.text!==note)operation.current={id:crypto.randomUUID(),text:note};
  setBusy(true);
  setError('');
  try{
   await onAdd(operation.current.id,note);
   operation.current=null;
   setText('');
  }catch(error){setError((error as Error).message);}
  finally{setBusy(false);}
 }

 async function remove(){
  if(!removing||busy)return;
  setBusy(true);
  setError('');
  try{await onDelete(removing.id);setRemoving(null);}
  catch(error){setError((error as Error).message);}
  finally{setBusy(false);}
 }

 return <section className="sf-client-note" aria-label={'Notes for '+name}>
  <form onSubmit={add}>
   <label>Note
    <textarea aria-label={'New note for '+name} rows={3} maxLength={1000} value={text} disabled={busy}
     onChange={event=>setText(event.target.value)}/>
   </label>
   <div className="sf-client-note-actions"><button type="submit" className="outline" disabled={busy||!text.trim()}>Add note</button></div>
   {!removing&&error&&<small role="alert">{error}</small>}
  </form>
  {notes.length>0&&<ul className="sf-client-note-list">
   {notes.map(note=>{
    const label=easternTime.format(new Date(note.createdAt));
    return <li key={note.id}>
     <div><p>{note.text}</p><small><time dateTime={note.createdAt}>{label}</time></small></div>
     <button type="button" className="outline" aria-label={'Delete note from '+label} disabled={busy} onClick={()=>{setError('');setRemoving(note);}}><X size={16} aria-hidden="true"/></button>
    </li>;
   })}
  </ul>}
  {removing&&<MembershipModal title="Delete note?" busy={busy} onClose={()=>{setError('');setRemoving(null);}}>
   <p>Remove the note saved on {easternTime.format(new Date(removing.createdAt))}?</p>
   {error&&<small role="alert">{error}</small>}
   <div className="sf-client-note-actions">
    <button type="button" className="outline" autoFocus disabled={busy} onClick={()=>{setError('');setRemoving(null);}}>Cancel</button>
    <button type="button" className="primary" disabled={busy} onClick={()=>void remove()}>{busy?'Deleting…':'Delete note'}</button>
   </div>
  </MembershipModal>}
 </section>;
}
