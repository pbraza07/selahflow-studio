import {appointmentData,selectedSession} from './session-scheduling.mjs';

const requestStatuses={pending:'Awaiting approval',declined:'Declined',cancelled:'Cancelled'};

export async function listScheduleRequests(db,owner,config){
 const {rows}=await db.query(
  'SELECT id,date,staff_id,start_minute,duration,status,details FROM booking_requests WHERE owner_id=$1 AND appointment_id IS NULL',
  [owner]
 );
 return rows.map(row=>{
  const data=appointmentData({data:row.details});
  const serviceIds=Array.isArray(data.serviceIds)?data.serviceIds:[];
  const services=(config.services||[]).filter(service=>serviceIds.includes(service.id));
  const sessionId=data.sessionId||selectedSession(config,row.date,row.staff_id,services,row.start_minute)?.id;
  return {
   id:row.id,date:row.date,staff:row.staff_id,start:row.start_minute,duration:row.duration,
   status:requestStatuses[row.status]||row.status,bookingRequest:true,sessionId,
   name:data.customerName||'Customer',email:data.customerEmail,phone:data.customerPhone,
   services:Array.isArray(data.services)?data.services:services.map(service=>service.name),
   price:data.quotedPrice,customAnswers:data.customAnswers,customFieldLabels:data.customFieldLabels
  };
 });
}

export async function deleteScheduleBooking(pool,{owner,id,bookingRequest=false}){
 const client=await pool.connect();
 try{
  await client.query('BEGIN');
  await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[owner+':schedule']);
  if(!bookingRequest){
   // Match payment choice's request-before-appointment lock order.
   await client.query('SELECT id FROM booking_requests WHERE owner_id=$1 AND appointment_id=$2 FOR UPDATE',[owner,id]);
  }
  // A request open in Schedule may have been approved in another tab.
  const existing=bookingRequest
   ? await client.query('SELECT id FROM booking_requests WHERE owner_id=$1 AND id=$2 AND appointment_id IS NULL FOR UPDATE',[owner,id])
   : await client.query('SELECT id FROM appointments WHERE owner=$1 AND id=$2 FOR UPDATE',[owner,id]);
  if(!existing.rowCount)throw Error('This booking changed or was already removed. Refresh Schedule.');
  const payment=await client.query(
   "SELECT 1 FROM booking_payments p JOIN businesses b ON b.id=p.business_id WHERE b.owner_id=$1 AND p.booking_id=$2 AND p.status='pending' AND (p.terminal_payment_intent_id IS NOT NULL OR p.stripe_checkout_session_id IS NOT NULL)",
   [owner,id]
  );
  if(payment.rowCount)throw Error('Check or cancel the open card payment before deleting this booking.');
  let creditsRestored=0;
  if(bookingRequest){
   await client.query('DELETE FROM booking_requests WHERE owner_id=$1 AND id=$2',[owner,id]);
  }else{
   // The appointment trigger reverses only this booking's debits, in their original periods.
   const debit=await client.query(
    "SELECT count(*)::int AS count FROM membership_session_ledger l JOIN businesses b ON b.id=l.business_id WHERE b.owner_id=$1 AND l.appointment_id=$2 AND l.event_type='session_used'",
    [owner,id]
   );
   creditsRestored=debit.rows[0].count;
   await client.query('DELETE FROM slots WHERE owner=$1 AND appointment=$2',[owner,id]);
   await client.query('DELETE FROM booking_requests WHERE owner_id=$1 AND appointment_id=$2',[owner,id]);
   await client.query('DELETE FROM appointments WHERE owner=$1 AND id=$2',[owner,id]);
  }
  await client.query('COMMIT');
  return {ok:true,deleted:1,creditsRestored};
 }catch(error){await client.query('ROLLBACK');throw error;}
 finally{client.release();}
}
