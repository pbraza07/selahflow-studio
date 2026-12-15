import {getPool} from '../../../../server/database.mjs';
import {validOrigin} from '../../../../server/security.mjs';
import {customerReschedule,rescheduleAccess} from '../../../../server/client-reschedule.mjs';

export const runtime='nodejs';
const headers={'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow'};

export async function POST(req:Request){
 if(!validOrigin(req))return Response.json({error:'Invalid origin.'},{status:403,headers});
 const pool=getPool();
 try{
  const raw=await req.text();
  if(raw.length>2500)return Response.json({error:'Invalid request.'},{status:413,headers});
  const input=JSON.parse(raw);
  if(!['view','availability','move'].includes(input.action)||!/^[a-z0-9-]{1,100}$/.test(input.slug)||
   (input.action!=='view'&&(typeof input.date!=='string'||!input.date)))throw Error('Invalid request.');
  const token=req.headers.get('authorization')?.replace(/^Bearer /i,'')||'';
  const access=await rescheduleAccess(pool,input.slug,token);
  if(!access)return Response.json({error:'This reschedule link is invalid or expired. Request a fresh link from Check Membership Status.'},{status:403,headers});
  if(input.action!=='move')return Response.json(await customerReschedule(pool,access,input.action==='view'?{}:input),{headers});
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   await client.query('SELECT pg_advisory_xact_lock(hashtext($1))',[access.owner+':schedule']);
   const result=await customerReschedule(client,access,input);
   await client.query('COMMIT');
   return Response.json(result,{headers});
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
 }catch(e){
  const failure=e as Error & {code?:string};
  const error=failure.code==='23505'?'That time was just booked. Choose another time.':failure.code?'Unable to reschedule right now. Try again.':failure.message;
  return Response.json({error},{status:409,headers});
 }
}
