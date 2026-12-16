import test from 'node:test';
import assert from 'node:assert/strict';
import {filteredWorkspaceGroups,workspaceGroups,hasUnsavedWorkspaceChanges} from '../server/workspace-navigation.mjs';

test('workspace search finds scheduled sessions in the Service Catalog',()=>{
 const all=workspaceGroups.flatMap(group=>group.items);
 assert.equal(new Set(all).size,all.length);
 assert.ok(!all.includes('Sessions'));
 assert.deepEqual(filteredWorkspaceGroups('bookable sessions').flatMap(group=>group.items),['Services']);
 assert.deepEqual(filteredWorkspaceGroups('  PAYMENT  ').flatMap(group=>group.items),['Checkout','Reports','Payments','Settings']);
 assert.deepEqual(filteredWorkspaceGroups('booking rules').flatMap(group=>group.items),['Settings']);
 assert.equal(filteredWorkspaceGroups('does not exist').length,0);
 assert.deepEqual(filteredWorkspaceGroups().flatMap(group=>group.items),all);
});
test('draft protection covers settings and public page editor without flagging other workspace views',()=>{
 const config={name:'Business',services:[{id:'one',price:30}]},saved=JSON.stringify(config);
 assert.equal(hasUnsavedWorkspaceChanges('Settings',config,saved),false);
 assert.equal(hasUnsavedWorkspaceChanges('Branding',{...config,policy:'New policy'},saved),true);
 assert.equal(hasUnsavedWorkspaceChanges('Settings',{...config,services:[{id:'one',price:40}]},saved),true);
 assert.equal(hasUnsavedWorkspaceChanges('Overview',{...config,name:'Changed'},saved),false);
 assert.equal(hasUnsavedWorkspaceChanges('Branding',JSON.parse(saved),saved),false);
});

test('visual text editor keeps the editable component stable across field selection and saves',async()=>{
 const {readFile}=await import('node:fs/promises');
 const source=await readFile(new URL('../app/components/visual-page-editor.tsx',import.meta.url),'utf8');
 assert.ok(source.indexOf('function EditableText(')<source.indexOf('export default function VisualPageEditor('));
 assert.ok(source.includes('onBlur={e=>onCommit(id,e.currentTarget.textContent?.trim()'));
 assert.ok(!source.includes('const Edit='));
});

test('Clients protects unsaved waiver settings and appears in waiver searches',()=>{
 const saved={services:[{id:'lesson',requiresWaiver:false}]};
 assert.equal(hasUnsavedWorkspaceChanges('Clients',{services:[{id:'lesson',requiresWaiver:true}]},JSON.stringify(saved)),true);
 assert.equal(hasUnsavedWorkspaceChanges('Clients',saved,JSON.stringify(saved)),false);
 assert.ok(filteredWorkspaceGroups('waivers').some(group=>group.items.includes('Clients')));
});
