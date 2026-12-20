import {mountLoginChallenge} from './login-challenge.js';
import {installEditorFonts,fontFiles} from './lib/font-catalog.js';
installEditorFonts();
import {assignImage} from './lib/image-layout.js';
import {mountFormatting} from './formatting-panel.js';
import {mountThemePicker} from './theme-picker.js';
import {themeOptions} from './lib/themes.js';
import {mountOriginalReference} from './original-reference.js?v=20261124-whole';

import {ensureIds,moveBlock,createHistory,INTERNAL,resolveLink,pageRemovalInfo,removePage} from './lib/editor-model.js';

import {preparePreview,patchPreview} from './preview-update.js';

import {openMediaLibrary,cropPhoto} from './media-library.js';

import {editorPage,bindInlineEditor,blockLinks,removeLinkElement,removeTextField} from './inline-editor.js';

import {starterProject,blockTypes,renderPage,validateProject,exportFiles,esc} from './lib/site.js?v=brm1';

import {mountCanvasEditor} from './canvas-editor.js';

import {newCanvas,donationUrl} from './lib/canvas.js';

import {presets,presetCanvas,samplePages} from './lib/presets.js';

import {mountSectionLibrary} from './section-library-panel.js?v=20261124-flat';

import {libraryBlock,placeSection,copySection} from './lib/section-library.js';

import {zipFiles} from './lib/zip.js';

const $=s=>document.querySelector(s);let project,id,revision,pageIndex=0,blockIndex=0,dirty=false,busy=false,editorMode='edit',currentUser,editSerial=0;

const message=(text,error=false)=>{const el=$('#message');el.hidden=false;el.className=error?'error':'';el.textContent=text;};

const loginChallenge=mountLoginChallenge($('#login-challenge'),$('#login-error'));
const prepareLogin=()=>loginChallenge.prepare().catch(e=>{$('#login-error').textContent=e.message;});
async function api(path,options={}){const r=await fetch('/api'+path,{...options,headers:{'Content-Type':'application/json',...options.headers}});const b=await r.json();if(r.status===401){$('#section-library-panel').hidden=true;$('#startup').hidden=true;$('#studio').hidden=true;$('#login').hidden=false;prepareLogin();}if(!r.ok)throw new Error(b.error||'Request failed.');return b;}

const formattingPanel=mountFormatting({themes:themeOptions,getProject:()=>project,getPage:()=>project?.pages[pageIndex],change:()=>{changed(false);preview();}});
$('#design-tools').onclick=()=>formattingPanel.openTheme();
const editHistory=createHistory();let recoveryTimer;
const themePicker=mountThemePicker({root:$('#theme-picker'),getProject:()=>project,getPage:()=>project.pages[pageIndex],apply:themeId=>{project.theme=themeId;changed();render();message('Theme applied to this draft. Your content is unchanged. Save draft and Publish site when ready.');}});

const originalReference=mountOriginalReference({panel:$('#original-reference'),toggle:$('#compare-original'),getProject:()=>project,getPage:()=>project.pages[pageIndex],resize:resizePreview,prepareRestore:prepareOriginalRestore,applyWhole:value=>{project=value;pageIndex=0;blockIndex=0;editorMode='edit';changed();render();message('Original site applied to draft with current content. Your custom-site checkpoint is in Versions & publishing. Save and Publish when ready.');},applyLook:value=>{project=value;changed();render();message('Old look applied to draft. Undo restores the previous appearance. Save and Publish when ready.');}});

function cacheDraft(){if(!project||!currentUser||!dirty)return;try{localStorage.setItem('brm-draft:'+currentUser.username+':'+id,JSON.stringify({revision,project,at:Date.now()}));}catch{}}

function historyButtons(){if($('#undo-edit')){$('#undo-edit').disabled=!editHistory.canUndo;$('#redo-edit').disabled=!editHistory.canRedo;}}

function changed(refresh=true){ensureIds(project);editHistory.record(project,!refresh);historyButtons();clearTimeout(recoveryTimer);recoveryTimer=setTimeout(cacheDraft,650);editSerial++;dirty=true;$('#save').disabled=false;const page=project.pages[pageIndex],nav=$('#pages').children[pageIndex],section=$('#blocks').querySelectorAll('.block-select')[blockIndex],block=page?.blocks[blockIndex];if(nav)nav.textContent=page.title;if(section&&block)section.textContent=(block.title||blockTypes[block.type])+' · '+(block.type==='canvas'?'Freeform':'Content');$('#save-state').textContent='Unsaved changes';$('#project-title').textContent=project.name;if(refresh)preview();}

