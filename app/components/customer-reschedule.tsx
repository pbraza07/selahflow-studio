'use client';
import {useEffect,useRef,useState} from 'react';
import {timeLabel} from '../../lib/defaults';

type Position={date:string;start:number};
type Booking={source:Position;today:string;services:string[];status:string};
type Slot={start:number;remaining?:number};

async function request(slug:string,token:string,payload:Record<string,unknown>){
 const response=await fetch('/api/public/reschedule',{method:'POST',headers:{
  'Content-Type':'application/json',Authorization:'Bearer '+token
 },body:JSON.stringify({...payload,slug})});
 const result=await response.json();
 if(!response.ok)throw Error(result.error||'Unable to reschedule. Try again.');
 return result;
}

export default function CustomerReschedule({slug}:{slug:string}){
 const access=useRef('');
 const [booking,setBooking]=useState<Booking|null>(null);
 const [date,setDate]=useState('');
 const [slots,setSlots]=useState<Slot[]>([]);
 const [selected,setSelected]=useState<number|null>(null);
 const [error,setError]=useState('');
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [saved,setSaved]=useState<Position|null>(null);
 useEffect(()=>{
  let active=true;
  access.current=new URLSearchParams(window.location.hash.slice(1)).get('token')||'';
  request(slug,access.current,{action:'view'}).then(result=>{
   if(active){setBooking(result);setDate(result.source.date);}
  }).catch(e=>{if(active){setError(e.message);setLoading(false);}});
  return()=>{active=false;};
 },[slug]);
 useEffect(()=>{
  if(!booking||!date||saved)return;
  let active=true;
  setLoading(true);setError('');setSlots([]);setSelected(null);
  request(slug,access.current,{action:'availability',date}).then(result=>{if(active)setSlots(result.slots);})
   .catch(e=>{if(active)setError(e.message);}).finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[slug,booking,date,saved]);
 async function move(e:React.FormEvent){
  e.preventDefault();
  if(!booking||selected===null||saving||loading)return;
  setSaving(true);setError('');
  try{
   const result=await request(slug,access.current,{action:'move',date,start:selected,source:booking.source});
   setSaved(result.source);
  }catch(e){setError((e as Error).message);}finally{setSaving(false);}
 }
 return <main className="panel padded" style={{maxWidth:620,margin:'32px auto',width:'calc(100% - 32px)'}}>
  <h1>Reschedule appointment</h1>
  {booking&&<p>{booking.services.join(', ')}</p>}
  {saved?<div role="status"><strong>Appointment moved to {saved.date} at {timeLabel(saved.start)} Eastern.</strong>
   {booking?.status==='Awaiting approval'&&<p>Your updated request is awaiting approval.</p>}</div>:
   booking&&<form onSubmit={move} style={{display:'grid',gap:12}}>
    <p>Current time: {booking.source.date} at {timeLabel(booking.source.start)} Eastern</p>
    <label>New date<input type="date" min={booking.today} value={date} required disabled={saving} onChange={e=>{setLoading(!!e.target.value);setSlots([]);setSelected(null);setDate(e.target.value);}}/></label>
    <label>Available start times (Eastern)<select required value={selected??''} disabled={loading||saving||!slots.length} onChange={e=>setSelected(e.target.value===''?null:Number(e.target.value))}>
     <option value="">Choose a time</option>
     {slots.map(slot=><option key={slot.start} value={slot.start}>{timeLabel(slot.start)}{slot.remaining===undefined?'':` · ${slot.remaining} spaces left`}</option>)}
    </select></label>
    {!loading&&!slots.length&&!error&&<p>No other times are available. Choose another date.</p>}
    <button className="primary" disabled={selected===null||loading||saving}>{saving?'Rescheduling…':'Confirm new time'}</button>
   </form>}
  {loading&&<p role="status">Checking availability…</p>}
  {error&&<p role="alert">{error}</p>}
 </main>;
}
