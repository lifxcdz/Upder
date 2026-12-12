const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LS=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const mq=matchMedia('(prefers-color-scheme: light)'),thm=()=>S.theme==='auto'?(mq.matches?'light':'dark'):S.theme,applyTheme=()=>{document.documentElement.dataset.theme=thm()};
const S=LS('ghum_s',{theme:'auto',repo:'',msg:'Upload {file} via GitHub Upload Manager'});
const H=()=>LS('ghum_h',[]);
const sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const ep=p=>p.split('/').map(encodeURIComponent).join('/');
const MAX=3*1024*1024,U={};
const TOK=`<a class="btn" target="_blank" rel="noopener" href="https://github.com/settings/tokens/new?description=github%20upload%20manager&scopes=repo,delete_repo">create a token on github</a><p class="m" style="font-size:13px;margin:8px 0 12px">opens github with the right permissions already selected. copy the token, then paste it below.</p>`;
const cpy=v=>`<button class="cpb" data-v="${esc(v)}" aria-label="Copy"><svg class="i"><use href="#cp"/></svg></button>`;
const SEL=LS('ghum_sel',{}),saveSel=()=>sv('ghum_sel',{repo:st.repo,branch:st.branch,dest:st.dest});
let me={},repos=[],st=SEL.repo?{repo:SEL.repo,branch:SEL.branch||'',dest:SEL.dest||'',dirs:null}:{repo:S.repo,branch:'',dest:'',dirs:null};
const fmt=n=>n<1024?n+' B':n<1048576?(n/1024).toFixed(1)+' KB':(n/1048576).toFixed(2)+' MB';
const toast=(m,e)=>{const t=$('#toast');t.firstElementChild.textContent=m;t.className='show'+(e?' er':'');clearTimeout(toast.t);toast.t=setTimeout(()=>t.className='',3500)};
let pend=0;const lb=()=>{const b=$('#lb');b.style.opacity=pend?1:0;b.style.width=pend?'70%':'100%';if(!pend)setTimeout(()=>{if(!pend)b.style.width='0'},350)};
const api=async(p,b)=>{pend++;lb();try{for(let i=0;;i++){const r=await fetch('/api/'+p,b?{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}:{});const j=await r.json().catch(()=>({}));
 if(r.status===403&&j.verify&&i<1){pend--;lb();const ok=await askVerify();pend++;lb();if(ok)continue;throw new Error('Verification cancelled')}
 if(!r.ok)throw new Error(j.error||'Error '+r.status);return j}}finally{pend--;lb()}};
let vP=null;
function askVerify(){if(vP)return vP;return vP=new Promise(async res=>{const m=$('#vm'),c=$('#vc');let tm=0;
 const fin=ok=>{clearInterval(tm);m.hidden=true;vP=null;res(ok)};
 const view=(t,p,x)=>{c.innerHTML=`<div class="vic"><svg class="i"><use href="#sh"/></svg></div><b>${t}</b><p class="m">${p}</p>${x}<p class="er ve" id="ve" role="alert"></p><button class="btn" data-a="x">Cancel</button>`};
 const bxs=()=>[...c.querySelectorAll('#vi input')],bxv=()=>bxs().map(x=>x.value).join(''),mark=()=>bxs().forEach(x=>x.classList.toggle('f',!!x.value));
 const ve=m=>{const e=$('#ve');if(e)e.textContent=m||''};
 let s;try{s=await api('verify/status')}catch(e){toast(e.message,1);return fin(false)}
 if(s.ok||!s.on)return fin(true);
 const title="Verify it's you";m.hidden=false;
 if(s.needGoogle){view(title,'For your security, sign in with Google. We will send a 6-digit code to your Google email address.',s.canGoogle?'<a class="btn pri" href="/api/auth/google">Continue with Google</a>':'<p class="m er">Google sign-in is not configured.</p>');}
 else view(title,`We will send a 6-digit code to your Google email:</p><p><b>${esc(s.email)}</b>`,'<button class="btn pri" data-a="s">Send code</button>');
 const codeV=email=>{view(title,`Enter the 6-digit code we sent to:</p><p><b>${esc(email)}</b>`,'<div class="otp" id="vi">'+'<input inputmode="numeric" autocomplete="off" aria-label="Digit">'.repeat(6).replace('autocomplete="off"','autocomplete="one-time-code"')+'</div><label class="m ck tr"><input type="checkbox" class="zt"><span class="check"><svg width="18px" height="18px" viewBox="0 0 18 18"><path d="M1,9 L1,3.5 C1,2 2,1 3.5,1 L14.5,1 C16,1 17,2 17,3.5 L17,14.5 C17,16 16,17 14.5,17 L3.5,17 C2,17 1,16 1,14.5 L1,9 Z"></path><polyline points="1 9 7 14 15 4"></polyline></svg></span>Trust this device for 7 days</label><p class="m vh">The code is valid for 10 minutes.</p><div class="row l"><button class="btn pri" data-a="v">Verify</button><button class="btn" data-a="s" id="vrs" disabled></button></div>');
  let n=60;const tick=()=>{const b=$('#vrs');if(!b)return clearInterval(tm);if(n>0){b.disabled=true;b.textContent='Resend in '+n+'s';n--}else{b.disabled=false;b.textContent='Resend code';clearInterval(tm)}};clearInterval(tm);tick();tm=setInterval(tick,1000);const bx=bxs(),go=()=>c.querySelector('[data-a=v]').click();
  const fill=(i,s)=>{s=s.replace(/\D/g,'');if(!s){bx[i].value='';return mark()}for(let k=0;k<s.length&&i+k<6;k++)bx[i+k].value=s[k];bx[Math.min(i+s.length,5)].focus();mark();if(bxv().length===6)go()};
  bx.forEach((x,i)=>{x.oninput=()=>fill(i,x.value);x.onfocus=()=>x.select();x.onkeydown=e=>{if(e.key==='Backspace'&&!x.value&&i>0){bx[i-1].value='';bx[i-1].focus();mark();e.preventDefault()}else if(e.key==='ArrowLeft'&&i>0)bx[i-1].focus();else if(e.key==='ArrowRight'&&i<5)bx[i+1].focus();else if(e.key==='Enter')go()}});bx[0].focus()};
 c.onclick=async e=>{const b=e.target.closest('[data-a]');if(!b||b.disabled)return;const a=b.dataset.a;
  if(a==='x')return fin(false);
  if(a==='s')return withBtn(b,async()=>{ve('');try{const j=await api('verify/send',{});codeV(j.email)}catch(er){ve(er.message)}});
  if(a==='v'){const v=bxv();ve('');if(v.length!==6)return ve('Enter the 6-digit code');
   return withBtn(b,async()=>{try{await api('verify/check',{code:v,trust:!!c.querySelector('.zt')?.checked});toast('Verified');fin(true)}catch(er){ve(er.message);bxs().forEach(x=>x.value='');mark();const o=$('#vi');o.classList.remove('shake');void o.offsetWidth;o.classList.add('shake');bxs()[0].focus()}})}}})}