let previewTimer,previewGeneration=0,pendingItemFocus;
function focusNewItem(doc,page){if(!pendingItemFocus||pendingItemFocus.pageId!==page.id)return;const {section,item,kind}=pendingItemFocus;const node=doc.querySelector(`[data-inline-section="${section}"] `+(kind==='reorder'?`[data-item-drag="${item}"]`:`[data-inline-item="${item}"][data-inline-field="title"]`));if(node){node.focus({preventScroll:true});if(kind!=='reorder')node.scrollIntoView({block:'nearest'});pendingItemFocus=null;}}
function preview(){
 if(!project)return;clearTimeout(previewTimer);previewTimer=setTimeout(()=>{
  ensureIds(project);const page=project.pages[pageIndex],current=project,iframe=$('#preview'),generation=String(++previewGeneration),previewKey=id+':'+page.id;
  const callbacks={project:current,format:a=>formattingPanel.open(a),select:index=>{clearTimeout(previewTimer);if(blockIndex!==index)selectBlockControls(page,index);},change:()=>{changed(false);syncInlineFields();},commit:syncInlineFields,remove:index=>removePreviewBlock(page,index),removeElement:(index,link)=>removePreviewElement(page,index,link),removeText:address=>{const restore=removeTextField(page,address);if(restore)finishContextChange(page,address.section,restore);},restoreText:address=>{const block=page.blocks[address.section],owner=address.item!==undefined?block.items[address.item]:block;owner.hiddenText=(owner.hiddenText||[]).filter(key=>key!==address.field);changed();render(true);},photo:(address,action)=>editPhoto(page,address,action),moveItem:(section,from,to)=>{if(placeSection(page.blocks[section].items,from,to)){pendingItemFocus={pageId:page.id,section,item:to>from?to-1:to,kind:'reorder'};changed();selectBlockControls(page,section);}},addItem:index=>{const block=page.blocks[index];if((block.items?.length||0)>=30)return;(block.items??=[]).push({title:'',text:'',...(block.type==='links'?{href:''}:{})});pendingItemFocus={pageId:page.id,section:index,item:block.items.length-1};blockIndex=index;changed();render(true);}};
  const html=editorPage(project,page,editorMode==='edit');const existing=iframe.contentDocument;
  if(iframe.previewProject===project&&iframe.dataset.page===previewKey&&existing?.body?.dataset.previewBound&&iframe.dataset.editing===editorMode){patchPreview(existing,html);bindInlineEditor(existing,page,callbacks);focusNewItem(existing,page);resizePreview();return;}
  const scroll=iframe.dataset.page===previewKey?(existing?.documentElement.scrollTop||0):0;iframe.dataset.page=previewKey;iframe.dataset.editing=editorMode;iframe.previewProject=project;iframe.style.pointerEvents='none';
  const attach=()=>{if(project!==current||project.pages[pageIndex]!==page||String(previewGeneration)!==generation)return true;const doc=iframe.contentDocument;if(!doc?.body||doc.body.dataset.previewGeneration!==generation)return false;if(doc.body.dataset.previewBound===generation)return true;preparePreview(doc);doc.body.dataset.previewBound=generation;doc.documentElement.scrollTop=scroll;bindInlineEditor(doc,page,callbacks);focusNewItem(doc,page);iframe.style.pointerEvents='';return true;};
  iframe.onload=attach;iframe.srcdoc=html.replace('<body ','<body data-preview-generation="'+generation+'" ');let attempts=0;const ready=()=>{if(!attach()&&attempts++<300)requestAnimationFrame(ready);};requestAnimationFrame(ready);resizePreview();
 },100);
}
function finishContextChange(page,index,restore){blockIndex=index;changed();render(true);message('Item removed.');const undo=document.createElement('button');undo.type='button';undo.textContent='Undo';undo.onclick=()=>{if(project.pages[pageIndex]!==page)return;restore();changed();render(true);message('Item restored.');};$('#message').append(undo);}

async function editPhoto(page,address,action){
 const block=page.blocks[address.section];if(!block)return;blockIndex=address.section;const owner=address.layer?block.layers.find(l=>l.id===address.layer):address.item!==undefined?block.items[address.item]:block,key=address.layer?'src':'image';
 if(action==='remove'){if(address.layer){const index=block.layers.indexOf(owner);block.layers.splice(index,1);finishContextChange(page,address.section,()=>block.layers.splice(index,0,owner));}else if(block.type==='gallery'&&address.item!==undefined){const item=block.items.splice(address.item,1)[0];finishContextChange(page,address.section,()=>block.items.splice(address.item,0,item));}else{const previous=owner[key];delete owner[key];finishContextChange(page,address.section,()=>owner[key]=previous);}return;}
 const apply=asset=>{if(project.pages[pageIndex]!==page)return;if(block.type==='gallery'&&action==='add')(block.items??=[]).push(assignImage({title:'',text:''},asset));else{if(address.layer){owner[key]=asset.url;owner.alt=asset.alt||asset.name;owner.fit='contain';}else assignImage(owner,asset);}changed();render(true);};
 try{if(action==='crop'){const result=await cropPhoto({url:owner[key],name:block.title||'Photo',alt:owner.alt});if(result)apply(result);}else await openMediaLibrary({project,pick:apply});}catch(error){message(error.message,true);}
}

function removePreviewBlock(page,index){

 if(project.pages[pageIndex]!==page||!Number.isInteger(index)||index<0||index>=page.blocks.length)return;

 const current=project,removed=page.blocks.splice(index,1)[0];blockIndex=Math.min(index,Math.max(0,page.blocks.length-1));changed();render(true);message('Block removed.');

 const undo=document.createElement('button');undo.type='button';undo.textContent='Undo';undo.style.marginLeft='12px';undo.onclick=()=>{if(project!==current||project.pages[pageIndex]!==page)return;page.blocks.splice(Math.min(index,page.blocks.length),0,removed);blockIndex=page.blocks.indexOf(removed);changed();render(true);message('Block restored.');};$('#message').append(undo);

}

function removePreviewElement(page,index,linkIndex){

 if(project.pages[pageIndex]!==page)return;const link=blockLinks(project,page,index)[linkIndex];if(!link)return;

 const current=project,restore=removeLinkElement(link);if(!restore)return;blockIndex=index;changed();render(true);message('Element removed.');const undo=document.createElement('button');undo.type='button';undo.textContent='Undo';undo.style.marginLeft='12px';undo.onclick=()=>{if(project!==current||project.pages[pageIndex]!==page)return;restore();changed();render(true);message('Element restored.');};$('#message').append(undo);

}

function syncInlineFields(){for(const input of document.querySelectorAll('#block-fields input,#block-fields textarea'))if(input.readInline)input.value=input.readInline();}

