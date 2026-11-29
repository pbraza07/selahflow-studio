'use client';
import {useState} from 'react';

export default function AttendanceActions({appointment,busy,onStatus}:{appointment:any;busy:boolean;onStatus:(a:any,status:string)=>void}){
 const [weeklyOverride,setWeekly]=useState(false);
 const [nextPeriod,setNext]=useState(false);
 if(!appointment||['Cancelled','Completed'].includes(appointment.status))return null;
 const status=appointment.status==='Checked-in'?'Checked in':appointment.status;
 const disabled=busy||appointment.sample;
 function save(attendance:string){
  onStatus({...appointment,weeklyOverride,nextPeriod},attendance);
 }
 return <div className="sf-attendance-actions">
  {status!=='Checked in'&&<button type="button" className="outline" disabled={disabled} onClick={()=>save('Checked in')}>Check in</button>}
  {status!=='No-show'&&<button type="button" className="outline" disabled={disabled} onClick={()=>save('No-show')}>No-show</button>}
  {appointment.memberNumber&&<details><summary>Membership credit options</summary>
   <label><input type="checkbox" disabled={disabled} checked={weeklyOverride} onChange={e=>setWeekly(e.target.checked)}/> Override weekly limit for this visit</label>
   <label><input type="checkbox" disabled={disabled} checked={nextPeriod} onChange={e=>setNext(e.target.checked)}/> Use next membership month’s credit</label>
   {nextPeriod&&['Checked in','No-show'].includes(status)&&<button type="button" className="outline" disabled={disabled} onClick={()=>save(status)}>Apply to this {status==='No-show'?'no-show':'check-in'}</button>}
  </details>}
 </div>;
}
