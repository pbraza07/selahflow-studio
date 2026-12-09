/** Services opt in to overlapping appointments through their shared-slot setting. */
export function serviceSlotCapacity(service){const n=service?.maxSlots??1;return Number.isInteger(n)&&n>=1&&n<=20?n:1;}
export function sharedService(services){return services.length===1&&services[0].shareTeamSlots===true&&serviceSlotCapacity(services[0])>1?services[0]:null;}
const dataOf=a=>{try{return typeof a.data==='string'?JSON.parse(a.data):a.data||{};}catch{return {};}};

export function sharedAppointmentService(appointment,catalog){
 const data=dataOf(appointment);
 if(data.sessionId)return null;
 const ids=Array.isArray(data.serviceIds)?data.serviceIds:[];
 const names=Array.isArray(data.services)?data.services:[];
 const matches=catalog.filter(s=>ids.length?ids.length===1&&ids[0]===s.id:names.length===1&&names[0]===s.name);
 return sharedService(matches);
}

function overlapping(existing,start,duration,buffer=0){
 const end=start+duration;
 return existing.map(a=>({appointment:a,start:Number(a.start),end:Number(a.start)+Number(a.duration)+buffer}))
  .filter(a=>a.start<end&&start<a.end);
}

function availableThroughout(windows,start,capacity){
 let remaining=capacity;
 for(const time of new Set([start,...windows.map(window=>Math.max(start,window.start))])){
  const active=windows.filter(window=>window.start<=time&&time<window.end);
  const limit=Math.min(capacity,...active.map(window=>window.capacity));
  remaining=Math.min(remaining,limit-active.length);
 }
 return Math.max(0,remaining);
}

export function teamSlotRemaining(existing,catalog,services,staff,start,duration,buffer,sessionId){
 const candidate=sessionId?null:sharedService(services);
 const windows=overlapping(existing.filter(a=>a.staff===staff&&(!sessionId||dataOf(a).sessionId!==sessionId)),start,duration+buffer,buffer);
 if(!candidate)return windows.length?0:1;
 return availableThroughout(windows.map(window=>({...window,capacity:serviceSlotCapacity(sharedAppointmentService(window.appointment,catalog))})),start,serviceSlotCapacity(candidate));
}

export function serviceRemaining(existing,service,start,duration){
 const matching=existing.filter(a=>{
  const data=dataOf(a);if(['Cancelled','No-show'].includes(a.status)||data.sessionId)return false;
  const ids=Array.isArray(data.serviceIds)?data.serviceIds:[],names=Array.isArray(data.services)?data.services:[];
  return ids.length?ids.includes(service.id):names.includes(service.name);
 });
 const capacity=serviceSlotCapacity(service);
 return availableThroughout(overlapping(matching,start,duration).map(window=>({...window,capacity})),start,capacity);
}