function field(parent,label,value,setter,type='text',readInline){

 const l=document.createElement('label');l.textContent=label;const input=document.createElement(type==='textarea'?'textarea':type==='select'?'select':'input');input.readInline=readInline;

 if(type==='select'){for(const [v,name]of value.options){const o=new Option(name,v);input.add(o);}input.value=value.value;}else{if(type!=='textarea')input.type=type;if(type==='checkbox')input.checked=!!value;else input.value=value??'';}

 input.addEventListener('input',()=>{setter(type==='checkbox'?input.checked:input.value);changed();});l.append(input);parent.append(l);return input;

}

function render(preservePreview=false){
 formattingPanel.close();

 if(!project)return;

 originalReference.update();$('#project-title').textContent=project.name;$('#save-state').textContent=dirty?'Unsaved changes':`Saved · v${revision}`;$('#save').disabled=!dirty;

 $('#pages').replaceChildren();project.pages.forEach((p,i)=>{const b=document.createElement('button');b.textContent=p.title;b.className=i===pageIndex?'active':'';b.ondragover=e=>{if([...e.dataTransfer.types].includes('application/x-poh-section'))e.preventDefault();};b.ondrop=e=>{e.preventDefault();try{const data=JSON.parse(e.dataTransfer.getData('application/x-poh-section'));if(data.kind==='existing'&&moveBlock(project,data.pageId,data.index,p.id)){pageIndex=i;blockIndex=p.blocks.length-1;changed();render();}}catch{}};b.onclick=()=>{pageIndex=i;blockIndex=0;editorMode='edit';render();};$('#pages').append(b);});

 const p=project.pages[pageIndex];$('#page-title').textContent=p.title;$('#delete-page').disabled=p.path==='/';$('#delete-page').title=p.path==='/'?'The home page is required. Other pages can be deleted.':'Delete '+p.title+' from the draft';const pf=$('#page-fields');pf.replaceChildren();

 field(pf,'Page title',p.title,v=>{p.title=v;$('#page-title').textContent=v;});field(pf,'Page path',p.path,v=>p.path=v);field(pf,'Show in site navigation',!p.hidden,v=>p.hidden=!v,'checkbox');field(pf,'Search description',p.description||'',v=>p.description=v,'textarea');

 if(p.path!=='/'){const del=document.createElement('button');del.textContent='Delete page';del.className='danger';del.onclick=()=>$('#delete-page').click();pf.append(del);}

 $('#blocks').replaceChildren();p.blocks.forEach((b,i)=>{const zone=makeDropZone(i);$('#blocks').append(zone);const row=document.createElement('div');row.className='block-row';row.draggable=true;row.ondragstart=e=>{e.dataTransfer.setData('application/x-poh-section',JSON.stringify({kind:'existing',pageId:p.id,index:i}));e.dataTransfer.effectAllowed='move';};const grip=document.createElement('span');grip.textContent='⋮';grip.className='section-grip';grip.setAttribute('aria-hidden','true');row.append(grip);const select=document.createElement('button');select.className='block-select'+(i===blockIndex?' active':'');select.textContent=(b.title||blockTypes[b.type])+' · '+(b.type==='canvas'?'Freeform':'Content');select.onclick=()=>{blockIndex=i;editorMode='edit';render();};row.append(select);for(const [label,delta]of [['↑',-1],['↓',1]]){const move=document.createElement('button');move.textContent=label;move.setAttribute('aria-label',`Move section ${delta<0?'up':'down'}`);move.disabled=i+delta<0||i+delta>=p.blocks.length;move.onclick=()=>{[p.blocks[i],p.blocks[i+delta]]=[p.blocks[i+delta],p.blocks[i]];blockIndex=i+delta;changed();render();};row.append(move);}$('#blocks').append(row);});$('#blocks').append(makeDropZone(p.blocks.length));

 renderBlockFields(p,preservePreview);
 themePicker.render();const sf=$('#settings-fields');sf.replaceChildren();for(const [key,label,type]of [['name','Organization name','text'],['tagline','Tagline','text'],['domain','Canonical domain (HTTPS)','text'],['footer','Footer & contact details','textarea']])field(sf,label,project[key]||'',v=>project[key]=v,type);

 field(sf,'Site navigation',{value:project.layout||'header',options:[['sidebar','Standard sidebar'],['header','Top navigation']]},v=>project.layout=v,'select');field(sf,'Logo URL',project.logo||'',v=>project.logo=v);

 field(sf,'Theme',{value:project.theme,options:themeOptions},v=>{project.theme=v;themePicker.render();},'select');project.donation??={provider:'paypal',url:''};field(sf,'Donation provider',{value:project.donation.provider,options:[['paypal','PayPal'],['givebutter','Givebutter'],['donorbox','Donorbox'],['stripe','Stripe']]},v=>project.donation.provider=v,'select');field(sf,'Donation checkout URL',project.donation.url||'',v=>{project.donation.url=v;delete project.donation.checkedAt;delete project.donation.source;});const donationNote=document.createElement('p');donationNote.className='hint';donationNote.textContent=project.donation.checkedAt?'PayPal link observed on the live homepage '+project.donation.checkedAt+'. Check the recipient before publication.':'Configure a real provider checkout link. All donation layers follow this setting; no card data is collected here.';sf.append(donationNote);const socials=document.createElement('div');socials.className='social-settings';sf.append(socials);const sh=document.createElement('h3');sh.textContent='Social media links';socials.append(sh);(project.socials||[]).forEach((social,i)=>{field(socials,'Social label',social.label,v=>social.label=v);field(socials,'Social URL',social.url,v=>social.url=v);const remove=document.createElement('button');remove.textContent='Remove social link';remove.onclick=()=>{project.socials.splice(i,1);changed();render();};socials.append(remove);});const addSocial=document.createElement('button');addSocial.textContent='＋ Add social link';addSocial.onclick=()=>{(project.socials??=[]).push({label:'Social media',url:'https://'});changed();render();};socials.append(addSocial);if(!preservePreview)preview();

}

