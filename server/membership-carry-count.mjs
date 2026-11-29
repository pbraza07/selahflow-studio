// Older enrollments may only expose the original one-credit flag.
export function outgoingCredits(member){
 return member.carry_credit_out ? Number(member.carry_sessions_out || 1) : 0;
}

export function creditsForRenewal(member, startDate){
 const amount=outgoingCredits(member);
 if(!amount || !member.credit_period_end)return 0;
 return new Date(member.credit_period_end).toISOString().slice(0,10)===startDate ? amount : 0;
}
