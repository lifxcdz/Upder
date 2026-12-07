(()=>{const ids=["s1","s2","s3"],keys=["uploads","logins","usage"],cur=[0,0,0],el=document.getElementById("live"),fmt=n=>n.toLocaleString("id-ID");
function anim(i,to){const e=document.getElementById(ids[i]),from=cur[i],t0=performance.now();cur[i]=to;if(from===to){e.textContent=fmt(to);return}const f=t=>{const k=Math.min(1,(t-t0)/700);e.textContent=fmt(Math.round(from+(to-from)*k));if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f)}
async function tick(){if(document.hidden)return;try{const d=await(await fetch("/api/stats",{cache:"no-store"})).json();if(!d.on)return;el.hidden=false;keys.forEach((k,i)=>anim(i,d[k]||0))}catch{}}
tick();setInterval(tick,10000);document.addEventListener("visibilitychange",tick)})();