async function listProjects(selected){const {projects}=await api('/projects');$('#projects').replaceChildren(...projects.map(p=>new Option(p.name,p.id)));if(selected)$('#projects').value=selected;return projects;}

async function load(projectId){cacheDraft();clearTimeout(recoveryTimer);const b=await api('/projects/'+projectId);({id,project,revision}=b);ensureIds(project);editHistory.reset(project);historyButtons();pageIndex=0;blockIndex=0;editorMode='edit';dirty=false;render();checkRecovery();}

function selectBlockControls(page,index){blockIndex=index;if(page.blocks[index].type!=='canvas')editorMode='edit';$('#blocks').querySelectorAll('.block-select').forEach((node,i)=>node.classList.toggle('active',i===index));renderBlockFields(page,true);}
function renderBlockFields(p,preservePreview=false){
 const previous=$('#block-fields'),bf=previous.cloneNode(false),scroll=document.scrollingElement,top=scroll.scrollTop,left=scroll.scrollLeft,openItems=new Set([...previous.querySelectorAll('details[open]')].map(node=>node.itemModel));const b=p.blocks[blockIndex];
 const showCanvas=!preservePreview&&editorMode==='edit'&&b?.type==='canvas';const canvasRoot=$('#canvas-editor');if(!preservePreview){canvasRoot.replaceChildren();canvasRoot.hidden=!showCanvas;$('#preview').hidden=showCanvas;$('#preview-frame').hidden=showCanvas;$('.editor-grid').classList.toggle('canvas-mode',showCanvas);$('#edit-selected').setAttribute('aria-pressed',editorMode==='edit');$('#preview-page').setAttribute('aria-pressed',editorMode==='preview');}$('#editing-context').textContent=showCanvas?'Editing only this freeform section. Preview full page to check navigation, other sections, and the phone layout.':editorMode==='edit'?'Click text in the page to edit it. Save draft before publishing.':'Preview only. Choose Edit page to change text.';
 if(showCanvas){mountCanvasEditor(canvasRoot,b,project,()=>changed(false));const note=document.createElement('p');note.className='hint';note.textContent='Edit layers on the canvas. Changes are draft-only until saved and published.';bf.append(note);const remove=document.createElement('button');remove.textContent='Remove canvas';remove.onclick=()=>{if(confirm('Remove this canvas from the draft?')){p.blocks.splice(blockIndex,1);blockIndex=0;changed();render();}};bf.append(remove);}
 else if(b&&editorMode==='edit'&&b.type!=='canvas'){field(bf,'Section style',{value:b.variant||'plain',options:[['plain','White'],['feature','Featured introduction'],['compact','Compact'],['tint','Soft background'],['yellow','Gold'],['dark','Dark panel']]},v=>b.variant=v,'select');const h=document.createElement('h3');h.textContent='Edit '+blockTypes[b.type];bf.append(h);for(const [key,label,type]of [['eyebrow','Small heading','text'],['title','Heading','text'],['text','Description','textarea'],['button','Button label','text'],['href','Button destination','text'],['secondaryButton','Second button label','text'],['secondaryHref','Second button destination','text'],['image','Image HTTPS address','text'],['alt','Image description / alt text','text']]){if(['team','partners','programs','impact','faq','social','gallery','list','table','links','columns'].includes(b.type)&&['image','alt','button','href','secondaryButton','secondaryHref'].includes(key))continue;field(bf,label,['href','secondaryHref'].includes(key)?resolveLink(b[key],project):b[key]||'',v=>b[key]=v,type,()=>['href','secondaryHref'].includes(key)?resolveLink(b[key],project):b[key]||'');}
  if(['team','programs','partners','impact','faq','service','contact','gallery','list','links','columns'].includes(b.type)){
   const cards=document.createElement('div');bf.append(cards);
   (b.items||[]).forEach((item,index)=>{const details=document.createElement('details'),summary=document.createElement('summary');details.itemModel=item;details.open=openItems.has(item);summary.textContent=b.type==='gallery'?'Photo '+(index+1):item.title||'New item';details.append(summary);cards.append(details);field(details,b.type==='faq'?'Question':'Name / title',item.title,v=>{item.title=v;summary.textContent=v;},'text',()=>item.title);if(b.type!=='list')field(details,b.type==='faq'?'Answer':b.type==='gallery'?'Caption':b.type==='team'?'Role':'Text',item.text,v=>item.text=v,'textarea',()=>item.text);if(['team','gallery'].includes(b.type)){field(details,b.type==='team'?'Portrait URL':'Photo URL',item.image||'',v=>item.image=v);field(details,b.type==='team'?'Portrait description':'Photo description',item.alt||'',v=>item.alt=v);}if(!['faq','service'].includes(b.type)){field(details,'Link (optional)',resolveLink(item.href,project),v=>item.href=v);field(details,'Link label',item.linkLabel||'',v=>item.linkLabel=v,'text',()=>item.linkLabel||'');}for(const delta of [-1,1]){const move=document.createElement('button');move.textContent=delta<0?'Move item earlier':'Move item later';move.disabled=index+delta<0||index+delta>=b.items.length;move.onclick=()=>{[b.items[index],b.items[index+delta]]=[b.items[index+delta],b.items[index]];changed();renderBlockFields(p,true);};details.append(move);}const remove=document.createElement('button');remove.textContent=b.type==='gallery'?'Remove photo':'Remove item';remove.onclick=()=>{b.items.splice(index,1);changed();render();};details.append(remove);});
   const add=document.createElement('button');add.textContent=b.type==='team'?'Add person':b.type==='partners'?'Add partner':'Add item';add.disabled=(b.items?.length||0)>=30;add.onclick=()=>{(b.items??=[]).push({title:'',text:''});pendingItemFocus={pageId:p.id,section:blockIndex,item:b.items.length-1};changed();render();};bf.append(add);
  }
  if(b.type==='table')field(bf,'Table rows (separate cells with |)',(b.rows||[]).map(row=>row.join(' | ')).join('\n'),v=>b.rows=v.split('\n').slice(0,50).map(row=>row.split('|').slice(0,10).map(cell=>cell.trim())),'textarea',()=>(b.rows||[]).map(row=>row.join(' | ')).join('\n'));if(b.type==='quote')field(bf,'Attribution',b.attribution||'',v=>b.attribution=v,'text',()=>b.attribution||'');if(b.type==='columns')field(bf,'Columns',{value:String(b.columns||2),options:[['2','2'],['3','3'],['4','4']]},v=>b.columns=Number(v),'select');if(b.type==='list')field(bf,'Numbered list',!!b.ordered,v=>b.ordered=v,'checkbox');if(['image','split','hero'].includes(b.type)){const choose=document.createElement('button');choose.textContent=b.image?'Replace photo':'Add photo';choose.onclick=()=>editPhoto(p,{section:blockIndex},'replace');bf.append(choose);field(bf,'Photo caption',b.caption||'',v=>b.caption=v,'text',()=>b.caption||'');field(bf,'Photo display',{value:b.imageFit||'auto',options:[['auto','Full image - adapt page height'],['cover','Crop to landscape frame'],['contain','Full image - original proportions']]},v=>b.imageFit=v,'select');}if(b.type==='gallery'){const addPhoto=document.createElement('button');addPhoto.textContent='Add photos';addPhoto.onclick=()=>editPhoto(p,{section:blockIndex},'add');bf.append(addPhoto);}if(b.type==='download'){const choose=document.createElement('button');choose.textContent='Choose PDF';choose.onclick=()=>openMediaLibrary({project,kind:'document',pick:asset=>{b.href=asset.url;b.downloadName=asset.name;changed();render();}});bf.append(choose);}
  const remove=document.createElement('button');remove.textContent='Remove section';remove.onclick=()=>{p.blocks.splice(blockIndex,1);blockIndex=Math.max(0,blockIndex-1);changed();render();};bf.append(remove);
 }
 if(b&&editorMode==='edit'){field(bf,'Move block to page',{value:'',options:[['','Choose page'],...project.pages.filter(page=>page!==p).map(page=>[page.id,page.title])]},target=>{if(target&&moveBlock(project,p.id,blockIndex,target)){pageIndex=project.pages.findIndex(page=>page.id===target);blockIndex=project.pages[pageIndex].blocks.length-1;changed();render();}},'select');const duplicate=document.createElement('button');duplicate.textContent='Duplicate section';duplicate.className='wide';duplicate.onclick=()=>insertSection(copySection(b),blockIndex+1);bf.append(duplicate);}
previous.replaceWith(bf);if(preservePreview){scroll.scrollTop=top;scroll.scrollLeft=left;}
}
async function enter(){const session=await api('/session');currentUser=session.user;$('#account-identity').textContent=currentUser.displayName+' · '+(currentUser.role==='super_admin'?'Super admin':'Site editor');$('#admin-tab').hidden=currentUser.role!=='super_admin';$('#admin-view').hidden=true;const projects=await listProjects();if(projects.length)await load(projects[0].id);else{const p=await api('/projects',{method:'POST',body:JSON.stringify({project:starterProject()})});await listProjects(p.id);await load(p.id);}$('#startup').hidden=true;$('#login').hidden=true;$('#studio').hidden=false;resizePreview();}

