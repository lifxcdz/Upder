const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
fetch('/api/profiles').then(r=>r.json()).then(d=>{const it=d.items||[];if(!it.length)return;const sl=document.getElementById('sl');
sl.innerHTML=it.map(x=>`<a class="pc"${x.u?` href="${esc(x.u)}" target="_blank" rel="noopener"`:''}><img src="${esc(x.a)}" alt="" referrerpolicy="no-referrer"><b>${esc(x.n)}</b><small>${esc(x.p)}</small></a>`).join('');
sl.classList.toggle('few',it.length<=4);document.getElementById('pf').hidden=false}).catch(()=>{});
