import {inspectPoint,setPreviewCSS,highlightIssues} from './diagnostics.js';import {fixPrompt} from './core.js';
export function installPanels({$,el,button,slots,status,output,download,desktop,bridge,getActive,getReport,getConsoleEntries=()=>[],audit,dimensions}){
const selected=()=>slots.get(getActive())||slots.values().next().value;const dialog=el('dialog','settings-dialog panel-dialog');dialog.innerHTML='<div class="dialog-head"><h2 id="panel-title">Inspector</h2><div id="panel-close"></div></div><div id="panel-content"></div>';document.body.append(dialog);$('#panel-close').append(button('Close',()=>dialog.close(),'close'));
function panel(title){$('#panel-title').textContent=title;$('#panel-content').replaceChildren();if(!dialog.open)dialog.showModal();return $('#panel-content')}
function need(){const s=selected();if(!s)throw Error('Select a device first.');if(!s.remote&&(!desktop||!s.view))throw Error('Local Engine required for this tool.');return s}
async function exec(action,s,data={}){if(s.remote)return bridge.call(action,s,data);const methods={inspect:inspectPoint,css:setPreviewCSS,highlight:highlightIssues};const fn=methods[action];if(!fn)throw Error('This tool requires Local Engine');const args=action==='inspect'?[data.x,data.y]:action==='css'?[data.css]:[data.issues];return s.view.executeJavaScript('('+fn.toString()+')('+args.map(x=>JSON.stringify(x)).join(',')+')')}
function error(e){status(e.message);const p=$('#panel-content');if(dialog.open)p.append(el('p','note',e.message))}
async function consolePanel(){
  const p=panel('Console');
  const s=selected();
  if(!s){error(Error('Select a device first.'));return}
  const toolbar=el('div','panel-actions');
  const refresh=button('Refresh console',()=>consolePanel(),'reload');
  const exportButton=button('Export console',async()=>{
    try{
      const entries=s.remote?await bridge.call('console',s):getConsoleEntries().filter(item=>item.device===s.d.name);
      download('vewport-console-'+s.d.name.replace(/[^a-z0-9]+/gi,'-')+'.json',JSON.stringify(entries,null,2));
    }catch(e){error(e)}
  },'copy');
  toolbar.append(refresh,exportButton);
  p.append(toolbar);
  try{
    let entries=[];
    if(s.remote)entries=await bridge.call('console',s);
    else if(desktop&&s.view)entries=getConsoleEntries().filter(item=>item.device===s.d.name);
    else throw Error('Console logs require Local Engine or Desktop.');
    const list=el('div','console-list');
    for(const item of entries.slice(-100)){
      const row=el('div','console-row');
      row.dataset.level=String(item.level||'log');
      row.append(el('span','console-level',String(item.level||'log').toUpperCase()),el('span','console-time',String(item.time||'')),el('span','console-message-text',String(item.message||'').slice(0,1000)));
      list.append(row);
    }
    if(!entries.length)list.append(el('p','note','No console messages recorded for this device.'));
    p.append(list);
  }catch(e){error(e)}
}
function inspect(){const p=panel('Inspector');const s=selected();if(!s){error(Error('Select a device first.'));return}const d=dimensions(s.d,s.rotated);const form=el('form','resize-form');form.innerHTML='<label>X coordinate<input type="number" min="0" required id="inspect-x"></label><label>Y coordinate<input type="number" min="0" required id="inspect-y"></label><button class="btn primary">Inspect point</button>';p.append(form);$('#inspect-x').value=Math.floor(d.width/2);$('#inspect-y').value=Math.floor(d.height/2);const out=el('pre','panel-result');p.append(out);form.onsubmit=async e=>{e.preventDefault();try{const result=await exec('inspect',need(),{x:Number($('#inspect-x').value),y:Number($('#inspect-y').value)});out.textContent=JSON.stringify(result,null,2)}catch(e){error(e)}}}
function css(){const p=panel('CSS editor');p.append(el('p','note','Temporary CSS only. Changes are not saved to your website.'));const editor=el('textarea','css-editor');editor.placeholder='/* Temporary CSS */';editor.spellcheck=false;p.append(editor,button('Preview CSS',async()=>{try{if(editor.value.length>10000)throw Error('CSS limit: 10,000 characters');await exec('css',need(),{css:editor.value});status('CSS preview applied')}catch(e){error(e)}}),button('Remove CSS',async()=>{try{await exec('css',need(),{css:''});status('CSS removed')}catch(e){error(e)}}))}
async function network(){const p=panel('Network panel');try{const s=need(),rows=s.remote?await bridge.call('network',s):await window.vewportDesktop.guest(s.view.getWebContentsId(),'requests',{});const table=el('div','network-table');for(const r of rows){const item=el('div','network-row');item.append(el('span','',String(r.status??'—')),el('span','',r.url||''),el('span','',String(r.method||r.type||'')));table.append(item)}p.append(table);if(!rows.length)p.append(el('p','note','No recorded requests. Reload the page.'))}catch(e){error(e)}}
async function fullpage(){try{const s=need();if(!s.remote)throw Error('Full page capture requires Local Engine');const image=await bridge.call('fullpage',s);download('vewport-full-page.png',image,'image/png');status('Full page captured')}catch(e){status(e.message)}}
let recording=null;function record(){if(recording){recording.stop();return}try{const s=need();if(!s.remote)throw Error('Recording requires Local Engine');const img=s.viewport.querySelector('.remote-screen img');if(!img?.complete||!img.naturalWidth)throw Error('Wait until preview is ready');const canvas=document.createElement('canvas');canvas.width=Math.min(1920,img.naturalWidth);canvas.height=Math.round(canvas.width*img.naturalHeight/img.naturalWidth);if(!canvas.captureStream||!window.MediaRecorder)throw Error('Recording unsupported in this browser');const ctx=canvas.getContext('2d'),stream=canvas.captureStream(5),chunks=[],rec=new MediaRecorder(stream);const timer=setInterval(()=>{if(img.complete&&img.naturalWidth)ctx.drawImage(img,0,0,canvas.width,canvas.height)},200);rec.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)};rec.onstop=()=>{clearInterval(timer);clearTimeout(limit);stream.getTracks().forEach(t=>t.stop());download('vewport-preview.'+(rec.mimeType.includes('mp4')?'mp4':'webm'),new Blob(chunks,{type:rec.mimeType}),rec.mimeType);recording=null;status('Recording exported')};const limit=setTimeout(()=>{if(rec.state==='recording')rec.stop()},60000);recording=rec;rec.start();status('Recording preview · click again to stop (60s max)')}catch(e){status(e.message)}}
function ai(){const p=panel('AI workspace'),report=getReport();p.append(el('p','note',report.length?'Diagnostic report ready. Review it before sharing with any coding agent.':'No audit report yet. Run Audit first.'));const area=el('textarea','css-editor');area.value=fixPrompt(report);p.append(area,button('Copy repair prompt',async()=>{try{await navigator.clipboard.writeText(area.value);status('AI prompt copied')}catch(e){error(e)}}),button('Export report',()=>download('vewport-ai-report.json',JSON.stringify(report,null,2))),button('Audit',()=>{dialog.close();audit()}))}
async function mark(){try{const s=need(),report=getReport().find(r=>r.device===s.d.name);if(!report)throw Error('No audit report yet. Run Audit first.');await exec('highlight',s,{issues:report.issues||[]});status('Diagnostic overlays added')}catch(e){status(e.message)}}
const rail=el('aside','mini-sidebar');rail.setAttribute('aria-label','Developer tools');for(const [label,fn,icon] of [['Add device',()=>$('#library').showModal(),'plus'],['Inspector',inspect,'scan'],['Console',consolePanel,'terminal'],['CSS editor',css,'copy'],['Network panel',network,'globe'],['Full page capture',fullpage,'camera'],['Record preview',record,'camera'],['Audit',audit,'scan'],['Highlight issues',mark,'scan'],['AI workspace',ai,'monitor']])rail.append(button(label,fn,icon));$('#canvas').before(rail);return {rail}
}