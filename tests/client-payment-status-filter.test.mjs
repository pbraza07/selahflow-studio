import test from 'node:test';
import assert from 'node:assert/strict';
import {filterRegistrationClients} from '../server/client-registration-filters.mjs';

test('client payment filter prioritizes outstanding balances and combines with search',()=>{
 const clients=[
  {name:'Alex One',cardPayments:{due:[{}],methods:['Stripe']}},
  {name:'Alex Two',cardPayments:{due:[],methods:['Cash']}},
  {name:'Sam',cardPayments:{due:[],methods:[]}},
  {name:'Lee'}
 ];
 const match=(paymentStatus,search='')=>filterRegistrationClients(clients,{paymentStatus,search});
 assert.deepEqual(match('Pending payment'),[clients[0]]);
 assert.deepEqual(match('Active · Paid'),[clients[1]]);
 assert.deepEqual(match('No payment recorded'),clients.slice(2));
 assert.deepEqual(match('Pending payment','Two'),[]);
 assert.deepEqual(match(''),clients);
});