async function save(){if(!dirty){message('There are no draft changes to save.');return;}validateProject(project);const serial=editSerial;$('#save').disabled=true;try{const b=await api('/projects/'+id,{method:'PUT',body:JSON.stringify({project,revision})});revision=b.revision;dirty=editSerial!==serial;if(dirty)cacheDraft();if(!dirty){clearTimeout(recoveryTimer);try{localStorage.removeItem('brm-draft:'+currentUser.username+':'+id);}catch{}}$('#save-state').textContent=dirty?'Unsaved changes':`Saved · v${revision}`;message(dirty?'Draft saved. Newer edits still need saving.':b.unchanged?'No content changed; your saved version is current.':'Draft saved. Your public website has not changed.');}finally{$('#save').disabled=!dirty;}}

function download(blob,name){const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);}

function guarded(fn){return async(...args)=>{if(busy)return;busy=true;try{await fn(...args);}catch(e){message(e.message,true);}finally{busy=false;}};}

$('#login-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');if(button.disabled)return;button.disabled=true;button.textContent='Signing in…';try{const turnstileToken=await loginChallenge.token();await api('/login',{method:'POST',body:JSON.stringify({turnstileToken,password:new FormData(e.target).get('password'),username:new FormData(e.target).get('username')})});e.target.reset();await enter();}catch(error){$('#login-error').textContent=error.message;}finally{loginChallenge.reset();button.disabled=false;button.textContent='Sign in';}};

$('#logout').onclick=guarded(async()=>{if(dirty&&!confirm('Sign out with unsaved changes?'))return;cacheDraft();clearTimeout(recoveryTimer);await api('/logout',{method:'POST'});$('#section-library-panel').hidden=true;project=null;$('#studio').hidden=true;$('#login').hidden=false;prepareLogin();});

