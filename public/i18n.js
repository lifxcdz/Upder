(()=>{const D=window.I18N_ID||{P:[],X:[]},A={},NOTR='.tn,[data-p],.fn b,.tgt b,#dest b,#cnB b,#edt b,#dzt b,.pc b,#hsB .row b',AT=['placeholder','aria-label','title'];
const norm=s=>s.replace(/\s+/g,' ').trim().toLowerCase();D.P.forEach(([e,i])=>{A[norm(e)]=i});
const XR=D.X.map(([e,o])=>{const ks=[],re='^'+e.replace(/[.*+?^$()|[\]\\]/g,'\\$&').replace(/\{(#?)(\d)\}/g,(_,h,k)=>{ks.push(k);return h?'(\\d+)':'([\\s\\S]+?)'})+'$';return{re:new RegExp(re,'i'),ks,o}});
let L=localStorage.getItem('ghum_lang')||'en';
function tr(src){if(L!=='id')return src;const core=src.trim();if(!core)return src;const lead=src.slice(0,src.indexOf(core)),trail=src.slice(lead.length+core.length),n=A[norm(core)];if(n!=null)return lead+n+trail;
 for(const r of XR){const g=core.match(r.re);if(g)return lead+r.o.replace(/\{#?(\d)\}/g,(_,k)=>g[1+r.ks.indexOf(k)])+trail}return src}
function tn(n){const p=n.parentElement;if(p&&p.matches(NOTR))return;if(n._t===undefined||n.data!==n._t)n._o=n.data;const v=tr(n._o);n._t=v;if(n.data!==v)n.data=v}
function at(e){for(const a of AT){if(!e.hasAttribute(a))continue;const k='_o'+a,t='_t'+a,c=e.getAttribute(a);if(e[t]===undefined||c!==e[t])e[k]=c;const v=tr(e[k]);e[t]=v;if(c!==v)e.setAttribute(a,v)}}
function scan(r){if(r.nodeType===3)return tn(r);if(r.nodeType!==1||/^(SCRIPT|STYLE|TEXTAREA)$/.test(r.tagName))return;at(r);r.childNodes.forEach(scan)}
const obs=()=>mo.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:AT});
const mo=new MutationObserver(ms=>{mo.disconnect();for(const m of ms){if(m.type==='characterData')tn(m.target);else if(m.type==='attributes')at(m.target);else m.addedNodes.forEach(scan)}obs()});
function lgl(){const b=document.getElementById('lg');if(b){b.textContent=L==='en'?'ID':'EN';b.setAttribute('aria-label',L==='en'?'Bahasa Indonesia':'English')}}
function set(l){L=l;try{localStorage.setItem('ghum_lang',l)}catch{}document.documentElement.lang=l;mo.disconnect();scan(document.body);obs();lgl();window.dispatchEvent(new Event('ghum-lang'))}
window.I18N={set,lang:()=>L,t:s=>tr(s)};
const init=()=>{document.documentElement.lang=L;scan(document.body);obs();lgl();const b=document.getElementById('lg');if(b)b.onclick=e=>{e.preventDefault();set(L==='en'?'id':'en')}};
document.readyState==='loading'?document.addEventListener('DOMContentLoaded',init):init();})();