const withBtn=async(b,f)=>{b.classList.add('ld');try{return await f()}finally{b.classList.remove('ld')}};
const skel=()=>'<div class="ldw">'+'<div class="cl"><i><span class="cssload-loading cssload-one"></span><span class="cssload-loading cssload-two"></span><span class="cssload-loading-center"></span></i></div>'+'</div>';
const b64=f=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result.split(',')[1]);r.onerror=()=>no(new Error('Cannot read file'));r.readAsDataURL(f)});
const unzip=async buf=>{const v=new DataView(buf),u=new Uint8Array(buf),td=new TextDecoder();let e=-1;
 for(let i=buf.byteLength-22;i>=Math.max(0,buf.byteLength-65557);i--)if(v.getUint32(i,true)===0x06054b50){e=i;break}
 if(e<0)throw new Error('Not a valid ZIP file');
 const n=v.getUint16(e+10,true);let p=v.getUint32(e+16,true);const out=[];
 for(let k=0;k<n;k++){if(v.getUint32(p,true)!==0x02014b50)throw new Error('Corrupt ZIP file');
  const fl=v.getUint16(p+8,true),m=v.getUint16(p+10,true),cs=v.getUint32(p+20,true),us=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),xl=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),lo=v.getUint32(p+42,true);
  const name=td.decode(u.subarray(p+46,p+46+nl));p+=46+nl+xl+cl;
  if(name.endsWith('/'))continue;
  if(fl&1)throw new Error('Password-protected ZIP is not supported');
  if(cs===0xFFFFFFFF||us===0xFFFFFFFF||lo===0xFFFFFFFF)throw new Error('ZIP64 is not supported');
  out.push({name,m,cs,us,lo})}
 return out.map(x=>({...x,read:async()=>{const ds=x.lo+30+v.getUint16(x.lo+26,true)+v.getUint16(x.lo+28,true),d=u.subarray(ds,ds+x.cs);
  if(x.m===0)return d;if(x.m!==8)throw new Error('Unsupported compression in '+x.name);
  return new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer())}}))};
const walk=(e,p,out)=>new Promise(res=>{if(e.isFile)e.file(f=>{out.push([f,p+e.name]);res()},()=>res());else{const rd=e.createReader(),all=[],nx=()=>rd.readEntries(async es=>{if(!es.length){for(const c of all)await walk(c,p+e.name+'/',out);res()}else{all.push(...es);nx()}},()=>res());nx()}});

