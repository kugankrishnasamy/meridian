const assert=require('node:assert/strict')
eval(require('node:fs').readFileSync('time.js','utf8')+'\n('+tests.toString()+')()')
function tests(){
const expected=[
 ['26 Dec 3 AM - 4 AM PST','12-26T11:00','12-26T12:00'],
 ['8 Mar 1:30 AM - 3:30 AM PT','03-08T09:30','03-08T10:30'],
 ['1 Nov 1:30 AM PST','11-01T09:30'],['1 Nov 1:30 AM PDT','11-01T08:30'],
 ['29 March 12:30 AM to 2:30 AM London','03-29T00:30','03-29T01:30'],
 ['25 Oct 1:30 AM GMT','10-25T01:30'],['25 Oct 1:30 AM BST','10-25T00:30'],
 ['Jul 12 2026 2pm London','07-12T13:00'],['12 July 11 PM - 1 AM MYT','07-12T15:00','07-12T17:00'],
 ['2026-11-01 00:30 - 02:30 Pacific','11-01T07:30','11-01T10:30'],
 ['26 Dec 12 AM MYT','12-25T16:00'],['26 Dec 12 PM UTC','12-26T12:00']]
for(const [q,...v] of expected)assert.deepEqual(parse(q,Date.UTC(2026,6,1)).ts.map(t=>new Date(t).toISOString().slice(5,16)),v,q)
for(const q of ['8 Mar 2026 2:15 AM PST','29 March 2026 1:45 AM London','31 Feb 2026 5 PM'])assert.throws(()=>parse(q))
let count=0
for(const transition of ['03-08T10','11-01T09','03-29T01','10-25T01']){
 for(let j=-180;j<=180;j++)for(let i=0;i<4;i++){
 const t=Date.parse('2026-'+transition+':00Z')+j*60000
 assert.equal(resolve(wall(t,i),i,abbr(t,i)),t);count++
 }}
console.log(expected.length,'conversions, 3 invalid times/dates,',count,'DST round trips passed')
}
