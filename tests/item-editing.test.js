import test from 'node:test';
import assert from 'node:assert/strict';
import {placeSection} from '../public/lib/section-library.js';
import {renderSection,starterProject} from '../public/lib/site.js';
import {removeTextField,bindInlineEditor} from '../public/inline-editor.js';
test('partner heading removal collapses only empty rows and can be restored',()=>{
 const page={blocks:[{type:'partners',items:[{title:'First',text:''},{title:'Second',text:'Address'}]}]};const project=starterProject();
 const restore=removeTextField(page,{section:0,item:0,field:'title'});removeTextField(page,{section:0,item:1,field:'title'});
 const html=renderSection(page.blocks[0],project);assert.equal((html.match(/class="card" hidden/g)||[]).length,1);assert.match(html,/>Address</);restore();assert.doesNotMatch(renderSection(page.blocks[0],project),/class="card" hidden/);
});
test('item insertion positions retain whole objects including image and link',()=>{
 const first={title:'First',text:'Copy',image:'https://example.com/a.jpg',href:'/contact/'},second={title:'Second'},third={title:'Third'};const items=[first,second,third];
 assert.equal(placeSection(items,0,3),true);assert.deepEqual(items,[second,third,first]);assert.equal(items[2],first);assert.equal(placeSection(items,2,0),true);assert.equal(items[0],first);assert.equal(placeSection(items,0,1),false);assert.equal(placeSection(items,-1,2),false);
});
test('pointer and keyboard reorder rebind after patches and reject cross-section drops',()=>{
 const moves=[];const section={dataset:{inlineSection:'0',blockId:'partners'}};let row,target;
 const make=()=>{const handle={setPointerCapture(){},hasPointerCapture(){return true;},releasePointerCapture(){}};return {dataset:{reorderItem:'0'},classList:{add(){},remove(){}},closest:()=>section,querySelector:()=>handle,getBoundingClientRect:()=>({top:0,height:100}),handle};};row=make();
 const doc={inlineListeners:true,querySelectorAll:s=>s==='[data-reorder-item]'?[row]:[],elementFromPoint:()=>target};const page={id:'partners',blocks:[{items:[{},{}]}]};const cb={project:{pages:[]},moveItem:(...args)=>moves.push(args)};
 bindInlineEditor(doc,page,cb);row.handle.onkeydown({key:'ArrowDown',preventDefault(){},stopPropagation(){}});row=make();bindInlineEditor(doc,page,cb);
 const down={button:0,pointerId:1,clientX:10,clientY:10},up={pointerId:1,clientX:10,clientY:90};
 target={closest:()=>({closest:()=>({})})};row.handle.onpointerdown(down);row.handle.onpointerup(up);assert.equal(moves.length,1);
 target={closest:()=>({...row,reorderModel:page.blocks[0].items[1],dataset:{reorderItem:'1'}})};row.handle.onpointerdown(down);row.handle.onpointerup(up);assert.deepEqual(moves,[[0,0,2],[0,0,2]]);
});

test('rapid repeated arrow keys keep moving the same item before a preview redraw',()=>{const first={title:'First'},items=[first,{title:'Second'},{title:'Third'}],page={id:'test',blocks:[{items}]};const section={dataset:{inlineSection:'0'}},handle={},row={dataset:{reorderItem:'0'},closest:()=>section,querySelector:()=>handle};const doc={inlineListeners:true,querySelectorAll:s=>s==='[data-reorder-item]'?[row]:[]};bindInlineEditor(doc,page,{project:{pages:[]},moveItem:(section,from,to)=>placeSection(items,from,to)});const key={key:'ArrowDown',preventDefault(){},stopPropagation(){}};handle.onkeydown(key);handle.onkeydown(key);assert.equal(items[2],first);assert.deepEqual(items.map(i=>i.title),['Second','Third','First']);});
