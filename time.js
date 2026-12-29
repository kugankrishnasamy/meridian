const names=['Malaysia','Pacific','London','UTC'],zones=['Asia/Kuala_Lumpur','America/Los_Angeles','Europe/London','UTC']
const hour=3600000,day=24*hour,pad=n=>String(n).padStart(2,'0')
const formats=zones.map(timeZone=>new Intl.DateTimeFormat('en-GB',{timeZone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}))
function wall(t,i){
 const p=Object.fromEntries(formats[i].formatToParts(t).map(x=>[x.type,x.value]))
 return Date.UTC(+p.year,p.month-1,+p.day,+p.hour,+p.minute)
}
const offset=(t,i)=>(wall(t,i)-t)/hour
const abbr=(t,i)=>['MYT',offset(t,i)===-7?'PDT':'PST',offset(t,i)===1?'BST':'GMT','UTC'][i]
const iso=w=>new Date(w).toISOString().slice(0,10)
const clock=w=> (new Date(w).getUTCHours()%12||12)+':'+pad(new Date(w).getUTCMinutes())
const period=w=>new Date(w).getUTCHours()<12?'AM':'PM'
function resolve(w,i,hint){
 const options=[...new Set([-day,0,day].map(d=>w-offset(w+d,i)*hour))].filter(t=>wall(t,i)===w).sort((a,b)=>a-b)
 if(!options.length)throw Error('That time is skipped when clocks move forward in '+names[i]+'. Choose another time.')
 return options.find(t=>abbr(t,i)===hint)??options[0]
}
function minutes(s,ap){
 const m=s.trim().match(/^(\d{1,2})(?::?(\d\d))?$/)
 if(!m||+m[1]>23||+m[2]>59||ap&&(+m[1]<1||+m[1]>12))throw Error('Enter a valid time, such as 3:45 PM.')
 return (+m[1]%(ap?12:24)+(ap==='PM'?12:0))*60+(+m[2]||0)
}
function parse(str,now=Date.now()){
 const compact=str.trim().match(/^(\d{2})(\d{2})\s+(\d{2})(\d{2})\s*([a-z ]*)$/i)
 if(compact){
  const [,d,m,h,min,z]=compact
  const zone=z.trim().toUpperCase()||'MYT'
  if(!/^(MYT|MALAYSIA|KL|KUALA LUMPUR|PST|PDT|PT|PACIFIC|LONDON|UK|GMT|BST|UTC|Z)$/.test(zone))throw Error('Check the time zone.')
  str=d+'/'+m+' '+h+':'+min+' '+zone
 }
 let s=str.toUpperCase().replace(/[–—−]/g,'-').replace(/([AP])\.?\s*M\.?/g,'$1M').replace(/(\d)(?:ST|ND|RD|TH)\b/g,'$1').replace(/,/g,' ')
 const zone=s.match(/(?:^|[^A-Z])(MYT|MALAYSIA|KUALA LUMPUR|KL|PACIFIC|PST|PDT|PT|LONDON|UK|GMT|BST|UTC|Z)\b/)?.[1]||'MYT'
 const i=/^(PST|PT|PDT|PACIFIC)$/.test(zone)?1:/^(LONDON|UK|GMT|BST)$/.test(zone)?2:/^(UTC|Z)$/.test(zone)?3:0
 let w=Math.floor(wall(now,i)/day)*day,year=new Date(w).getUTCFullYear()
 function date(y,m,d){w=Date.UTC(+y,m-1,+d);if(iso(w)!==y+'-'+pad(+m)+'-'+pad(+d))throw Error('Check the calendar date.');return ' '}
 const months='JAN FEB MAR APR MAY JUN JUL AUG SEP OCT NOV DEC'.split(' ')
 s=s.replace(/\b(\d{4})[-/](\d\d?)[-/](\d\d?)/,(_,y,m,d)=>date(y,m,d))
 .replace(/\b(\d\d?)\/(\d\d?)(?:\/(\d{4}))?/,(_,d,m,y)=>date(y||year,m,d))
 .replace(/\b(\d\d?)\s*([A-Z]{3})[A-Z]*\b(?:\s+(\d{4})\b)?/, (a,d,m,y)=>months.includes(m)?date(y||year,months.indexOf(m)+1,d):a)
 .replace(/\b([A-Z]{3})[A-Z]*\s+(\d\d?)\b(?:\s+(\d{4})\b)?/g,(a,m,d,y)=>months.includes(m)?date(y||year,months.indexOf(m)+1,d):a)
 if(/TOMORROW/.test(s))w+=day
 if(/YESTERDAY/.test(s))w-=day
 s=s.replace(/NOON/g,'12 PM').replace(/MIDNIGHT/g,'12 AM').replace(/(\d\d:\d\d):\d\d(?:\.\d+)?/g,'$1')
 const times=[...s.matchAll(/(?<!\d)(\d{1,2}(?::\d{2})?)\s*(AM|PM)?(?!\d)/g)]
 if(!times.length||times.length>2||times.length===2&&!/(-|\bTO\b|UNTIL|THROUGH)/.test(s))throw Error('Try “26 Dec 3 AM - 4 AM PST”.')
 const val=([,v,a],fallback)=>minutes(v,a||fallback)*60000
 let a=w+val(times[0],times[1]?.[2]),start=resolve(a,i,zone),ts=[start]
 if(times[1]){
 let b=w+val(times[1],times[0][2])
 if(!times[0][2]&&times[1][2]&&a>b){a-=12*hour;ts[0]=resolve(a,i,zone)}
 if(b<=a)b+=day
 ts.push(resolve(b,i,zone))
 }
 return {i,ts,zone}
}

