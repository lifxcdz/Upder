/* announcement banner, maintenance and suspended-account screens (controlled from the admin site) */
(()=>{const P=location.pathname,isApp=!(P==='/'||/^\/(info|index|404|500)/.test(P)),T=s=>window.I18N?I18N.t(s):s;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
function block(kind,msg){if(document.getElementById('blk'))return;const o=el('div','blk');o.id='blk';const c=el('div','blkc');
 c.append(el('div','blki',kind==='maint'?'🛠':'⛔'),el('h2','',T(kind==='maint'?'under maintenance':'account suspended')),el('p','',msg));
 if(kind==='ban'){const b=el('button','btn',T('logout'));b.onclick=async()=>{try{await fetch('/api/auth/logout',{method:'POST',headers:{'content-type':'application/json'},body:'{"all":true}'})}catch{}location.href='/'};c.append(b)}
 else{const b=el('button','btn',T('try again'));b.onclick=()=>location.reload();c.append(b)}
 o.append(c);document.body.append(o)}
function bar(text,kind,id,x){let seen='';try{seen=sessionStorage.getItem('ann_'+id)}catch{}if(seen&&!x)return;const b=el('div','ann k-'+kind);b.id='ann';b.append(el('span','',text));
 if(!x){const c=el('button','',  '×');c.setAttribute('aria-label','Close');c.onclick=()=>{b.remove();try{sessionStorage.setItem('ann_'+id,'1')}catch{}};b.append(c)}
 document.body.prepend(b)}
const of=window.fetch;window.fetch=async function(u,o){const r=await of.apply(this,arguments);try{if(String(u).startsWith('/api/')&&(r.status===503||r.status===403)){const j=await r.clone().json();if(j.maint&&isApp)block('maint',j.error);else if(j.banned)block('ban',j.error)}}catch{}return r};
fetch('/api/config').then(r=>r.json()).then(c=>{if(c.maint){if(isApp)block('maint',c.msg||T('the site is under maintenance. please come back soon.'));else bar(c.msg||T('the site is under maintenance. please come back soon.'),'warn','maint',true)}
 else if(c.ann)bar(c.ann.text,c.ann.kind,c.ann.id||String(c.ann.text.length+c.ann.text.slice(0,12)))}).catch(()=>{});
if(/[?&]banned=1/.test(location.search))addEventListener('DOMContentLoaded',()=>block('ban','Your account has been suspended. Contact the site admin.'))})();
