/* shared theme + language switchers (landing, info, app) */
(()=>{const LANGS=[['en','English'],['id','Bahasa Indonesia'],['es','Español'],['fr','Français'],['de','Deutsch'],['pt','Português'],['ja','日本語'],['zh','中文'],['ko','한국어']];
const S1='<svg viewBox="0 0 24 24" aria-hidden="true">',IC={auto:S1+'<path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-6v2h3v2H7v-2h3v-2H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z"/></svg>',
light:S1+'<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg>',
dark:S1+'<path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z"/></svg>',
globe:S1+'<path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm6.9 9h-3a15.7 15.7 0 0 0-1.3-5.5A8 8 0 0 1 18.9 11zM12 4c.9 1.2 1.7 3.3 2 7h-4c.3-3.7 1.1-5.8 2-7zM4.1 13h3a15.7 15.7 0 0 0 1.3 5.5A8 8 0 0 1 4.1 13zm3-2h-3a8 8 0 0 1 4.3-5.5A15.7 15.7 0 0 0 7.1 11zM12 20c-.9-1.2-1.7-3.3-2-7h4c-.3 3.7-1.1 5.8-2 7zm3.6-1.5A15.7 15.7 0 0 0 16.9 13h3a8 8 0 0 1-5.3 5.5z"/></svg>'};
const mq=matchMedia('(prefers-color-scheme: light)'),gs=()=>{try{return JSON.parse(localStorage.getItem('ghum_s')||'{}')||{}}catch{return{}}},cur=()=>gs().theme||'auto';
const apply=()=>{const t=cur();document.documentElement.dataset.theme=t==='auto'?(mq.matches?'light':'dark'):t};
function setT(t){const s=gs();s.theme=t;try{localStorage.setItem('ghum_s',JSON.stringify(s))}catch{}apply();paint();dispatchEvent(new CustomEvent('ghum-theme',{detail:t}))}
const ln=()=>window.I18N?I18N.lang():'en',lbl=c=>(c==='zh'?'中':c==='ja'?'日':c==='ko'?'한':c).toUpperCase();
function build(){document.querySelectorAll('.sw').forEach(w=>{if(w._b)return;w._b=1;
 w.innerHTML='<div class="tsw" role="group" aria-label="Theme">'+['auto','light','dark'].map(t=>`<button type="button" data-t="${t}" aria-label="${t}" title="${t}">${IC[t]}</button>`).join('')+'</div><div class="lsw"><button type="button" class="lbt" aria-haspopup="true" aria-expanded="false">'+IC.globe+'<span></span></button><div class="lmn" hidden>'+LANGS.filter(l=>!window.I18N||I18N.list.includes(l[0])).map(l=>`<button type="button" data-l="${l[0]}">${l[1]}</button>`).join('')+'</div></div>';
 w.onclick=e=>{const t=e.target.closest('[data-t]');if(t)return setT(t.dataset.t);const l=e.target.closest('[data-l]');if(l){I18N.set(l.dataset.l);return close()}const b=e.target.closest('.lbt');if(b){const m=w.querySelector('.lmn'),o=m.hidden;close();m.hidden=!o;b.setAttribute('aria-expanded',String(o));e.stopPropagation()}}});paint()}
function close(){document.querySelectorAll('.lmn').forEach(m=>{m.hidden=true;m.parentNode.querySelector('.lbt').setAttribute('aria-expanded','false')})}
function paint(){const t=cur(),l=ln();document.querySelectorAll('.sw').forEach(w=>{w.querySelectorAll('[data-t]').forEach(b=>b.classList.toggle('on',b.dataset.t===t));w.querySelectorAll('[data-l]').forEach(b=>b.classList.toggle('on',b.dataset.l===l));const s=w.querySelector('.lbt span');if(s)s.textContent=lbl(l)})}
document.addEventListener('click',close);addEventListener('keydown',e=>{if(e.key==='Escape')close()});
mq.addEventListener&&mq.addEventListener('change',()=>{if(cur()==='auto')apply()});
addEventListener('ghum-lang',paint);addEventListener('ghum-theme',()=>{apply();paint()});addEventListener('storage',e=>{if(e.key==='ghum_s'){apply();paint()}});
window.UI={build,setT};apply();document.readyState==='loading'?document.addEventListener('DOMContentLoaded',build):build()})();