$('#save').onclick=guarded(save);

$('#projects').onchange=guarded(async e=>{if(dirty&&!confirm('Switch projects with unsaved changes?')){e.target.value=id;return;}await load(e.target.value);});

$('#new-project').onclick=guarded(async()=>{if(dirty&&!confirm('Create an organization with unsaved changes?'))return;const name=prompt('Organization name');if(!name?.trim())return;const p=starterProject();p.name=name;p.layout='sidebar';p.socials=[];delete p.logo;p.domain='';p.tagline='';p.footer=name;p.donation={provider:'paypal',url:''};p.pages=[{id:'home',title:'Home',path:'/',blocks:[{type:'hero',title:name,text:''}]}];const result=await api('/projects',{method:'POST',body:JSON.stringify({project:p})});await listProjects(result.id);await load(result.id);});

let pendingPageDeletion;

$('#delete-page').onclick=()=>{const info=pageRemovalInfo(project,project.pages[pageIndex].id);if(!info)return;pendingPageDeletion={project,pageId:info.page.id};$('#delete-page-description').textContent='Delete '+info.page.title+' and its sections from this draft?'+(info.linkCount?' '+info.linkCount+' content link'+(info.linkCount===1?' points':'s point')+' to this page. Update or remove those links before publishing.':'');$('#delete-page-dialog').showModal();};

$('#cancel-delete-page').onclick=()=>$('#delete-page-dialog').close();

$('#confirm-delete-page').onclick=()=>{if(pendingPageDeletion?.project!==project||!removePage(project,pendingPageDeletion.pageId))return;pageIndex=Math.min(pageIndex,project.pages.length-1);blockIndex=0;changed();render();$('#delete-page-dialog').close();pendingPageDeletion=null;message('Page deleted from draft. Undo restores it. Save and Publish when ready.');const undo=document.createElement('button');undo.textContent='Undo';undo.onclick=()=>$('#undo-edit').click();$('#message').append(undo);};

$('#add-page').onclick=()=>{const title=prompt('New page title');if(!title?.trim())return;const slug=title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,50)||'page';project.pages.push({id:'page-'+crypto.randomUUID().slice(0,8),title,path:`/${slug}/`,blocks:[]});pageIndex=project.pages.length-1;blockIndex=0;changed();render();};

for(const [value,label]of Object.entries(blockTypes).filter(([key])=>!['canvas','events'].includes(key)))$('#block-type').add(new Option(label,value));

$('#add-preset').onclick=()=>{const preset=$('#preset-picker').value;project.pages[pageIndex].blocks.push(presetCanvas(preset));blockIndex=project.pages[pageIndex].blocks.length-1;editorMode='edit';changed();render();};

for(const p of presets)$('#preset-picker').add(new Option(p.name,p.id));

$('#add-samples').onclick=()=>{const existing=new Set(project.pages.map(p=>p.path));const pages=samplePages().filter(p=>!existing.has(p.path));if(!pages.length){message('These sample pages are already present.');return;}project.pages.push(...pages);pageIndex=project.pages.length-pages.length;blockIndex=0;changed();render();message('Added editable samples. Add your approved text and photos before publishing.');};

$('#add-block').onclick=()=>{project.pages[pageIndex].blocks.push($('#block-type').value==='canvas'?newCanvas():{type:$('#block-type').value,title:'',text:''});blockIndex=project.pages[pageIndex].blocks.length-1;editorMode='edit';changed();render();};

$('#edit-selected').onclick=()=>{editorMode='edit';render();};$('#preview-page').onclick=()=>{editorMode='preview';render();};

for(const width of ['desktop','mobile'])$('#'+width).onclick=()=>{render();$('.preview-wrap').classList.toggle('mobile',width==='mobile');$('#desktop').setAttribute('aria-pressed',width==='desktop');$('#mobile').setAttribute('aria-pressed',width==='mobile');resizePreview();};

document.querySelectorAll('[data-view]').forEach(b=>b.onclick=guarded(async()=>{render(true);document.querySelectorAll('[data-view]').forEach(x=>x.setAttribute('aria-pressed',x===b));for(const view of ['edit','settings','history','admin'])$('#'+view+'-view').hidden=view!==b.dataset.view;if(b.dataset.view==='history')await history();if(b.dataset.view==='admin')await adminSettings();}));

$('#export-json').onclick=()=>download(new Blob([JSON.stringify(project,null,2)],{type:'application/json'}),'nonprofit-project.json');

$('#export-site').onclick=async()=>{const button=$('#export-site');button.disabled=true;try{const files=exportFiles(project);await Promise.all(fontFiles(project).map(async path=>{const response=await fetch('/'+path);if(!response.ok)throw Error('Could not include a selected font in the download.');files[path]=new Uint8Array(await response.arrayBuffer());}));download(zipFiles(files),'nonprofit-website.zip');}catch(e){message(e.message,true);}finally{button.disabled=false;}};

$('#import-json').onchange=guarded(async e=>{const f=e.target.files[0];if(!f)return;if(f.size>800000)throw new Error('Import must be smaller than 800 KB.');const imported=validateProject(JSON.parse(await f.text()));const result=await api('/projects',{method:'POST',body:JSON.stringify({project:imported})});await listProjects(result.id);await load(result.id);e.target.value='';message('Imported as a separate project.');});

$('#publish').onclick=()=>{if(dirty){message('Save your draft before publishing.',true);return;}$('#publish-confirm').value='';$('#publish-error').textContent='';$('#publish-dialog').showModal();};

