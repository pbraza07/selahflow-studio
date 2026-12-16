import {sharedService,sharedAppointmentService,teamSlotRemaining,serviceRemaining} from './shared-service-capacity.mjs';
import {isBlocked} from './booking-blockouts.mjs';
import {sessionInstances,recurrenceDates,recurringSessionForDate,validateRecurrence,originalSessionOccurrence} from './session-recurrence.mjs';
/** Pure, business-scoped session and appointment availability helpers.
 * Pending booking requests do not consume capacity until accepted.
 */
/** Business-local clock, independent of the Render server's UTC clock.
 * Same-day slots start on the next quarter hour with no arbitrary one-hour delay.
 */
export function easternClock(at=new Date()) {
 const parts=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',year:'numeric',
  month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(at);
 const values=Object.fromEntries(parts.filter(p=>p.type!=='literal').map(p=>[p.type,p.value]));
 return {date:values.year+'-'+values.month+'-'+values.day,
   minutes:Number(values.hour)*60+Number(values.minute)};
}
export function nextQuarterHour(minutes,interval=15) {
 if(!Number.isFinite(minutes)||minutes<0||minutes>=1440)throw Error('Invalid local clock minutes.');
 return Math.ceil((minutes+1)/interval)*interval;
}
export function appointmentData(appointment) {
  if (!appointment) return {};
  if (appointment.sessionId !== undefined) return appointment;
  try {
    return typeof appointment.data === 'string' ? JSON.parse(appointment.data) : (appointment.data || {});
  } catch {
    return {};
  }
}
export function activeAppointment(appointment) {
  return !['Cancelled', 'No-show'].includes(appointment.status);
}
export function overlaps(start, duration, otherStart, otherDuration) {
  return start < otherStart + otherDuration && otherStart < start + duration;
}
export function bookedSessionCount(appointments, sessionId) {
  return appointments.filter(a => activeAppointment(a) && appointmentData(a).sessionId === sessionId).length;
}
export function sessionRemaining(session, appointments) {
  if(session?.manuallyFull===true)return 0;
  return Math.max(0, Number(session.capacity) - bookedSessionCount(appointments, session.id));
}
export function sessionsForDate(config, date, staffId) {
  const services = Array.isArray(config.services) ? config.services : [];
  return sessionInstances(config,date,staffId)
    .map(x => ({...x, duration:services.find(s => s.id === x.service)?.duration || 0}))
    .filter(x => x.duration > 0);
}
/** Existing sessions default to scheduled starts only. Explicitly uncheck to allow other times. */
export function sessionTimeRestricted(config,staff,services){
 const selected=services.map(service=>(config.services||[]).find(item=>item.id===service.id)||service);
 return selected.some(service=>service.scheduledSessionsOnly===true||
  (config.bookableSessions||[]).some(session=>session.staff===staff&&session.service===service.id&&session.onlyScheduledTime!==false));
}
export function selectedSession(config, date, staffId, services, start, occurrenceId = null) {
  if (services.length !== 1) return null;
  return sessionsForDate(config, date, staffId)
    .find(x => x.service === services[0].id && x.start === start && (!occurrenceId || x.id === occurrenceId)) || null;
}
export function validateBookableSessions(config) {
  const sessions = config.bookableSessions ?? [];
  if (!Array.isArray(sessions) || sessions.length > 200)
    throw Error('A business may configure up to 200 sessions.');
  const ids = new Set();
  const fullSessionIds=config.fullSessionIds??[];
  if(!Array.isArray(fullSessionIds)||fullSessionIds.length>500||
     new Set(fullSessionIds).size!==fullSessionIds.length||
     fullSessionIds.some(id=>typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,100}$/.test(id)))
    throw Error('Check sessions marked as full.');
  for (const session of sessions) {
    const service = (config.services || []).find(x => x.id === session.service);
    const member = (config.staff || []).find(x => x.id === session.staff);
    if (!session || typeof session.id !== 'string' || !/^[a-zA-Z0-9_-]{1,80}$/.test(session.id) ||
        ids.has(session.id) || typeof session.date !== 'string' ||
        !/^\d{4}-\d{2}-\d{2}$/.test(session.date) ||
        Number.isNaN(Date.parse(session.date + 'T12:00:00Z')) ||
        new Date(session.date + 'T12:00:00Z').toISOString().slice(0,10) !== session.date ||
        !Number.isInteger(session.start) || session.start % 15 !== 0 ||
        (session.onlyScheduledTime !== undefined && typeof session.onlyScheduledTime !== 'boolean') ||
        (session.membershipCreditAllowed !== undefined && typeof session.membershipCreditAllowed !== 'boolean') ||
        !Number.isInteger(session.capacity) || session.capacity < 1 || session.capacity > 100 ||
        !service || !member || !member.services.includes(service.id) ||
        !Number.isInteger(service.duration) || service.duration < 15 || service.duration > 480 ||
        !['minutes','hours'].includes(service.durationUnit || 'minutes') ||
        session.start < config.open * 60 ||
        session.start + service.duration + config.buffer > config.close * 60)
      throw Error('Check each session date, service, team member, start time, capacity and business hours.');
    validateRecurrence(session);
    ids.add(session.id);
  }
  // Overrides are a single-date reschedule of an existing recurring session.
  // Preserve the ID so already registered customers remain assigned.
  const overrides=config.sessionOverrides||[];
  if(!Array.isArray(overrides)||overrides.length>500)throw Error('Too many rescheduled occurrences.');
  const overrideIds=new Set();
  for(const override of overrides){
    if(!override||typeof override!=='object'||typeof override.id!=='string'||
        overrideIds.has(override.id))throw Error('Invalid or duplicate session reschedule.');
    const original=originalSessionOccurrence(config,override.id);
    if(!original||!original.recurring||original.seriesId!==override.seriesId||
       original.date!==override.originalDate)
      throw Error('This rescheduled date no longer belongs to the recurring series. Restore the series before editing its rule.');
    const service=config.services.find(s=>s.id===override.service);
    const member=config.staff.find(s=>s.id===override.staff);
    if(typeof override.date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(override.date)||
       Number.isNaN(Date.parse(override.date+'T12:00:00Z'))||
       new Date(override.date+'T12:00:00Z').toISOString().slice(0,10)!==override.date||
       !Number.isInteger(override.start)||override.start%15!==0||
       !Number.isInteger(override.capacity)||override.capacity<1||override.capacity>100||
       !service||!member||!member.services.includes(service.id)||
       !Number.isInteger(service.duration)||service.duration<15||service.duration>480||
       override.start<config.open*60||
       override.start+service.duration+config.buffer>config.close*60)
      throw Error('Check the rescheduled session date, time, service, team member, capacity and business hours.');
    overrideIds.add(override.id);
  }
  for(let i=0;i<sessions.length;i++)for(let j=i+1;j<sessions.length;j++)if(originalSessionOccurrence({bookableSessions:[sessions[i]]},sessions[j].id)||originalSessionOccurrence({bookableSessions:[sessions[j]]},sessions[i].id))throw Error('Recurring session occurrence IDs must be unique.');
  // Compare only overlapping staff/time templates, without flattening ten years
  // of every series into hundreds of thousands of calendar objects.
  const templates=[...sessions,...overrides],dates=new Map();
  const generatedDates=t=>{if(!dates.has(t))dates.set(t,recurrenceDates(t));return dates.get(t);};
  const isPresent=(t,date)=>{const occurrence=recurringSessionForDate(t,date);return occurrence&&(!sessions.includes(t)||!overrideIds.has(occurrence.id));};
  for(let i=0;i<templates.length;i++)for(let j=i+1;j<templates.length;j++){
   const a=templates[i],b=templates[j];if(a.cancelled||b.cancelled||a.staff!==b.staff)continue;
   const da=config.services.find(s=>s.id===a.service).duration+config.buffer,db=config.services.find(s=>s.id===b.service).duration+config.buffer;
   if(!overlaps(a.start,da,b.start,db)||a.date>(b.repeat?.until||b.date)||b.date>(a.repeat?.until||a.date))continue;
   const ad=generatedDates(a),bd=generatedDates(b),scan=ad.length<=bd.length?ad:bd;
   if(scan.some(date=>isPresent(a,date)&&isPresent(b,date)))throw Error('Sessions for the same team member cannot overlap, including preparation time.');
  }
  return sessions;
}
export function validateExistingSessionReservations(oldInput,newInput,appointments) {
 const oldConfig=Array.isArray(oldInput)?{bookableSessions:oldInput}:oldInput||{};
 const newConfig=Array.isArray(newInput)?{bookableSessions:newInput}:newInput||{};
 const counts=new Map();
 for(const appointment of appointments||[]){
  if(!activeAppointment(appointment))continue;
  const id=appointmentData(appointment).sessionId;
  if(!id)continue;
  const date=appointment.date||oldConfig.bookableSessions?.find(x=>x.id===id)?.date;
  if(!date)continue;
  const old=sessionInstances(oldConfig,date).find(x=>x.id===id);
  if(!old)continue; // Legacy bookings with obsolete settings remain untouched.
  const key=date+'|'+id;
  counts.set(key,{old,date,id,count:(counts.get(key)?.count||0)+1});
 }
 for(const {old,date,id,count} of counts.values()){
  // Removing an entire definition stops publication; existing bookings remain
  // immutable reservations. Shortening/editing a retained series stays guarded.
  if(!(newConfig.bookableSessions||[]).some(row=>row.id===(old.seriesId||old.id)))continue;
  const next=sessionInstances(newConfig,date).find(x=>x.id===id);
  if(!next||next.date!==old.date||next.staff!==old.staff||
     next.start!==old.start||next.service!==old.service||
     next.capacity<count)
    throw Error('This session has confirmed customers. Keep its schedule and capacity at or above the booked count.');
  if(oldConfig.services?.length&&newConfig.services?.length){
   const oldDuration=oldConfig.services.find(s=>s.id===old.service)?.duration;
   const nextDuration=newConfig.services.find(s=>s.id===next.service)?.duration;
   if(oldDuration!==nextDuration)
    throw Error('A service with confirmed session customers cannot change duration.');
  }
 }
}
export function bookingDateRange(anchor, mode) {
  if (typeof anchor !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(anchor) ||
      Number.isNaN(Date.parse(anchor + 'T12:00:00Z')) ||
      new Date(anchor + 'T12:00:00Z').toISOString().slice(0,10) !== anchor)
    throw Error('Choose a valid calendar date.');
  if (!['day','week','month'].includes(mode)) throw Error('Choose a calendar view.');
  const ref = new Date(anchor + 'T12:00:00Z');
  if (mode === 'week') ref.setUTCDate(ref.getUTCDate() - ref.getUTCDay());
  if (mode === 'month') ref.setUTCDate(1);
  const count = mode === 'day' ? 1 : mode === 'week' ? 7 :
    new Date(Date.UTC(ref.getUTCFullYear(), ref.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({length:count}, (_,i) => {
    const d = new Date(ref);
    d.setUTCDate(ref.getUTCDate() + i);
    return d.toISOString().slice(0,10);
  });
}
export function computeDayAvailability({config, date, staff, services, appointments, reservedSlots, today, nowMinutes, capacityOpen}) {
  const active = (appointments || []).filter(a => (!a.date || a.date === date) && activeAppointment(a));
  const groupAppointments = active.filter(a => appointmentData(a).sessionId);
  const allSessions = sessionsForDate(config,date,staff);
  const matching = allSessions.filter(x => services.length === 1 && x.service === services[0].id);
  const minutes = new Set(reservedSlots || []);
  const slots = [];
  const sessionAvailability = {};
  const duration = services.reduce((n,s) => n + s.duration,0);
  const buffer = config.buffer || 0;
  const interval = [5,10,15,20,30,60].includes(config.bookingInterval)?config.bookingInterval:15;
  const earliest = date === today ? nextQuarterHour(nowMinutes,interval) : 0;
  const starts = new Set(matching.map(s=>s.start));
  if(date>=today&&!sessionTimeRestricted(config,staff,services)){
    for(let start=Math.ceil(config.open*60/interval)*interval;start+duration+buffer<=config.close*60;start+=interval)starts.add(start);
  }
  const fullSessions = [];
  for (const start of [...starts].sort((a,b)=>a-b)) {
    const session = matching.find(s => s.start === start);
    // Owner-configured starts are explicit and may fall between regular intervals.
    const upcoming=date>today||date===today&&(session?start>nowMinutes:start>=earliest);
    const fits=upcoming&&start>=config.open*60&&start+duration+buffer<=config.close*60&&!isBlocked(config,date,staff,start,duration+buffer);
    if(!session&&!fits)continue;
    const staffRemaining=teamSlotRemaining(active,config.services||[],services,staff,start,duration,buffer,session?.id);
    const staffCollision=staffRemaining===0;
    const occupied = [...minutes].some(slot => {
      const t=typeof slot==='number'?slot:slot.minute;
      if(t<start||t>=start+duration+buffer)return false;
      const appointment=typeof slot==='object'?active.find(a=>a.id===slot.appointment):null;
      return !appointment||(session?appointmentData(appointment).sessionId!==session.id:!sharedService(services)||!sharedAppointmentService(appointment,config.services||[]));
    });
    if (session) {
      const remaining = fits&&!occupied&&!staffCollision ? sessionRemaining(session,active) : 0;
      fullSessions.push({id:session.id,date,staff,service:session.service,start,capacity:session.capacity,manuallyFull:session.manuallyFull===true,remaining});
      if(upcoming)sessionAvailability[start] = {remaining,capacity:session.capacity,id:session.id,membershipCreditAllowed:session.membershipCreditAllowed!==false};
      if (remaining > 0) slots.push(start);
    } else {
      const reservedForSession = allSessions.some(s =>
        overlaps(start,duration+buffer,s.start,s.duration+buffer));
      const otherGroupBooking = groupAppointments.some(a => a.staff === staff &&
        overlaps(start,duration+buffer,Number(a.start),Number(a.duration)+buffer));
      const ordinaryAppointments = active.filter(a => !appointmentData(a).sessionId);
      if (!occupied && !reservedForSession && !staffCollision && !otherGroupBooking &&
          capacityOpen(ordinaryAppointments,services,start,duration)){
        slots.push(start);
        const shared=sharedService(services);
        if(shared)sessionAvailability[start]={remaining:Math.min(staffRemaining,serviceRemaining(ordinaryAppointments,shared,start,duration)),capacity:shared.maxSlots,membershipCreditAllowed:shared.membershipCreditAllowed!==false};
      }
    }
  }
  return {slots,sessionAvailability,sessions:fullSessions,earliestStart:date===today?earliest:null,firstAvailable:slots[0]??null};
}
