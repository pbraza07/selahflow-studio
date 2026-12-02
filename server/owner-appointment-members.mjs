import {hasUsableMembership,pausedMembershipCreditOpen,remainingMembershipSessions} from './member-badge-state.mjs';

export const ownerMemberRosterSQL=`
 SELECT 'membership' AS source,m.member_number,m.customer_name AS name,m.customer_email AS email,
  p.name AS membership_name,m.status AS membership_status,m.sessions_included,m.sessions_used,
  m.date_of_birth::text AS date_of_birth,COALESCE(p.badge,g.badge) AS membership_badge,m.paused_credit_until
 FROM customer_memberships m
 JOIN businesses b ON b.id=m.business_id
 JOIN membership_plans p ON p.id=m.plan_id
 LEFT JOIN membership_groups g ON g.id=p.group_id AND g.business_id=m.business_id
 WHERE b.owner_id=$1 AND m.member_number IS NOT NULL
 UNION ALL
 SELECT 'booking' AS source,c.member_number,concat(c.first_name,' ',c.last_name) AS name,
  c.email,NULL::text,NULL::text,NULL::integer,NULL::integer,c.date_of_birth::text,NULL::jsonb,NULL::timestamptz
 FROM customer_booking_ids c JOIN businesses b ON b.id=c.business_id
 WHERE b.owner_id=$1
 UNION ALL
 SELECT 'profile' AS source,p.member_number,p.name,p.email,
  NULL::text,NULL::text,NULL::integer,NULL::integer,p.date_of_birth::text,NULL::jsonb,NULL::timestamptz
 FROM business_client_profiles p
 WHERE p.owner=$1 AND p.deleted_at IS NULL AND p.member_number IS NOT NULL
`;

export async function loadOwnerMemberRoster(client,owner){
 const found=await client.query(ownerMemberRosterSQL,[owner]);
 return found.rows;
}
const normalName=value=>String(value||'').trim().toLowerCase().replace(/\s+/g,' ');
const normalEmail=value=>String(value||'').trim().toLowerCase();
const normalId=value=>String(value||'').trim().toUpperCase();

/**
 * Prefer a stored immutable member ID; only resolve legacy bookings from a
 * uniquely matching full name + email (and DOB when present). Email alone is
 * not sufficient, because siblings may share a parent's address.
 */
export function ownerAppointmentMember(appointment,roster=[]){
 const data=appointment||{};
 const explicit=normalId(data.memberNumber);
 const validRecords=roster.filter(row=>normalId(row.member_number));
 let number=explicit;
 if(!number){
  const name=normalName(data.name||data.customerName);
  const email=normalEmail(data.email||data.customerEmail);
  const birth=String(data.dateOfBirth||'').slice(0,10);
  if(!name||!email)return {memberNumber:'',membership:null};
  const candidates=validRecords.filter(row=>
   normalName(row.name)===name&&normalEmail(row.email)===email&&
   (!birth||!row.date_of_birth||String(row.date_of_birth).slice(0,10)===birth)
  );
  const ids=[...new Set(candidates.map(row=>normalId(row.member_number)))];
  if(ids.length===1)number=ids[0];
 }
 const membership=validRecords.find(row=>row.source==='membership'&&normalId(row.member_number)===number)||null;
 return {memberNumber:number,membership};
}

export function decorateOwnerAppointments(appointments,roster=[]){
 return (appointments||[]).map(appt=>{
  const {memberNumber,membership}=ownerAppointmentMember(appt,roster);
  const included=membership?Number(membership.sessions_included):null;
  const used=membership?Number(membership.sessions_used):null;
  return {...appt,memberNumber:memberNumber||null,
   membershipName:membership?.membership_name||null,
   membershipBadge:membership?.membership_badge||null,
   membershipStatus:membership?.membership_status||null,
   membershipSessionsIncluded:included,membershipSessionsUsed:used,
   membershipSessionsRemaining:membership?(membership.membership_status==='paused'&&!pausedMembershipCreditOpen({status:'paused',paused_credit_until:membership.paused_credit_until})?0:remainingMembershipSessions(included,used)):null,
   membershipHasCredits:!!membership&&hasUsableMembership(membership)
  };
 });
}

/** Resolve an explicitly selected owner-booking client within this owner's roster. */
export function resolveOwnerBookingMember(input,roster=[]){
 const id=normalId(input.memberNumber);
 if(!id)return ownerAppointmentMember(input,roster).memberNumber;
 if(!/^[A-Z]{2}([0-9]{4}|[0-9]{6})$/.test(id))throw Error('Enter a valid Membership / Client ID.');
 const candidates=roster.filter(row=>normalId(row.member_number)===id);
 if(!candidates.length)throw Error('Membership / Client ID was not found in this business. Reload saved details or clear the ID.');
 if(!candidates.some(row=>normalName(row.name)===normalName(input.name)&&normalEmail(row.email)===normalEmail(input.email)))throw Error('Client details do not match this ID. Reload saved details or clear the ID to book another client.');
 return id;
}