$('#confirm-publish').onclick=guarded(async()=>{const button=$('#confirm-publish');button.disabled=true;button.textContent='Publishing…';try{const result=await api('/projects/'+id+'/publish',{method:'POST',body:JSON.stringify({revision,confirm:$('#publish-confirm').value})});$('#publish-dialog').close();if(result.unchanged){message('This version is already published: '+result.url);}else{message('Your website is queued for publishing. You can keep editing this draft.');watchBuild(id,result.deploymentId);}await history();}catch(error){$('#publish-error').textContent=error.message;message(error.message,true);}finally{button.disabled=false;button.textContent='Publish saved site';}});

async function prepareOriginalRestore(){if(busy)throw Error('Another action is still running.');busy=true;const projectId=id,serial=editSerial;try{if(dirty)await save();if(dirty||id!==projectId||editSerial!==serial)throw Error('The draft changed while saving. Try restoring again.');const result=await api('/projects/'+id+'/checkpoints',{method:'POST',body:JSON.stringify({revision})});if(id!==projectId||editSerial!==serial)throw Error('The draft changed. Try restoring again.');return result.checkpoint;}finally{busy=false;}}

async function loadRevisionIntoDraft(version){if(dirty&&!confirm('Replace unsaved edits with this version?'))return;const saved=await api('/projects/'+id+'/revisions/'+version);project=saved.project;pageIndex=0;blockIndex=0;editorMode='edit';changed();render();message('Version '+version+' loaded into draft. Save and Publish to put it back on the live website.');}

async function history(){

 const [{revisions},{deployments},{checkpoints}]=await Promise.all([api('/projects/'+id+'/revisions'),api('/projects/'+id+'/deployments'),api('/projects/'+id+'/checkpoints')]);const root=$('#history');root.replaceChildren();

 if(checkpoints.length){const title=document.createElement('h3');title.textContent='Custom-site checkpoint';root.append(title);for(const c of checkpoints){const el=document.createElement('div');el.className='revision';const text=document.createElement('span');text.textContent=c.label+' · Version '+c.revision;const button=document.createElement('button');button.textContent='Restore custom site to draft';button.onclick=guarded(()=>loadRevisionIntoDraft(c.revision));el.append(text,button);root.append(el);}const help=document.createElement('p');help.className='hint';help.textContent='This checkpoint stays available after publishing and even when it falls outside the recent revisions list. Load it, then Save draft and Publish site.';root.append(help);}

 root.insertAdjacentHTML('beforeend','<h3>Published websites</h3>');if(!deployments.length)root.insertAdjacentHTML('beforeend','<p class="hint">No deployments yet. Publishing creates a separate public website.</p>');for(const d of deployments){const el=document.createElement('div');el.className='deployment';el.innerHTML=`<span>Version ${esc(d.revision)} · ${esc(d.status)}<br><small>${esc(d.created_at)} UTC</small></span>`;if(d.error){const info=document.createElement('small');info.textContent=d.error;el.append(info);}if(d.run_url&&currentUser?.role==='super_admin'){const run=document.createElement('a');run.href=d.run_url;run.textContent='Build log';run.target='_blank';run.rel='noopener';el.append(run);}if(d.url){const a=document.createElement('a');a.href=d.url;a.target='_blank';a.rel='noopener';a.textContent='Open website';el.append(a);}root.append(el);}root.insertAdjacentHTML('beforeend','<h3>Saved revisions</h3>');for(const r of revisions){const el=document.createElement('div');el.className='revision';el.innerHTML=`<span>Version ${esc(r.revision)}<br><small>${esc(r.created_at)} UTC</small></span>`;const button=document.createElement('button');button.textContent='Load into draft';button.onclick=guarded(()=>loadRevisionIntoDraft(r.revision));el.append(button);root.append(el);}

}

window.addEventListener('beforeunload',e=>{if(dirty){e.preventDefault();e.returnValue='';}});

enter().catch(e=>{$('#startup').hidden=true;if(e.message!=='Sign in to the studio.'){message(e.message,true);$('#login-error').textContent=e.message;$('#login').hidden=false;}});



$('#change-password').onclick=()=>{if(dirty){message('Save your draft before changing the studio password.',true);return;}$('#password-form').reset();$('#password-error').textContent='';$('#password-dialog').showModal();};

$('#settings-change-password').onclick=()=>$('#change-password').click();

$('#cancel-password').onclick=()=>{$('#password-dialog').close();$('#password-form').reset();};

$('#password-dialog').addEventListener('close',()=>$('#password-form').reset());

$('#password-form').onsubmit=async e=>{e.preventDefault();const button=$('#save-password');if(button.disabled)return;button.disabled=true;$('#password-error').textContent='';try{const fields=Object.fromEntries(new FormData(e.target));await api('/password',{method:'POST',body:JSON.stringify(fields)});$('#password-dialog').close();project=null;$('#studio').hidden=true;$('#login').hidden=false;$('#login-form').reset();$('#login-error').textContent='Password changed. Sign in with your new password.';}catch(error){$('#password-error').textContent=error.message;}finally{button.disabled=false;}};



async function adminSettings(){if(currentUser?.role!=='super_admin')return;const value=await api('/admin/settings'),form=$('#deployment-form');form.elements.accountId.value=value.accountId;form.elements.prefix.value=value.prefix;form.elements.workerName.value=value.workerName;form.elements.token.value='';form.elements.githubToken.value='';$('#github-build-state').textContent='Astro build repository: '+value.githubRepository+' · '+(value.githubConfigured?'connected':'not connected');$('#token-state').textContent=value.tokenConfigured?'A publishing token is configured.':'No publishing token is configured.';}

