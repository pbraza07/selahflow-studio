import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';
import {clientPaymentStatus} from '../server/client-registration-filters.mjs';

const require=createRequire(import.meta.url);
function harness(file,dependencies){
 const source=readFileSync(new URL('../app/components/'+file+'.tsx',import.meta.url),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const values=[],refs=[],module={};let cursor=0,refCursor=0;
 new Function('require','exports',code)(id=>id==='react'?{...React,useState(initial){const i=cursor++;values[i]??=initial;return [values[i],value=>{values[i]=value;}];},useRef:initial=>refs[refCursor++]??={current:initial}}:dependencies[id]??require(id),module);
 return {render(props){cursor=0;refCursor=0;return module.default(props);}};
}
function find(tree,type,label){
 const nodes=[];const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(!node||typeof node!=='object')return;nodes.push(node);visit(node.props?.children);};
 visit(tree);return nodes.find(node=>node.type===type&&(label===undefined||[node.props.children].flat().join('')===label));
}
test('Schedule shows shared Client Card payment actions for only the appointment selected',async t=>{
 const emailLink=()=>null,whatsapp=()=>null;
 const shared=harness('client-card-payments',{'./owner-email-payment-link':{default:emailLink},'./whatsapp-share':{default:whatsapp},'../../server/client-registration-filters.mjs':{clientPaymentStatus}});
 const panel=harness('schedule-booking-payment',{'./client-card-payments':{default:shared.render},'./owner-onsite-payment':{default:()=>null,onsiteStatusMessage:()=>''}});
 const appointment={id:'booking',name:'Fixture client',price:42,status:'Checked in',services:['Small Group Session'],date:'2030-01-02',email:'client@example.test',phone:'+15555550199'};
 let refreshes=0;
 const props={appointment,config:{},onChanged:async()=>{refreshes++;}};
 const actions=find(panel.render(props),shared.render).props;
 assert.deepEqual(actions.payments.due.map(item=>item.id),['booking']);
 const card=()=>shared.render(actions);
 assert.equal(find(card(),emailLink).props.label,'Send for payment');
 assert.equal(find(card(),whatsapp).props.payment.id,'booking');
 assert.equal(find(card(),emailLink).props.appointment.email,appointment.email);
 const previousWindow=globalThis.window;globalThis.window={confirm:()=>true};t.after(()=>{if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;});
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/studio/onsite-payment');requests.push(JSON.parse(options.body));return Response.json({paid:true});
 });
 find(card(),'button','Record cash / Zelle').props.onClick();
 find(card(),'button','Zelle received').props.onClick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.deepEqual(requests[0],{action:'manualReceipt',confirmed:true,bookingId:'booking',expectedPrice:42,paymentMethod:'Zelle'});
 Object.assign(appointment,{paymentStatus:'paid',paymentProvider:'zelle',paymentReference:'receipt'});
 assert.equal(find(panel.render(props),shared.render),undefined);
 find(panel.render(props),'select').props.onChange({target:{value:'Cash'}});
 find(panel.render(props),'button','Save payment type').props.onClick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests[1].action,'correctManualMethod');assert.equal(requests[1].previousMethod,'zelle');
 assert.equal(requests[1].paymentMethod,'Cash');assert.equal(refreshes,2);
});