class Up{
 constructor(el,kind){this.k=kind;this.q=[];this.all=null;this.busy=false;el.innerHTML=$('#tu').innerHTML;this.el=el;const f=s=>el.querySelector(s);
  this.inp=f('input[type=file]');kind==='folder'?this.inp.webkitdirectory=true:this.inp.multiple=true;
  f('.sel').textContent=kind==='folder'?'Select Folder':'Select Files';
  f('.hint').textContent=kind==='folder'?'Choose or drop a folder. Subfolders are kept.':'Choose or drop multiple files.';
  f('.sel').onclick=()=>this.inp.click();
  if(kind==='folder'){f('.zp').hidden=true;f('.nf').hidden=true}
  f('.zp').onclick=()=>f('.zin').click();
  f('.zin').onchange=async ev=>{const z=ev.target.files[0];ev.target.value='';if(!z)return;await this.zip(z)};
  f('.na').onclick=()=>{let n=f('.nn').value.trim().replace(/\\/g,'/').replace(/^\/+|\/+$/g,'');if(!n)return toast('Enter a file name',1);
   if(n.split('/').some(x=>!x||x==='..'))return toast('Invalid file name',1);if(!f('.nt').value)return toast('Paste some content first',1);
   if(this.q.some(x=>x.p===n))return toast('A file with that name is already in the list',1);
   this.add([[new File([f('.nt').value],n.split('/').pop(),{type:'text/plain'}),n]]);f('.nn').value='';f('.nt').value='';toast('Added to upload list')};
  this.inp.onchange=()=>{if(!st.repo){this.inp.value='';return toast('Select a repository first',1)}this.add([...this.inp.files].map(x=>[x,kind==='folder'&&x.webkitRelativePath?x.webkitRelativePath:x.name]));this.inp.value=''};
  const dz=f('.drop');['dragover','dragenter'].forEach(e=>dz.addEventListener(e,ev=>{ev.preventDefault();dz.classList.add('hl')}));
  ['dragleave','drop'].forEach(e=>dz.addEventListener(e,()=>dz.classList.remove('hl')));
  dz.addEventListener('drop',async ev=>{ev.preventDefault();if(!st.repo)return toast('Select a repository first',1);const out=[];for(const it of [...ev.dataTransfer.items]){const e=it.webkitGetAsEntry&&it.webkitGetAsEntry();if(!e||(kind==='files'&&!e.isFile))continue;await walk(e,'',out)}this.add(out)});
  f('.go').onclick=()=>this.run(this.q.filter(x=>x.s==='wait'));
  f('.rt').onclick=()=>this.run(this.q.filter(x=>x.s==='fail'&&x.f.size<=MAX));
  f('.clr').onclick=()=>{if(!this.busy){this.q=[];this.draw()}};
  f('.list').onclick=e=>{const o=e.target.closest('.th');if(o){const x=this.q[+o.dataset.o];if(x){x.open=!x.open;this.draw()}return}const b=e.target.closest('.x');if(b&&!this.busy){const[r]=this.q.splice(+b.dataset.i,1);if(r&&r.u)URL.revokeObjectURL(r.u);this.draw()}};
  const nn=f('.nn');const rr=codeEd(f('.nt'),()=>nn.value);nn.addEventListener('input',rr);
  f('.cmsg').value=S.msg||'Upload {file}';f('.junk').onchange=()=>{if(f('.junk').checked&&!this.busy){this.q=this.q.filter(x=>!this.isJunk(x.p));this.draw()}};
  this.tgt();this.draw()}
 f(s){return this.el.querySelector(s)}
 async zip(z){if(!st.repo)return toast('Select a repository first',1);
  try{const es=await unzip(await z.arrayBuffer());let l=[];
   for(const x of es){let n=x.name.replace(/\\/g,'/').replace(/^\/+/,'');const parts=n.split('/');if(parts.includes('..')||parts[0]==='__MACOSX'||parts[parts.length-1]==='.DS_Store')continue;l.push({n,x})}
   if(!l.length)return toast('The ZIP has no files',1);if(l.length>1000)return toast('Too many files in ZIP (max 1000)',1);
   {const t=l[0].n.split('/')[0];if(l.every(y=>y.n.includes('/')&&y.n.split('/')[0]===t))l=l.map(y=>({...y,n:y.n.slice(t.length+1)})).filter(y=>y.n)}
   const out=[];for(const{n,x}of l){const nm=n.split('/').pop();out.push([x.us>MAX?{name:nm,size:x.us}:new File([await x.read()],nm),n])}
   this.add(out);toast(out.length+' files extracted from ZIP')}
  catch(e){toast(e.message,1)}}
 tgt(){const ok=!!st.repo;['.sel','.zp','.na'].forEach(s=>{const b=this.f(s);if(b)b.disabled=!ok});this.f('.drop').classList.toggle('off',!ok);this.f('.drop').toggleAttribute('data-off',!ok);this.f('.hint').dataset.need=ok?'':'1';this.f('.tgt').innerHTML=st.repo?`Target: <b>${esc(st.repo)}</b>${cpy(st.repo)} @ ${esc(st.branch)} / ${esc(st.dest||'(root)')} · <a href="/repos">change</a>`:'<a href="/repos">Select a repository first</a>'}
 junkOn(){const c=this.f('.junk');return !c||c.checked}
 isJunk(p){const s=p.split('/'),b=s[s.length-1];return s.some(x=>['__MACOSX','.git','node_modules'].includes(x))||['.DS_Store','Thumbs.db','desktop.ini'].includes(b)}
 add(l){let sk=0;for(const[f,p]of l){if(this.junkOn()&&this.isJunk(p)){sk++;continue}if(this.q.some(x=>x.p===p))continue;const big=f.size>MAX;this.q.push({f,p,s:big?'fail':'wait',e:big?'Larger than 3 MB':''})}this.draw();if(sk)toast(sk+' junk files ignored')}
 prep(x){if(x.k)return;const e=(x.p.split('.').pop()||'').toLowerCase(),n=x.p.toLowerCase();
  if(['png','jpg','jpeg','gif','webp','svg','avif','bmp','ico'].includes(e)&&x.f.slice){x.k='img';x.u=URL.createObjectURL(x.f);return}
  if(x.f.slice&&x.f.size<=2e6&&(e==='md'||e==='markdown'||langOf(n)!=='t'||['txt','env','csv','log','ini','cfg','gitignore','sql'].includes(e)||!n.includes('.'))){x.k=(e==='md'||e==='markdown')?'md':'code';x.sn='';x.f.slice(0,4000).text().then(t=>{x.sn=t;if(this.el.isConnected&&!this.busy)this.draw()}).catch(()=>{});return}
  x.k='file'}
 thumb(x){const e=esc((x.p.split('.').pop()||'file').slice(0,4).toUpperCase());
  if(x.k==='img')return `<img src="${x.u}" alt="" loading="lazy">`;
  if(x.k==='md')return `<div class="thm">${x.sn?mdHtml(x.sn.slice(0,300)):''}</div><em>${e}</em>`;
  if(x.k==='code')return `<pre class="thc">${x.sn?hlCode(x.sn.split('\n').slice(0,6).map(l=>l.slice(0,28)).join('\n'),langOf(x.p)):''}</pre><em>${e}</em>`;
  return `<span class="thb">${e}</span>`}
 big(x){if(x.k==='img')return `<img src="${x.u}" alt="">`;
  if(x.k==='md')return `<div class="mdp" style="display:block">${mdHtml(x.sn)}</div>`;
  if(x.k==='code')return `<pre class="thl">${hlCode(x.sn.slice(0,3000),langOf(x.p))}</pre>`;
  return '<p class="m">No preview for this file type.</p>'}
 draw(){const L={wait:'Ready',up:'Uploading',ok:'Done',fail:'Failed',skip:'Skipped'};
  this.q.forEach(x=>this.prep(x));
  this.f('.list').innerHTML=this.q.map((x,i)=>`<div class="fi ${x.s}"><button type="button" class="th ${x.k}" data-o="${i}" aria-label="Preview">${this.thumb(x)}</button><div class="fn"><b>${esc(x.p)}</b><small>${fmt(x.f.size)} · ${x.p.includes('.')?esc(x.p.split('.').pop().toUpperCase()):'FILE'}</small>${x.e?`<small class="er">${esc(x.e)}</small>`:''}</div><span class="tag">${L[x.s]}</span><button class="x" data-i="${i}" aria-label="Remove">×</button>${x.open?`<div class="thx">${this.big(x)}</div>`:''}</div>`).join('')||'<p class="m">No files selected.</p>';
  this.f('.go').classList.toggle('ld',this.busy);this.f('.go').disabled=this.busy||!this.q.some(x=>x.s==='wait');this.f('.rt').hidden=!this.q.some(x=>x.s==='fail'&&x.f.size<=MAX);this.f('.rt').disabled=this.busy}
 prog(n,t){this.f('.bar i').style.width=(t?n/t*100:0)+'%';this.f('.sum').textContent=`${n} / ${t} processed`}
 ask(p){return new Promise(r=>{const b=this.f('.cf');b.hidden=false;this.f('.cm').textContent=p+' already exists in the repository.';const h=e=>{const c=e.target.dataset.c;if(!c)return;b.removeEventListener('click',h);b.hidden=true;if(c!=='cancel'&&this.f('.ca').checked)this.all=c;r(c)};b.addEventListener('click',h)})}
 msgFor(fl){return (this.f('.cmsg').value.trim()||S.msg||'Upload {file}').replace(/\{file\}/g,fl.length===1?fl[0].split('/').pop():fl.length+' files').replace(/\{count\}/g,fl.length).replace(/\{date\}/g,new Date().toISOString().slice(0,10)).replace(/\{repo\}/g,st.repo)}
 async run(items){if(this.busy||!items.length)return;if(!st.repo)return toast('Select a repository first',1);
  this.busy=true;this.cancel=false;this.all=null;this.f('.res').hidden=true;let n=0,last=null;const T=items.length,log=[],dp=it=>(st.dest?st.dest+'/':'')+it.p;this.prog(0,T);
  let legacy=!(this.f('.one').checked&&T>1);
  if(!legacy){
   try{const ck=await api('batch/check',{repo:st.repo,branch:st.branch,paths:items.map(dp)});
    if(ck.truncated)legacy=true;
    else{const ex=new Set(ck.exists),go=[];let src=items;
     if(ck.empty){const it=items[0],path=dp(it);it.s='up';it.e='';this.draw();
      try{const r=await api('upload',{repo:st.repo,branch:st.branch,path,content:await b64(it.f),message:this.msgFor([it.p])});it.s='ok';last=r.sha||last;log.push({n:path,s:'ok',u:r.url})}
      catch(e){it.s='fail';it.e=e.message;log.push({n:path,s:'fail',e:e.message});legacy=true}
      this.prog(++n,T);this.draw();src=items.slice(1);if(legacy)src=[]}
     for(const it of src){const path=dp(it);
      if(ex.has(path)){const c=this.all||await this.ask(path);
       if(c==='cancel'){this.cancel=true;break}
       if(c==='skip'){it.s='skip';log.push({n:path,s:'skip'});this.prog(++n,T);continue}}
      go.push(it)}
     if(!this.cancel){
      const bl=[];
      for(const it of go){it.s='up';it.e='';this.draw();
       try{const r=await api('batch/blob',{repo:st.repo,content:await b64(it.f)});bl.push({it,path:dp(it),sha:r.sha})}
       catch(e){if(/cancelled/i.test(e.message)){this.cancel=true;it.s='wait';break}it.s='fail';it.e=e.message;log.push({n:dp(it),s:'fail',e:e.message})}
       this.prog(++n,T);this.draw()}
      if(this.cancel){for(const it of items)if(it.s==='up')it.s='wait'}
      else if(bl.length){try{const r=await api('batch/commit',{repo:st.repo,branch:st.branch,message:this.msgFor(bl.map(x=>x.path)),files:bl.map(x=>({path:x.path,sha:x.sha}))});last=r.sha;
        for(const x of bl){x.it.s='ok';log.push({n:x.path,s:'ok',u:r.url})}}
       catch(e){for(const x of bl){x.it.s='fail';x.it.e=e.message;log.push({n:x.path,s:'fail',e:e.message})}}}}
     else for(const it of items)if(it.s==='up')it.s='wait'}}
   catch(e){if(e.verify||/verification/i.test(e.message)){this.busy=false;this.draw();return toast(e.message,1)}legacy=true}}
  if(legacy&&!this.cancel){
   for(const it of items.filter(x=>x.s==='wait'||x.s==='fail'||x.s==='up')){if(this.cancel)break;it.s='up';it.e='';this.draw();const path=dp(it);
    try{const body={repo:st.repo,branch:st.branch,path,content:await b64(it.f),message:this.msgFor([it.p])};let r=await api('upload',body);
     if(r.exists){const c=this.all||await this.ask(path);
      if(c==='cancel'){this.cancel=true;it.s='wait';this.draw();break}
      if(c==='skip'){it.s='skip';log.push({n:path,s:'skip'});this.prog(++n,T);this.draw();continue}
      r=await api('upload',{...body,replace:true})}
     it.s='ok';last=r.sha||last;log.push({n:path,s:'ok',u:r.url})}
    catch(e){it.s='fail';it.e=e.message;log.push({n:path,s:'fail',e:e.message})}
    this.prog(++n,T);this.draw()}}
  this.busy=false;const c=s=>log.filter(x=>x.s===s).length;
  if(log.length){sv('ghum_h',[{repo:st.repo,branch:st.branch,t:Date.now(),ok:c('ok'),fail:c('fail'),skip:c('skip'),files:log.slice(0,300)},...H()].slice(0,100))}
  this.f('.sum').textContent=`Finished: ${c('ok')} uploaded, ${c('fail')} failed, ${c('skip')} skipped${this.cancel?' (cancelled)':''}`;this.draw();toast(c('fail')?'Upload finished with errors':'Upload complete',!!c('fail'));
  if(c('ok'))this.result(log.filter(x=>x.s==='ok').map(x=>x.n),last)}
 result(paths,sha){const box=this.f('.res'),R=repos.find(r=>r.n===st.repo),pub=R&&!R.p,br=encodeURIComponent(st.branch).replace(/%2F/g,'/');
  const cb=(l,v)=>`<button class="btn cpb" data-v="${esc(v)}"><svg class="i"><use href="#cp"/></svg>${l}</button>`;
  box.innerHTML='<h4>Links</h4>'+(pub?paths.slice(0,20).map(p=>`<div class="rl"><b>${esc(p)}</b><span>${cb('Raw',`https://raw.githubusercontent.com/${st.repo}/${br}/${ep(p)}`)}${cb('CDN',`https://cdn.jsdelivr.net/gh/${st.repo}@${br}/${ep(p)}`)}</span></div>`).join('')+(paths.length>20?`<p class="m">+${paths.length-20} more files</p>`:''):'<p class="m">Private repository: raw and CDN links are not public.</p>')+(sha?'<p class="dp m"></p>':'');
  box.hidden=false;if(sha)this.deploy(sha,box.querySelector('.dp'))}
 async deploy(sha,el){const tok=this.dt=(this.dt||0)+1;el.textContent='Checking deploy status…';let none=0;
  for(let i=0;i<30&&tok===this.dt;i++){await new Promise(r=>setTimeout(r,i?4000:2500));if(!el.isConnected)return;let j;try{j=await api(`deploy?repo=${st.repo}&sha=${sha}`)}catch{return el.remove()}
   const pg=j.pages?` · <a href="${esc(j.pages)}" target="_blank" rel="noopener">Open site</a>`:'',nm=j.items&&j.items[0]?esc(j.items[0].n):'';
   if(j.state==='none'){if(++none>=3)return el.innerHTML=j.pages?`No deploy detected${pg}`:(el.remove(),'')}
   else{none=0;if(j.state==='run')el.innerHTML=`<span class="dpd run"></span>Deploying${nm?' ('+nm+')':''}…`;else{return el.innerHTML=`<span class="dpd ${j.state}"></span>${j.state==='ok'?'Deploy succeeded':'Deploy failed'}${nm?' ('+nm+')':''}${pg}`}}}
  if(el.isConnected)el.textContent='Deploy status is taking long; check GitHub.'}
}

/* code editor: line numbers, highlight, Tab, markdown preview */
const KW=new Set('async await break case catch class const continue default delete do else enum export extends false finally for from function if import in instanceof interface let new null of private public return static super switch this throw true try type typeof undefined var void while with yield def elif lambda None True False pass raise self print echo fi then done fn pub mut impl struct use mod package func go select'.split(' '));
const hesc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
const langOf=n=>{const e=(n.split('.').pop()||'').toLowerCase();return ({js:'c',mjs:'c',ts:'c',tsx:'c',jsx:'c',json:'c',css:'c',scss:'c',java:'c',go:'c',rs:'c',c:'c',cpp:'c',php:'c',py:'h',sh:'h',yml:'h',yaml:'h',toml:'h',rb:'h',html:'x',htm:'x',xml:'x',svg:'x',vue:'x',md:'m',markdown:'m'})[e]||'t'};
function hlCode(code,L){if(L==='t'||L==='m'||code.length>200000)return hesc(code)+'\n';
 const cm=L==='c'?'\\/\\/[^\\n]*|\\/\\*[\\s\\S]*?\\*\\/':L==='h'?'#[^\\n]*':'<!--[\\s\\S]*?-->';
 const re=new RegExp(`(${cm})|("(?:\\\\.|[^"\\\\\\n])*"|'(?:\\\\.|[^'\\\\\\n])*'|\`(?:\\\\.|[^\`\\\\])*\`)|(\\b\\d[\\d.]*\\b)|(\\b[A-Za-z_$][\\w$]*\\b)|(<\\/?[A-Za-z][\\w-]*)`,'g');
 let o='',i=0,m;while((m=re.exec(code))){o+=hesc(code.slice(i,m.index));const t=m[0],e=hesc(t);i=m.index+t.length;
  if(m[1])o+=`<i class="hc">${e}</i>`;else if(m[2])o+=`<i class="hs">${e}</i>`;else if(m[3])o+=`<i class="hn">${e}</i>`;else if(m[4])o+=(L!=='x'&&KW.has(t))?`<i class="hk">${e}</i>`:e;else o+=L==='x'?`<i class="hk">${e}</i>`:e}
 return o+hesc(code.slice(i))+'\n'}
function mdHtml(src){const e=hesc(src),codes=[];let s=e.replace(/```[^\n]*\n([\s\S]*?)```/g,(_,c)=>{codes.push(c);return '\u0001'+(codes.length-1)+'\u0001'});
 s=s.replace(/`([^`\n]+)`/g,'<code>$1</code>').replace(/\*\*([^*\n]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\n]+)\*/g,'$1<i>$2</i>').replace(/\[([^\]\n]+)\]\((https?:\/\/[^)\s]+)\)/g,'<a href="$2" target="_blank" rel="noopener">$1</a>');
 const out=[];let ul=false;for(const ln of s.split('\n')){let m;
  if((m=ln.match(/^(#{1,6})\s+(.*)/))){if(ul){out.push('</ul>');ul=false}out.push(`<h${m[1].length}>${m[2]}</h${m[1].length}>`)}
  else if((m=ln.match(/^\s*[-*]\s+(.*)/))){if(!ul){out.push('<ul>');ul=true}out.push(`<li>${m[1]}</li>`)}
  else{if(ul){out.push('</ul>');ul=false}out.push(ln.trim()?(ln.startsWith('\u0001')?ln:`<p>${ln}</p>`):'')}}
 if(ul)out.push('</ul>');return out.join('\n').replace(/\u0001(\d+)\u0001/g,(_,i)=>`<pre class="mdc">${codes[+i]}</pre>`)}
function codeEd(ta,nameFn){const w=document.createElement('div');w.className='ce';
 w.innerHTML='<div class="cet"><small class="m ceL"></small><button type="button" class="btn cep" hidden>Preview</button></div><div class="cebox"><div class="cg" aria-hidden="true"></div><div class="cw"><pre class="ceh" aria-hidden="true"></pre></div><div class="mdp" hidden></div></div>';
 ta.parentNode.insertBefore(w,ta);const cw=w.querySelector('.cw');cw.appendChild(ta);ta.classList.add('cta');
 const pre=w.querySelector('.ceh'),cg=w.querySelector('.cg'),mp=w.querySelector('.mdp'),bt=w.querySelector('.cep'),lb=w.querySelector('.ceL'),box=w.querySelector('.cebox');let prev=false;
 const d=Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value');
 const r=()=>{const v=d.get.call(ta),L=langOf(nameFn()||'');pre.innerHTML=hlCode(v,L);const n=v.split('\n').length;cg.textContent=Array.from({length:n},(_,i)=>i+1).join('\n');bt.hidden=L!=='m';if(L!=='m'&&prev)tp(false);lb.textContent=n+' lines';if(prev)mp.innerHTML=mdHtml(v)};
 const tp=on=>{prev=on;box.classList.toggle('pv',on);mp.hidden=!on;bt.textContent=on?'Edit':'Preview';if(on)mp.innerHTML=mdHtml(d.get.call(ta))};
 Object.defineProperty(ta,'value',{get(){return d.get.call(ta)},set(v){d.set.call(ta,v);r()}});
 ta.addEventListener('input',r);ta.addEventListener('scroll',()=>{pre.scrollTop=ta.scrollTop;pre.scrollLeft=ta.scrollLeft;cg.scrollTop=ta.scrollTop});
 ta.addEventListener('keydown',e=>{if(e.key!=='Tab')return;e.preventDefault();const v=d.get.call(ta),s=ta.selectionStart,en=ta.selectionEnd;
  if(s===en&&!e.shiftKey){ta.setRangeText('  ',s,en,'end')}
  else{const ls=v.lastIndexOf('\n',s-1)+1,blk=v.slice(ls,en),nb=e.shiftKey?blk.replace(/^( {1,2}|\t)/gm,''):blk.replace(/^/gm,'  ');ta.setRangeText(nb,ls,en,'select');ta.selectionStart=ls}
  r()});
 bt.onclick=()=>tp(!prev);ta._r=r;r();return r}

async function loadRepos(){repos=(await api('repos')).repos;if(st.repo&&!repos.find(r=>r.n===st.repo)){st.repo='';st.branch='';st.dest=''}if(st.repo&&!st.branch)st.branch=repos.find(r=>r.n===st.repo).b;saveSel()}
async function branches(){const j=await api('branches?repo='+st.repo);if(!j.branches.includes(st.branch))st.branch=j.branches[0]||st.branch;$('#br').innerHTML=j.branches.map(b=>`<option ${b===st.branch?'selected':''}>${esc(b)}</option>`).join('')}
async function tree(){$('#tr').innerHTML=skel(4);try{const j=await api(`tree?repo=${st.repo}&branch=${encodeURIComponent(st.branch)}`);st.dirs=j.dirs;st.files=j.files||[];st.tr=j.truncated}catch(e){st.dirs={};st.files=[];toast(e.message,1)}trR()}
const PIN=()=>LS('ghum_pin',[]),REC=()=>LS('ghum_rec',[]);
function rlR(){saveSel();$('#rg').hidden=!st.repo;$('#fcard').hidden=!st.repo;$('#dz').hidden=!st.repo;const q=$('#rq').value.toLowerCase(),pn=PIN(),rc=REC().filter(x=>!pn.includes(x));
 const row=r=>`<div class="rr"><button class="tn ${r.n===st.repo?'on':''}" data-n="${esc(r.n)}">${esc(r.n)}<small>${r.p?'private':'public'}</small></button><button class="pn ${pn.includes(r.n)?'on':''}" data-pin="${esc(r.n)}" aria-label="Pin" title="Pin">${pn.includes(r.n)?'★':'☆'}</button></div>`,by=n=>repos.find(r=>r.n===n),g=(t,l)=>l.length?`<h4 class="gh">${t}</h4>`+l.map(row).join(''):'';
 let h;if(q)h=repos.filter(r=>r.n.toLowerCase().includes(q)).slice(0,100).map(row).join('');
 else{const P=pn.map(by).filter(Boolean),R=rc.map(by).filter(Boolean).slice(0,5),skip=new Set([...P,...R].map(r=>r.n));h=g('Pinned',P)+g('Recent',R)+((P.length||R.length)?'<h4 class="gh">All repositories</h4>':'')+repos.filter(r=>!skip.has(r.n)).slice(0,100).map(row).join('')}
 $('#rl').innerHTML=h||'<p class="m">No repositories found.</p>'}
st.open=st.open||new Set();
function trR(){saveSel();st.open=st.open||new Set();const d=st.dirs||{},tq=$('#tq').value.trim().toLowerCase(),all=Object.keys(d).sort((a,b)=>a.replace(/\//g,'\0')<b.replace(/\//g,'\0')?-1:1),
 par=k=>{const s=k.split('/');s.pop();const o=[];for(let i=1;i<=s.length;i++)o.push(s.slice(0,i).join('/'));return o},
 ks=tq?all.filter(k=>k.toLowerCase().includes(tq)):all.filter(k=>par(k).every(p=>st.open.has(p)));
 $('#tr').innerHTML=st.repo?(tq?'':`<div class="tw"><span class="tc"></span><button class="tn ${st.dest===''?'on':''}" data-p="">/ (root)</button></div>`)+ks.map(k=>{const kids=!tq&&all.some(x=>x.startsWith(k+'/')),op=st.open.has(k);return `<div class="tw" style="padding-left:${tq?0:(k.split('/').length-1)*16}px">${kids?`<button class="tc" data-t="${esc(k)}" aria-label="Expand">${op?'▾':'▸'}</button>`:'<span class="tc"></span>'}<button class="tn ${st.dest===k?'on':''}" data-p="${esc(k)}"><svg class="i"><use href="#fd"/></svg>${esc(tq?k:k.split('/').pop())}<small>${d[k]} files</small></button></div>`}).join('')+(tq&&!ks.length?'<p class="m">No matching folders.</p>':''):'<p class="m">Pick a repository first.</p>';
 $('#tn2').textContent=st.tr?'Large repository: folder list is partial. You can type a path below.':'';
 $('#dest').innerHTML=st.repo?`Upload target: <b>${esc(st.repo)}</b>${cpy(st.repo)} @ ${esc(st.branch)} / ${esc(st.dest||'(root)')}`:''}
async function pick(n,o={}){const r=repos.find(x=>x.n===n);sv('ghum_rec',[n,...REC().filter(x=>x!==n)].slice(0,8));st.repo=n;st.branch=o.b||r.b;st.dest=o.d||'';st.dirs=null;st.files=[];$('#tq').value='';$('#fq').value='';rlR();dzR();$('#ed').hidden=true;try{await branches();await tree();br2(o.bp||'')}catch(e){toast(e.message,1)}}
async function rp(){rlR();dzR();if(st.repo&&!st.dirs){try{await branches();await tree();br2('')}catch(e){toast(e.message,1)}}else{trR();br2(st.bp||'')}}
function ov(){const h=H(),ok=h.reduce((a,x)=>a+x.ok,0),fl=h.reduce((a,x)=>a+x.fail,0),sc=h.filter(x=>!x.fail&&x.ok).length,l=h[0];
 const c=(t,v,s='')=>`<div class="card"><small class="m">${t}</small><div class="big">${esc(v)}</div><small class="m">${esc(s)}</small></div>`;
 $('#ovS').innerHTML=c('GitHub',me.connected?'connected':'not connected',me.connected?'@'+me.login:'')+c('Repository',st.repo||'none selected',st.repo?st.branch+(st.dest?' / '+st.dest:''):'')+c('Files uploaded',ok)+c('Successful uploads',sc)+c('Failed uploads',fl);
 $('#ovL').innerHTML=l?`<b>${esc(l.repo)}</b> · ${l.ok} ok, ${l.fail} failed<br><small class="m">${new Date(l.t).toLocaleString()}</small>`:'<span class="m">No uploads yet.</span>'}
function hs(){const h=H();$('#hsB').innerHTML=h.length?h.map(x=>{const lu=(x.files.find(f=>f.u)||{}).u,s=!x.fail?'Success':x.ok?'Partial':'Failed';
 return `<div class="card"><div class="row"><span><b>${esc(x.repo)}</b>${cpy(x.repo)}</span><span class="tag ${x.fail?'fail':'ok'}">${s}</span></div><small class="m">${esc(x.branch)} · ${new Date(x.t).toLocaleString()} · ${x.ok+x.fail+x.skip} files (${x.ok} ok, ${x.fail} failed, ${x.skip} skipped)</small>${lu?`<p style="margin-top:10px"><a class="btn" target="_blank" rel="noopener" href="${esc(lu)}">View commit on GitHub</a>${cpy(lu)}</p>`:''}<details><summary>Files</summary>${x.files.map(f=>`<div class="fi ${f.s}"><div class="fn"><b>${esc(f.n)}</b>${f.e?`<small class="er">${esc(f.e)}</small>`:''}</div>${f.u?`<a class="tag" target="_blank" rel="noopener" href="${esc(f.u)}">commit</a>`:`<span class="tag">${f.s}</span>`}</div>`).join('')}</details></div>`}).join(''):'<p class="m">No upload history yet.</p>'}
function cn0(){$('#cnB').innerHTML=me.connected?`<div class="row l" style="gap:12px">${me.avatar?`<img class="av" src="${esc(me.avatar)}" alt="">`:''}<div><b>@${esc(me.login)}</b><br><small class="m">connected</small></div></div><div class="row l" style="margin-top:14px"><a class="btn pri" href="/overview">go to dashboard</a><button class="btn" id="dc">disconnect</button></div>`
 :(me.oauth?`<a class="btn pri" style="width:100%" href="/api/auth/login"><svg class="i"><use href="#gh"/></svg>continue with github account</a><p class="m" style="margin:12px 0 4px;font-size:13px">you sign in on github, then come back here automatically.</p><details><summary class="m">use a personal access token instead</summary>`:`<p class="m" style="margin-bottom:10px">account login is not set up yet. use a personal access token (permissions: repo, delete_repo).</p><div>`)+TOK+`<input id="pat" type="password" autocomplete="off" placeholder="ghp_… / github_pat_…"><button class="btn" id="pb">connect with token</button></${me.oauth?'details':'div'}>`;
 const d=$('#dc');if(d)d.onclick=out;const p=$('#pb');if(p)p.onclick=()=>withBtn(p,async()=>{const t=$('#pat').value;try{await api('auth/pat',{token:t});$('#pat').value='';await init2();go('overview')}catch(e){toast(e.message,1)}})}
const gb=()=>me.google||me.guser?`<div class="sep" style="margin:16px 0"></div>${me.guser?`<div class="row l" style="gap:10px"><img class="av" style="width:34px;height:34px" src="${esc(me.guser.pic)}" alt="" referrerpolicy="no-referrer"><span><b>${esc(me.guser.name)}</b><br><small class="m">signed in with google</small></span><button class="btn" id="gx">sign out</button></div>`:`<a class="btn" style="width:100%" href="/api/auth/google">continue with google</a><p class="m" style="font-size:13px;margin-top:8px">google sign-in is for your profile only. to upload files you still connect github.</p>`}`:'';
function cn(){cn0();$('#cnB').insertAdjacentHTML('beforeend',gb());const x=$('#gx');if(x)x.onclick=async()=>{try{await api('auth/logout',{google:true});await init2();cn()}catch(e){toast(e.message,1)}}}
async function out(){try{await api('auth/logout',{})}catch{}me={connected:false,oauth:me.oauth};repos=[];st={repo:'',branch:'',dest:'',dirs:null};S.repo='';sv('ghum_s',S);saveSel();who();go('connect')}
function se(){$('#sTh').value=S.theme;$('#sMs').value=S.msg;$('#sRp').innerHTML='<option value="">none</option>'+repos.map(r=>`<option ${r.n===S.repo?'selected':''}>${esc(r.n)}</option>`).join('');$('#sCn').textContent=me.connected?'Connected as @'+me.login:'Not connected';$('#sOut').hidden=!me.connected;$('#sLg').value=I18N.lang();$('#sPfw').hidden=!me.rate;$('#sPf').value=me.hidden?'0':'1'}
function up(v){if(!U[v])U[v]=new Up($('#u-'+v),v);else{U[v].tgt()}}
const V={overview:ov,repos:rp,history:hs,settings:se,connect:cn,files:()=>up('files'),folder:()=>up('folder')};
var cur=null;const RV=['repos','files','folder'];
function sync(push){if(!cur)return;let p='/'+cur,q='';if(RV.includes(cur)&&st.repo){p+='/'+st.repo;const x=cur==='repos'?st.bp:st.dest;if(x)p+='/'+x.split('/').map(encodeURIComponent).join('/');const r=repos.find(r=>r.n===st.repo);if(r&&st.branch&&st.branch!==r.b)q='?b='+encodeURIComponent(st.branch)}
 if(location.pathname+location.search!==p+q)history[push?'pushState':'replaceState'](null,'',p+q)}
function route(){const parts=location.pathname.split('/').filter(Boolean).map(x=>{try{return decodeURIComponent(x)}catch{return x}});let v=parts[0]||'';if(!V[v])v=location.hash.slice(1);if(!V[v])v='overview';if(!me.connected&&v!=='settings')v='connect';
 const rp=RV.includes(v)&&parts[0]===v&&parts.length>=3?parts[1]+'/'+parts[2]:'',ex=parts.slice(3).join('/'),qb=new URLSearchParams(location.search).get('b')||'';cur=v;
 if(rp&&me.connected&&repos.some(r=>r.n===rp)){if(st.repo!==rp)pick(rp,{b:qb,d:v==='repos'?'':ex,bp:v==='repos'?ex:''});else if(ex){if(v==='repos'){if((st.bp||'')!==ex)br2(ex)}else st.dest=ex}}
 sync();
 document.title=({overview:'overview',files:'upload files',folder:'upload folder',repos:'repositories'+(st.repo&&v==='repos'?' · '+st.repo:''),history:'upload history',settings:'settings',connect:'connect'}[v]||'')+' · github upload manager';
 $$('.view').forEach(e=>e.hidden=e.id!=='v-'+v);$$('#sb>a').forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='/'+v));document.body.classList.remove('open');V[v]();scrollTo(0,0)}
const who=()=>$('#who').textContent=me.connected?'@'+me.login:'not connected';
async function init2(){try{me=await api('me')}catch(e){if(/^Error 5\d\d$/.test(e.message)){location.replace('/500.html');return}throw e}who();if(me.connected)await loadRepos()}
$('#mb').onclick=()=>document.body.classList.toggle('open');$('#ov').onclick=()=>document.body.classList.remove('open');
$('#rq').oninput=rlR;$('#rl').onclick=e=>{const p=e.target.closest('.pn');if(p){const n=p.dataset.pin,l=PIN(),i=l.indexOf(n);i<0?l.unshift(n):l.splice(i,1);sv('ghum_pin',l);return rlR()}const b=e.target.closest('.tn');if(b){pick(b.dataset.n);sync(true)}};
$('#br').onchange=e=>{st.branch=e.target.value;st.dest='';tree();br2('')};
$('#tr').onclick=e=>{const t=e.target.closest('[data-t]');if(t){const k=t.dataset.t;st.open.has(k)?st.open.delete(k):st.open.add(k);return trR()}const b=e.target.closest('.tn');if(b){st.dest=b.dataset.p;trR()}};
$('#ndb').onclick=()=>{const v=$('#nd').value.trim().replace(/^\/+|\/+$/g,'');if(v.split('/').some(x=>x==='..'))return toast('Invalid path',1);st.dest=v;$('#nd').value='';trR()};
$('#hc').onclick=()=>{if(confirm(I18N.t('Clear all upload history?'))){sv('ghum_h',[]);hs()}};
$('#sSv').onclick=()=>{S.theme=$('#sTh').value;S.msg=$('#sMs').value.trim()||'Upload {file}';S.repo=$('#sRp').value;sv('ghum_s',S);applyTheme();dispatchEvent(new CustomEvent('ghum-theme',{detail:S.theme}));
 if(S.repo){const r=repos.find(x=>x.n===S.repo);if(r&&st.repo!==S.repo){st={repo:r.n,branch:r.b,dest:'',dirs:null}}}toast('Settings saved')};
$('#sOut').onclick=out;
async function br2(p=''){if(!st.repo)return;st.bp=p;sync();$('#fq').value='';const c=$('#fb');c.innerHTML=skel(5);
 try{const j=await api(`contents?repo=${st.repo}&branch=${encodeURIComponent(st.branch)}&path=${encodeURIComponent(p)}`),ps=p?p.split('/'):[];
  $('#bc').innerHTML=`<button class="tag" data-p="">${esc(st.repo.split('/')[1])}</button>`+ps.map((x,i)=>`/ <button class="tag" data-p="${esc(ps.slice(0,i+1).join('/'))}">${esc(x)}</button>`).join('');
  c.innerHTML=j.items.map(x=>x.type==='dir'?`<button class="tn" data-p="${esc(x.path)}"><svg class="i"><use href="#fd"/></svg>${esc(x.name)}</button>`:`<div class="fi"><div class="fn"><b>${esc(x.name)}</b><small>${fmt(x.size)}</small></div><a class="tag" target="_blank" rel="noopener" href="${esc(x.url)}">open</a>${cpy(x.path)}<div class="acts"><button class="tag" data-e="${esc(x.path)}">edit</button><button class="tag dg" data-d="${esc(x.path)}">delete</button></div></div>`).join('')||'<p class="m">Empty folder.</p>'}
 catch(e){c.innerHTML=`<p class="m">${esc(e.message)}</p>`}}
const ghu=p=>`https://github.com/${st.repo}/blob/${encodeURIComponent(st.branch)}/${p.split('/').map(encodeURIComponent).join('/')}`;
function fsr(){const q=$('#fq').value.trim().toLowerCase();if(!q)return br2(st.bp||'');
 const ds=Object.keys(st.dirs||{}).filter(k=>k.toLowerCase().includes(q)).sort().slice(0,50),fs=(st.files||[]).filter(k=>k.toLowerCase().includes(q)).slice(0,100);
 $('#bc').innerHTML='<small class="m">search results</small>';
 $('#fb').innerHTML=ds.map(k=>`<button class="tn" data-p="${esc(k)}"><svg class="i"><use href="#fd"/></svg>${esc(k)}</button>`).join('')+fs.map(k=>`<div class="fi"><div class="fn"><b>${esc(k.split('/').pop())}</b><small>${esc(k.includes('/')?k.slice(0,k.lastIndexOf('/')):'(root)')}</small></div><a class="tag" target="_blank" rel="noopener" href="${esc(ghu(k))}">open</a>${cpy(k)}<div class="acts"><button class="tag" data-e="${esc(k)}">edit</button><button class="tag dg" data-d="${esc(k)}">delete</button></div></div>`).join('')||'<p class="m">No matches.</p>'}
$('#fq').oninput=fsr;$('#tq').oninput=trR;
const bclick=e=>{const d=e.target.closest('[data-d]'),ed=e.target.closest('[data-e]');if(d)return delFile(d.dataset.d);if(ed)return editFile(ed.dataset.e);const b=e.target.closest('[data-p]');if(b)br2(b.dataset.p)};$('#fb').onclick=bclick;$('#bc').onclick=bclick;
$('#bu').onclick=()=>{if(!st.repo)return toast('Pick a repository first',1);st.dest=st.bp||'';trR();toast('Upload target: '+(st.dest||'root'))};
$('#cr').onclick=()=>withBtn($('#cr'),async()=>{const name=$('#cn').value.trim();if(!name)return toast('Enter a repository name',1);
 try{const r=await api('repo/create',{name,desc:$('#cd').value.trim(),priv:$('#cp').value==='1',readme:$('#cm').value==='1'});
  $('#cn').value='';$('#cd').value='';repos.unshift(r);if($('#cm').value==='1')await new Promise(k=>setTimeout(k,1500));await pick(r.n);toast('Repository created')}catch(e){toast(e.message,1)}});
document.addEventListener('click',async e=>{const b=e.target.closest('.cpb');if(!b)return;e.preventDefault();const v=b.dataset.v;try{await navigator.clipboard.writeText(v)}catch{const t=document.createElement('textarea');t.value=v;document.body.appendChild(t);t.select();document.execCommand('copy');t.remove()}toast('Copied')});
const nox=e=>{if(!(e.target.closest&&e.target.closest('input,textarea')))e.preventDefault()};
['contextmenu','copy','cut','dragstart','selectstart'].forEach(k=>document.addEventListener(k,nox));
['gesturestart','gesturechange','dblclick'].forEach(k=>document.addEventListener(k,e=>e.preventDefault()));
addEventListener('wheel',e=>{if(e.ctrlKey)e.preventDefault()},{passive:false});
addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&'+-=0cxaus'.includes(e.key.toLowerCase())&&!(e.target.closest&&e.target.closest('input,textarea')))e.preventDefault()});
function dzR(){$('#dzt').innerHTML=st.repo?`this permanently deletes <b>${esc(st.repo)}</b> from github and cannot be undone. type its name (or owner/name) to confirm.`:'pick a repository first.';$('#dn').value='';$('#dd').disabled=true;rcOff()}
const okDel=()=>{const v=$('#dn').value.trim().toLowerCase(),r=(st.repo||'').toLowerCase();return !!st.repo&&(v===r||v===r.split('/')[1])};
$('#dn').oninput=()=>{$('#dd').disabled=!okDel()};
let rcW=null,rcT='';
const rcLoad=()=>new Promise(ok=>{if(window.grecaptcha&&grecaptcha.render)return ok();const s=document.createElement('script');s.src='https://www.google.com/recaptcha/api.js?render=explicit';s.onload=()=>grecaptcha.ready(ok);s.onerror=()=>ok();document.head.appendChild(s)});
const rcOff=()=>{rcT='';$('#rc').hidden=true;if(rcW!==null&&window.grecaptcha)try{grecaptcha.reset(rcW)}catch{}};
$('#dd').onclick=async()=>{const n=st.repo;if(!n||!okDel())return;
 if(me.rck&&!rcT){$('#rc').hidden=false;await rcLoad();if(!window.grecaptcha||!grecaptcha.render){$('#rc').hidden=true;return toast('Could not load reCAPTCHA',1)}
  if(rcW===null)rcW=grecaptcha.render('rc',{sitekey:me.rck,theme:thm(),callback:t=>{rcT=t;$('#dd').click()},'expired-callback':()=>{rcT=''}});
  return toast('Complete the reCAPTCHA to continue')}
 withBtn($('#dd'),async()=>{try{await api('repo/delete',{repo:n,confirm:n,captcha:rcT});repos=repos.filter(r=>r.n!==n);if(S.repo===n){S.repo='';sv('ghum_s',S)}st={repo:'',branch:'',dest:'',dirs:null,bp:''};rlR();trR();$('#br').innerHTML='';$('#bc').innerHTML='';$('#fb').innerHTML='<p class="m">pick a repository first.</p>';dzR();toast('repository deleted')}catch(e){toast(e.message,1);$('#dzt').insertAdjacentHTML('beforeend','<br><span class="er">'+esc(e.message)+'</span>')}finally{rcOff()}})};
