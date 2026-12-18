import {getPool} from './database.mjs';
import {stripeConfigured} from './membership-payments.mjs';
import {reconcileDueMembershipRenewals} from './membership-reconciliation.mjs';

const workerKey=Symbol.for('selahflow.membershipRenewalWorker');
export function startMembershipRenewalWorker(){
 if(globalThis[workerKey]||!stripeConfigured())return;
 let cursor='',running=false;
 async function tick(){
  if(running)return;
  running=true;
  try{
   const result=await reconcileDueMembershipRenewals(getPool(),{after:cursor});
   cursor=result.next;
   if(result.recovered||result.failed)console.info('Membership renewal reconciliation',JSON.stringify({recovered:result.recovered,failed:result.failed}));
  }catch{console.error('Membership renewal reconciliation temporarily unavailable');}
  finally{running=false;}
 }
 globalThis[workerKey]=setInterval(tick,60000);
 globalThis[workerKey].unref();
 console.info('Membership renewal reconciliation enabled');
 void tick();
}
