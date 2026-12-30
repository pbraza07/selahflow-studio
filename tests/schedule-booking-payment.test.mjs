import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import ts from 'typescript';
import React from 'react';

const require=createRequire(import.meta.url);
test('Schedule payment controls confirm the selected receipt and support correcting its type',async t=>{
 const source=readFileSync(new URL('../app/components/schedule-booking-payment.tsx',import.meta.url),'utf8');
 const code=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
 const values=[],ref={current:false},module={};
 let index=0,refreshes=0;
 new Function('require','exports',code)(id=>{
  if(id==='react')return {...React,useState(initial){const i=index++;values[i]??=initial;return [values[i],value=>{values[i]=value;}];},useRef:()=>ref};
  if(id==='./owner-onsite-payment')return {default:()=>null,onsiteStatusMessage:()=>''};
  return require(id);
 },module);
 const appointment={id:'booking',name:'Fixture client',price:42,status:'Confirmed'};
 const find=(type,label)=>{index=0;const tree=module.default({appointment,config:{},onChanged:async()=>{refreshes++;}});const nodes=[];
  const visit=node=>{if(Array.isArray(node)){node.forEach(visit);return;}if(!node||typeof node!=='object')return;nodes.push(node);visit(node.props?.children);};
  visit(tree);return nodes.find(node=>node.type===type&&(label===undefined||node.props.children===label));
 };
 const previousWindow=globalThis.window;globalThis.window={confirm:()=>true};t.after(()=>{if(previousWindow===undefined)delete globalThis.window;else globalThis.window=previousWindow;});
 const requests=[];
 t.mock.method(globalThis,'fetch',async(url,options)=>{
  assert.equal(url,'/api/studio/onsite-payment');requests.push(JSON.parse(options.body));
  return Response.json({paid:true});
 });
 assert.equal(find('button','Confirm payment'),undefined);
 find('select').props.onChange({target:{value:'Zelle'}});
 find('button','Confirm payment').props.onClick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests[0].action,'manualReceipt');assert.equal(requests[0].paymentMethod,'Zelle');assert.equal(requests[0].expectedPrice,42);
 Object.assign(appointment,{paymentStatus:'paid',paymentProvider:'zelle',paymentReference:'receipt'});
 find('select').props.onChange({target:{value:'Cash'}});
 find('button','Save payment type').props.onClick();
 await new Promise(resolve=>setImmediate(resolve));
 assert.equal(requests[1].action,'correctManualMethod');assert.equal(requests[1].previousMethod,'zelle');
 assert.equal(requests[1].paymentMethod,'Cash');assert.equal(refreshes,2);
});
