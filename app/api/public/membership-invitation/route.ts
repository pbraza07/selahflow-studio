import {processingFeeRate} from '../../../../server/processing-fee.mjs';
import {membershipUsageSummary} from '../../../../server/membership-weekly.mjs';
import {couponTotal,quoteCoupon} from '../../../../server/business-coupons.mjs';
import {getPool} from '../../../../server/database.mjs';
import {invitationDetails} from '../../../../server/membership-invitations.mjs';
import {startMembershipCheckout} from '../../../../server/membership-checkout.mjs';
import {validOrigin,trustedOrigin} from '../../../../server/security.mjs';
export const runtime='nodejs';export const dynamic='force-dynamic';
const headers={'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer'};
export async function POST(req:Request){if(!validOrigin(req))return Response.json({error:'Invalid origin.'},{status:403,headers});try{const body=await req.json(),pool=getPool(),m=await invitationDetails(pool,body.token);
 if(body.action==='quoteCoupon')return Response.json(await quoteCoupon(pool,m.business_id,body.couponCode,Number(m.price_cents)),{headers});
 if(body.action==='details'){
  const saved=(await pool.query('SELECT s.data FROM settings s JOIN businesses b ON b.owner_id=s.owner WHERE b.id=$1',[m.business_id])).rows[0]?.data;
  const rate=processingFeeRate(typeof saved==='string'?JSON.parse(saved):saved);
  return Response.json({processingFeeBps:rate,billingType:m.billing_type,business:m.business_name,name:m.customer_name,memberNumber:m.member_number,plan:m.plan_name,description:m.description,usageSummary:membershipUsageSummary(m.weekly_sessions,m.plan_sessions,m.billing_type,m.package_valid_days),sessions:m.plan_sessions,ownerDiscount:m.owner_coupon?{description:m.owner_coupon.code,duration:m.owner_coupon.duration,totalCents:couponTotal(m.owner_coupon,m.price_cents)}:null,priceCents:m.price_cents,interval:m.interval_unit,intervalCount:m.interval_count},{headers});
 }
 if(body.action!=='checkout'||body.accepted!==true)throw Error('Accept the payment and offer terms before payment.');
 const parts=String(m.customer_name).trim().split(/\s+/),firstName=parts.shift()||'',lastName=parts.join(' ');
 return Response.json(await startMembershipCheckout(pool,{requestId:m.id,slug:m.slug,planId:m.plan_id,firstName,lastName,name:m.customer_name,email:m.customer_email,phone:m.customer_phone,dateOfBirth:m.date_of_birth?new Date(m.date_of_birth).toISOString().slice(0,10):null,memberNumber:m.member_number,customAnswers:m.registration_answers,termsAccepted:true,recurringAccepted:true,expectedTotalCents:body.expectedTotalCents,expectedRenewalCents:body.expectedRenewalCents,couponCode:m.owner_coupon?.code||body.couponCode},trustedOrigin(req),undefined,{invitedMembershipId:m.id}),{headers});
 }catch(e){return Response.json({error:(e as Error).message},{status:400,headers});}}