$('#deployment-form').onsubmit=async e=>{e.preventDefault();const button=e.target.querySelector('button');button.disabled=true;$('#deployment-result').textContent='Saving secure settings…';try{await api('/admin/settings',{method:'POST',body:JSON.stringify(Object.fromEntries(new FormData(e.target)))});e.target.elements.token.value='';e.target.elements.githubToken.value='';$('#deployment-result').textContent='Secure settings saved. Both publishing tokens are needed before publishing.';}catch(error){$('#deployment-result').textContent=error.message;}finally{button.disabled=false;}};



let buildWatch;

function watchBuild(projectId,deploymentId){clearTimeout(buildWatch);const check=async()=>{if(id!==projectId)return;try{const {deployments}=await api('/projects/'+projectId+'/deployments');const build=deployments.find(d=>d.id===deploymentId);if(!build)return;if(build.status==='published'){message('Website published: '+build.url);await history();return;}if(build.status==='failed'){message(build.error||'The website build failed. Your previous website is still available.',true);await history();return;}message(build.status==='building'?'Building your saved website… You can keep editing this draft.':'Your website build is queued…');buildWatch=setTimeout(check,4000);}catch(error){message('Publishing continues in the background. Open Versions & publishing to check its status.');}};buildWatch=setTimeout(check,1500);}



function resizePreview(){const frame=$('#preview-frame'),iframe=$('#preview');if(!frame||frame.hidden)return;const width=$('.preview-wrap').classList.contains('mobile')?390:1200,scale=Math.min(1,frame.clientWidth/width);const transform='scale('+scale+')',height=(1200*scale)+'px';if(iframe.style.width!==width+'px')iframe.style.width=width+'px';if(iframe.style.height!=='1200px')iframe.style.height='1200px';if(iframe.style.transform!==transform)iframe.style.transform=transform;if(frame.style.height!==height)frame.style.height=height;if(iframe.referenceWidth!==width){iframe.referenceWidth=width;originalReference.resize(width);}}
new ResizeObserver(resizePreview).observe($('.preview-wrap'));



function insertSection(block,index){const blocks=project.pages[pageIndex].blocks;if(blocks.length>=40){message('Use at most 40 sections on a page.',true);return;}const at=Math.max(0,Math.min(blocks.length,Number.isInteger(index)?index:blockIndex+1));if(block.anchor){const anchors=new Set(blocks.map(b=>b.anchor));const original=block.anchor;let n=2;while(anchors.has(block.anchor))block.anchor=original+'-'+n++;}blocks.splice(at,0,block);blockIndex=at;editorMode='edit';changed();render();message('Section added. Edit its fields or freeform canvas, then save your draft.');}

const sectionLibraryUI=mountSectionLibrary($('#section-library-panel'),insertSection);

$('#open-section-library').onclick=()=>sectionLibraryUI.open(project.pages[pageIndex].blocks.length?blockIndex+1:0);

function makeDropZone(index){const zone=document.createElement('div');zone.className='section-drop-zone';const add=document.createElement('button');add.type='button';add.textContent='＋ Add section here';add.setAttribute('aria-label','Add section at position '+(index+1));add.onclick=()=>sectionLibraryUI.open(index);zone.append(add);zone.ondragover=e=>{if([...e.dataTransfer.types].includes('application/x-poh-section')){e.preventDefault();zone.classList.add('drop-active');}};zone.ondragleave=()=>zone.classList.remove('drop-active');zone.ondrop=e=>{e.preventDefault();zone.classList.remove('drop-active');try{const data=JSON.parse(e.dataTransfer.getData('application/x-poh-section'));if(data.kind==='template'){insertSection(libraryBlock(data.id),index);sectionLibraryUI.close();}else if(data.kind==='existing'&&data.pageId===project.pages[pageIndex].id){const blocks=project.pages[pageIndex].blocks;if(placeSection(blocks,data.index,index)){blockIndex=index>data.index?index-1:index;changed();render();}}}catch{message('Choose a section from the library to insert.',true);}};return zone;}



function applyHistory(value){if(!value)return;const pageId=project.pages[pageIndex]?.id;project=value;pageIndex=Math.max(0,project.pages.findIndex(p=>p.id===pageId));blockIndex=0;editSerial++;dirty=true;$('#save').disabled=false;historyButtons();cacheDraft();render();}

$('#undo-edit').onclick=()=>applyHistory(editHistory.undo());$('#redo-edit').onclick=()=>applyHistory(editHistory.redo());

window.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&!e.target.closest('input,textarea,[contenteditable]')){e.preventDefault();applyHistory(e.shiftKey?editHistory.redo():editHistory.undo());}});

$('#media-library').onclick=()=>openMediaLibrary({project,pick:asset=>{const block=assignImage({id:crypto.randomUUID(),type:'image',title:''},asset);insertSection(block,project.pages[pageIndex].blocks.length);}});

function checkRecovery(){try{const key='brm-draft:'+currentUser.username+':'+id,value=JSON.parse(localStorage.getItem(key)||'null');if(!value||JSON.stringify(value.project)===JSON.stringify(project))return;message(value.revision===revision?'An unsaved browser draft is available.':'An older browser draft is available; the saved site has newer changes.');const restore=document.createElement('button');restore.textContent='Restore browser draft';restore.onclick=()=>{project=ensureIds(validateProject(value.project));pageIndex=0;blockIndex=0;changed();render();message('Browser draft restored. Save when ready.');};const discard=document.createElement('button');discard.textContent='Discard browser draft';discard.onclick=()=>{localStorage.removeItem(key);message('Browser draft discarded.');};$('#message').append(restore,discard);}catch{}}
