const $=id=>document.getElementById(id)
const paths={
theme:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
now:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 7v5l3 2',
wand:'M10 4Q11 12 19 13Q11 14 10 22Q9 14 1 13Q9 12 10 4M19 1v6M16 4h6',
photo:'M5 3h14q2 0 2 2v14q0 2-2 2H5q-2 0-2-2V5q0-2 2-2M3 17l5-5 5 5 3-3 5 5M17 8a2 2 0 1 0-4 0 2 2 0 1 0 4 0',
single:'M12 3a9 9 0 1 0 0 18 9 9 0 1 0 0-18M12 8v4l3 2',
range:'M3 5v14M21 5v14M3 12h18M8 9v6m8-6v6',
all:'M10 8h9q2 0 2 2v9q0 2-2 2h-9q-2 0-2-2v-9q0-2 2-2M15 5V4q0-2-2-2H5Q3 2 3 4v9q0 2 2 2',
date:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2M7 3v4m10-4v4M3 10h18',
down:'M6 9l6 6 6-6',
safe:'M5 10h14v11H5zM8 10V7a4 4 0 1 1 8 0v3',
dst:'M12 2l8 3v6q0 7-8 11-8-4-8-11V5zM8 12l3 3 5-6'}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>'
for(let k in paths)if($(k))$(k).insertAdjacentHTML('afterbegin',icon(k))
let ts=[],source=0,timeout
function toast(s){$('toast').textContent=s;clearTimeout(timeout);timeout=setTimeout(()=>$('toast').textContent='',2200)}
function message(s=''){$('message').textContent=s}
const today=()=>Math.floor(Date.now()/60000)*60000
function tick(){let w=wall(today(),0);$('live').textContent=clock(w)+' '+period(w)+' MYT'}
tick();setInterval(tick,5000)
function theme(light){document.documentElement.classList.toggle('light',light);try{localStorage.theme=light?'light':'dark'}catch{}}
try{theme(localStorage.theme==='light')}catch{}
$('theme').onclick=()=>theme(!document.documentElement.classList.contains('light'))
const dateFmt=new Intl.DateTimeFormat('en-GB',{weekday:'short',day:'numeric',month:'short',year:'numeric',timeZone:'UTC'})
const stamp=(t,i)=>{let w=wall(t,i);return dateFmt.format(w)+' '+clock(w)+' '+period(w)+' '+abbr(t,i)}
function line(i){return names[i]+': '+ts.map(t=>stamp(t,i)).join(' – ')}
async function copy(i){
 const s=i==null?names.map((_,j)=>line(j)).join('\n'):line(i)
 try{await navigator.clipboard.writeText(s);toast(i==null?'All zones copied':names[i]+' copied')}
 catch{window.prompt('Copy converted time',s)}
}
$('all').onclick=()=>copy()
// Keep a fixed reference while dragging. Manual edits set a new reference.
$('cards').insertAdjacentHTML('beforebegin', `
<style>
#scrub{display:grid;grid-template-columns:40px 1fr 40px;align-items:center;gap:0 10px;margin:0 0 12px;color:var(--dim);font-size:.82rem}
#scrub button{border:1px solid var(--line);background:var(--panel);font-size:.86rem}
#scrub button:hover{background:var(--hover)}
#scrub button:disabled{opacity:.45}
#scrub .scale{grid-column:2;display:flex;justify-content:space-between;align-items:center;font-variant-numeric:tabular-nums}
#scrub #resetShift{border:none;color:var(--accent);background:none;min-height:30px;font-size:.82rem}
#shift{width:100%;margin:0;height:40px;cursor:grab;accent-color:var(--accent);touch-action:pan-y;background:linear-gradient(var(--dim),var(--dim)) center/1px 24px no-repeat}
#shift:active{cursor:grabbing}
.toolbar{margin-bottom:8px}
</style>
<div id="scrub">
  <div class="scale"><span>−12h</span><button id="resetShift" title="Restore the original time">Shift time</button><span>+12h</span></div>
  <button id="earlier" aria-label="One minute earlier">−1m</button>
  <input id="shift" type="range" min="-720" max="720" step="1" value="0" aria-label="Shift all times in minutes">
  <button id="later" aria-label="One minute later">+1m</button>
</div>`)
const slider=$('shift')
let reference=[],paint=0
function showShift(n){
 const amount=Math.floor(Math.abs(n)/60)+'h '+pad(Math.abs(n)%60)+'m'
 $('resetShift').textContent=n?(n<0?'−':'+')+amount+' · Reset':'Shift time'
 slider.setAttribute('aria-valuetext',n?amount+(n<0?' earlier':' later'):'Original time')
 $('earlier').disabled=n===-720
 $('later').disabled=n===720
}
function moveShift(n){
 slider.value=n
 n=Number(slider.value)
 ts=reference.map(t=>t+n*60000)
 showShift(n)
 message()
 $('query').value=''
 if(!paint)paint=requestAnimationFrame(()=>{paint=0;render(null,true)})
}
slider.oninput=()=>moveShift(slider.value)
$('earlier').onclick=()=>moveShift(+slider.value-1)
$('later').onclick=()=>moveShift(+slider.value+1)
$('resetShift').onclick=()=>moveShift(0)
function render(keep,shifting=false){
 if(!shifting){
   cancelAnimationFrame(paint)
   paint=0
   reference=ts.slice()
   slider.value=0
   showShift(0)
 }
 $('single').setAttribute('aria-pressed',ts.length===1)
 $('range').setAttribute('aria-pressed',ts.length===2)
 const html=names.map((name,i)=>{
 const n=offset(ts[0],i),color=['#c4a4ff','#ffab84','#8eb9ff','#71ded6'][i]
 return `<article style="--tint:${color}"><div class="art" style="background-image:url(${i}.svg)"></div><div class="place"><h2>${name}</h2><div class="meta"><strong>${abbr(ts[0],i)}</strong><span>UTC${n<0?'−':'+'}${pad(Math.abs(n))}:00</span></div></div><div class="times">${ts.map((t,k)=>{
 const w=wall(t,i),delta=Math.floor(w/day)-Math.floor(wall(ts[0],source)/day),label=name+(ts.length===2?k?' end':' start':''),other=[t-hour,t+hour].find(x=>wall(x,i)===w)
 return `<div class="edit" data-zone="${i}" data-k="${k}"><label class="date">${ts.length===2?'<span class="kind">'+(k?'End':'Start')+'</span>':icon('date')}${dateFmt.format(w)}<input aria-label="${label} date" type="date" value="${iso(w)}" min="1970-01-01" max="2099-12-31"><span class="tag">${delta?(delta>0?'+':'')+delta+' day'+(Math.abs(delta)>1?'s':''):''}${k&&offset(t,i)!==n?' '+abbr(t,i):''}</span></label><input class="time" aria-label="${label} time" value="${clock(w)}" maxlength="8" autocomplete="off"><div class="ap"><select aria-label="${label} AM or PM"><option>AM</option><option ${period(w)==='PM'?'selected':''}>PM</option></select>${icon('down')}</div></div>${other?`<button class="fold" data-k="${k}" data-zone="${i}" data-t="${other}">${k?'End':ts.length===2?'Start':'Repeated hour'} · ${abbr(t,i)} · Use ${abbr(other,i)}</button>`:''}`
 }).join('')}</div><button class="copy" data-zone="${i}" aria-label="Copy ${name}">${icon('all')}</button></article>`
 }).join('')
 if(!keep){$('cards').innerHTML=html;return}
 const tmp=document.createElement('div');tmp.innerHTML=html
 const active=keep.closest('article')
 Array.from(tmp.children).forEach((card,j)=>{
 const prev=$('cards').children[j]
 if(prev!==active)prev.replaceWith(card)
 else{
 prev.querySelector('.meta').innerHTML=card.querySelector('.meta').innerHTML
 card.querySelectorAll('.edit').forEach((r,k)=>{
 const old=prev.querySelectorAll('.edit')[k]
 if(!old.contains(keep))old.replaceWith(r)
 else old.querySelector('.date').innerHTML=r.querySelector('.date').innerHTML
 })
 }
 })
}
function apply(i,k,t,keep){
 const next=ts.slice()
 if(k===0&&ts.length===2)next[1]+=t-ts[0]
 if(k===1&&t<=ts[0])throw Error('End must follow start. Check the end date.')
 next[k]=t;ts=next;source=i;message();$('query').value='';render(keep)
}
function edit(el,live=false){
 const row=el.closest('.edit'),i=+row.dataset.zone,k=+row.dataset.k,old=ts[k]
 const d=row.querySelector('[type=date]').value
 const m=row.querySelector('.time').value.trim().toUpperCase().match(/^([0-9:]+)\s*(AM|PM)?$/)
 if(!m||!d)throw Error('Enter a date and a time such as 3:45 PM.')
 const ap=m[2]||row.querySelector('select').value
 let w=Date.parse(d)+minutes(m[1],ap)*60000
 if(k&&el.type!=='date'){
 const a=wall(ts[0],i)
 if(iso(w)===iso(a)&&w<=a&&resolve(w,i,abbr(old,i))<=ts[0])w+=day
 }
 apply(i,k,resolve(w,i,abbr(old,i)),live?el:null)
}
$('cards').onfocusin=e=>{if(e.target.matches('.time'))e.target.select()}
$('cards').onkeydown=e=>{if(e.target.matches('.time')){if(e.key==='Enter')e.target.blur();if(e.key==='Escape')render()}}
$('cards').oninput=e=>{
 const el=e.target
 if(el.matches('.time')&&/^\d{1,2}:\d{2}$/.test(el.value))try{edit(el,true)}catch{}
}
$('cards').onchange=e=>{try{edit(e.target)}catch(err){message(err.message);render()}}
$('cards').onclick=e=>{
 const b=e.target.closest('button')
 if(b){if(b.matches('.copy'))copy(+b.dataset.zone);else try{apply(+b.dataset.zone,+b.dataset.k,+b.dataset.t)}catch(err){message(err.message)}}
 if(e.target.type==='date')try{e.target.showPicker()}catch{}
}
$('single').onclick=()=>{ts.length=1;message();$('query').value='';render()}
$('range').onclick=()=>{if(ts.length===1)ts.push(ts[0]+hour);message();render()}
$('now').onclick=()=>{ts=ts.length===2?[today(),today()+hour]:[today()];source=0;message();$('query').value='';render()}
document.querySelector('form').onsubmit=e=>{
 e.preventDefault()
 try{const x=parse($('query').value);ts=x.ts;source=x.i;render()
 message(['PST','PDT','GMT','BST'].includes(x.zone)&&abbr(ts[0],source)!==x.zone?'Using '+abbr(ts[0],source)+' for '+names[source]+' on this date.':'')}
 catch(err){message(err.message)}
}
$('now').click()
$('photo').onclick=()=>$('file').click()
async function readImage(file){
 if(!file)return
 $('photo').disabled=true;message('Reading screenshot on this device…')
 let worker
 try{
 if(!window.Tesseract)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='tesseract.min.js';s.onload=ok;s.onerror=no;document.head.append(s)})
 const path=new URL('./',location.href).href
 worker=await Tesseract.createWorker('eng',1,{workerPath:path+'worker.min.js',workerBlobURL:false,corePath:path+'tesseract-core-lstm.wasm.js',langPath:path.slice(0,-1),gzip:false,cacheMethod:'none',errorHandler:()=>{}})
 await worker.setParameters({tessedit_pageseg_mode:'11'})
 const {data}=await worker.recognize(file)
 const lines=data.text.split(/\n+/).filter(l=>/\d{1,2}(:\d\d|\s*[ap]m)/i.test(l))
 if(!lines.length)throw Error()
 $('query').value=lines[0].trim();message('Review the first detected time and its zone, then select Convert.');$('query').focus()
 }catch{message('Could not read a timestamp. Try a tighter crop or paste the text.')}
 finally{worker?.terminate();$('photo').disabled=false;$('file').value=''}
}
$('file').onchange=e=>readImage(e.target.files[0])
document.addEventListener('paste',e=>{const f=e.clipboardData.files[0];if(f?.type.startsWith('image/')){e.preventDefault();readImage(f)}})

