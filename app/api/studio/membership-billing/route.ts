import {requireOwner} from '../../../../lib/auth';
import {getPool} from '../../../../server/database.mjs';
import {manageMembershipBilling} from '../../../../server/client-membership-billing.mjs';
import {trustedOrigin,validOrigin} from '../../../../server/security.mjs';

export const runtime='nodejs';
export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','X-Content-Type-Options':'nosniff'};
export async function POST(req:Request){
 if(!validOrigin(req))return Response.json({error:'Invalid request origin.'},{status:403,headers});
 try{
  const owner=await requireOwner(req);
  const raw=await req.text();
  if(raw.length>2048)return Response.json({error:'Invalid billing request.'},{status:400,headers});
  const input=JSON.parse(raw);
  const {id,action,method,operationId,invoiceId,amountDue}=input||{};
  if(typeof id!=='string'||!/^[a-zA-Z0-9_-]{1,120}$/.test(id)||
     !['view','send','default','remove','retry','pause','resume'].includes(action)||
     action!=='view'&&(typeof operationId!=='string'||!/^[a-f0-9-]{36}$/i.test(operationId))||
     ['default','remove'].includes(action)&&(typeof method!=='string'||!/^pm_[A-Za-z0-9]+$/.test(method))||
     action==='retry'&&(typeof invoiceId!=='string'||!/^in_[A-Za-z0-9]+$/.test(invoiceId)||!Number.isSafeInteger(amountDue)||amountDue<=0))
   return Response.json({error:'Invalid billing request.'},{status:400,headers});
  const result=await manageMembershipBilling(getPool(),{owner,id,action,method,origin:trustedOrigin(req),operationId,invoiceId,amountDue});
  return Response.json(result,{headers});
 }catch(error){
  const message=(error as Error).message;
  return Response.json({error:message==='AUTH_REQUIRED'?'Sign in to manage this membership.':message||'Membership billing is temporarily unavailable.'},
   {status:message==='AUTH_REQUIRED'?401:409,headers});
 }
}
