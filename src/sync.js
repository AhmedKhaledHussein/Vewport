// Explicit, desktop-only, best-effort action mirroring. No credentials, submits, or arbitrary scripts from guests.
export function installGuestRecorder(){
 if(window.__vewportRecorder)return;
 const queue=[];let limit=0;const selector=e=>{if(e.id)return '#'+CSS.escape(e.id);const test=e.getAttribute('data-testid');if(test)return '[data-testid='+JSON.stringify(test)+']';const parts=[];let n=e;while(n&&n!==document.body&&parts.length<8){const tag=n.localName;if(!tag)return null;let i=1,s=n;while((s=s.previousElementSibling))if(s.localName===tag)i++;parts.unshift(tag+':nth-of-type('+i+')');n=n.parentElement}return n===document.body?'body > '+parts.join(' > '):null};
 const safeInput=e=>e instanceof HTMLInputElement&&['text','search'].includes(e.type)&&e.getAttribute('autocomplete')==='off'&&!/password|passcode|otp|token|secret|credit|card|cvv|email|phone|address/i.test([e.name,e.id,e.getAttribute('aria-label')].join(' '));
 const send=(kind,e,value)=>{const path=selector(e);if(!path||path.length>500)return;queue.push({kind,path,value,origin:location.origin,pathname:location.pathname});if(queue.length>20)queue.shift()};
 document.addEventListener('click',e=>{if(!e.isTrusted)return;const target=e.target.closest?.('button[type=button],a[href],[role=button]');if(!target||target.closest('form')||target.hasAttribute('download'))return;if(target.matches('a')&&new URL(target.href,location.href).origin!==location.origin)return;send('click',target)},true);
 document.addEventListener('change',e=>{if(e.isTrusted&&safeInput(e.target))send('input',e.target,String(e.target.value).slice(0,200))},true);
 window.__vewportRecorder={drain:()=>queue.splice(0,20)};
}
export function applyGuestAction(action){
 if(location.origin!==action.origin||location.pathname!==action.pathname)return false;
 let e;try{e=document.querySelector(action.path)}catch{return false}if(!e||e.closest('form'))return false;
 if(action.kind==='click'&&e.matches('button[type=button],a[href],[role=button]')&&!e.hasAttribute('download')){if(e.matches('a')&&new URL(e.href,location.href).origin!==location.origin)return false;e.click();return true}
 if(action.kind==='input'&&e instanceof HTMLInputElement&&['text','search'].includes(e.type)&&e.getAttribute('autocomplete')==='off'&&!/password|passcode|otp|token|secret|credit|card|cvv|email|phone|address/i.test([e.name,e.id,e.getAttribute('aria-label')].join(' '))){Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,'value').set.call(e,action.value);e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));return true}return false
}
export function createActionSync({slots,getActive,getEnabled,desktop,status}){
 let busy=false,last=null;
 async function tick(){if(!desktop||!getEnabled()||busy){last=null;return}const s=slots.get(getActive());if(!s?.view)return;busy=true;try{await s.view.executeJavaScript('('+installGuestRecorder.toString()+')()');const events=await s.view.executeJavaScript('window.__vewportRecorder?.drain()||[]');if(last!==s.id){last=s.id;return}if(!Array.isArray(events))return;for(const e of events.slice(0,20)){if(!e||!['click','input'].includes(e.kind)||typeof e.path!=='string'||e.path.length>500||typeof e.origin!=='string'||typeof e.pathname!=='string'||e.pathname.length>2048)continue;const action={kind:e.kind,path:e.path,origin:e.origin,pathname:e.pathname,value:typeof e.value==='string'?e.value.slice(0,200):''};const script='('+applyGuestAction.toString()+')('+JSON.stringify(action)+')';await Promise.allSettled([...slots.values()].filter(x=>x!==s&&x.view).map(x=>x.view.executeJavaScript(script)))}}catch{}finally{busy=false}}
 const timer=setInterval(tick,250);return ()=>clearInterval(timer)
}