let ef=null;
async function delFile(p){if(!confirm(I18N.t(`delete ${p} from ${st.repo}?\nthis creates a commit and cannot be undone from here.`)))return;try{await api('file/delete',{repo:st.repo,branch:st.branch,path:p,message:'delete '+p.split('/').pop()+' via github upload manager'});toast('file deleted');br2(st.bp||'');tree()}catch(e){toast(e.message,1)}}
async function editFile(p){try{const j=await api(`file/get?repo=${st.repo}&branch=${encodeURIComponent(st.branch)}&path=${encodeURIComponent(p)}`);ef=p;$('#ed').hidden=false;$('#edt').innerHTML='editing <b>'+esc(p)+'</b>';$('#edx').value=j.text;$('#edm').value='update '+p.split('/').pop()+' via github upload manager';$('#ed').scrollIntoView({behavior:'smooth'})}catch(e){toast(e.message,1)}}
$('#eds').onclick=()=>withBtn($('#eds'),async()=>{if(!ef)return;try{await api('upload',{repo:st.repo,branch:st.branch,path:ef,content:btoa(unescape(encodeURIComponent($('#edx').value))),message:$('#edm').value.trim()||'update '+ef,replace:true});toast('saved and committed');$('#ed').hidden=true;ef=null;br2(st.bp||'')}catch(e){toast(e.message,1)}});
$('#edc').onclick=()=>{$('#ed').hidden=true;ef=null};
codeEd($('#edx'),()=>ef||'');
$('#sPf').onchange=async()=>{try{await api('profile/visibility',{show:$('#sPf').value==='1'});me.hidden=$('#sPf').value==='0';toast('saved')}catch(e){toast(e.message,1)}};
$('#sLg').onchange=e=>I18N.set(e.target.value);
addEventListener('ghum-theme',e=>{S.theme=e.detail;if($('#sTh'))$('#sTh').value=S.theme;applyTheme()});addEventListener('ghum-lang',()=>{if($('#sLg'))$('#sLg').value=I18N.lang()});
const go=v=>{history.pushState(null,'','/'+v);route()};
document.addEventListener('click',e=>{const a=e.target.closest('a[href^="/"]');if(!a)return;const v=a.getAttribute('href').slice(1);if(V[v]){e.preventDefault();go(v)}});
addEventListener('popstate',route);addEventListener('hashchange',route);

(async()=>{applyTheme();mq.addEventListener&&mq.addEventListener('change',()=>{if(S.theme==='auto')applyTheme()});if(new URLSearchParams(location.search).get('err'))toast('GitHub login failed',1);
 try{await init2()}catch(e){me={connected:false};toast(e.message,1)}route();$('#splash').classList.add('off')})();
