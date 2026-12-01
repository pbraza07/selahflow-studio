import test from 'node:test';
import assert from 'node:assert/strict';
import {processingFeeRate,processingFeeQuote,allocateProcessingFee,bookingFee,bookingCommissionBase} from '../server/processing-fee.mjs';
test('all-method processing fee uses cent rounding and leaves covered bookings free',()=>{
 const fee=processingFeeRate({processingFeeEnabled:true,processingFeeBps:290});
 assert.deepEqual(processingFeeQuote(6000,fee),{subtotalCents:6000,feeCents:174,totalCents:6174});
 assert.equal(processingFeeRate({processingFeeEnabled:false,processingFeeBps:290}),0);
 assert.equal(processingFeeRate({processingFeeEnabled:true,processingFeeBps:'290'}),0);
 const lines=[{type:'service',price:60,qty:1}];
 const result=bookingFee({price:60,paymentLines:lines,coupon:null},fee);
 assert.equal(result.price,61.74);
 assert.equal(bookingCommissionBase(result.paymentLines),6000);
 assert.equal(bookingFee({price:0,paymentLines:lines,coupon:null},fee).price,0);
 const odd=allocateProcessingFee([17,17,17],fee,x=>x);
 assert.equal(odd.reduce((n,x)=>n+x.processingFeeCents,0),processingFeeQuote(51,fee).feeCents);
});
