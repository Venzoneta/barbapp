import assert from 'node:assert/strict';
const url='http://127.0.0.1:8787/api/studio';
const headers={'Content-Type':'application/json',Origin:'http://127.0.0.1:8787','oai-authenticated-user-id':'test-'+Date.now(),'oai-authenticated-user-email':'test@example.com'};
async function post(a){const r=await fetch(url,{method:'POST',headers,body:JSON.stringify(a)});return {status:r.status,data:await r.json()}}
const anon=await fetch(url); assert.equal(anon.status,401);
let r=await post({type:'client',name:'Prueba local',consent:true});assert.equal(r.status,200);
const clientId=r.data.clients[0].id;const date=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires'}).format(new Date());
r=await post({type:'appointment',clientId,date,time:'12:00',service:'Corte clásico',price:1000});assert.equal(r.status,200);
const id=r.data.appointments[0].id;const results=await Promise.all([post({type:'complete',id,method:'Efectivo'}),post({type:'complete',id,method:'Efectivo'})]);assert.equal(results.filter(r=>r.status===200).length,1);
const saved=await(await fetch(url,{headers})).json();assert.equal(saved.movements.length,1);assert.equal(saved.clients[0].visits,1);
const other=await(await fetch(url,{headers:{...headers,'oai-authenticated-user-id':'other-'+Date.now()}})).json();assert.equal(other.clients.length,0);
const badOrigin=await fetch(url,{method:'POST',headers:{...headers,Origin:'https://example.com'},body:'{}'});assert.equal(badOrigin.status,403);
console.log('PASS: persistence, anonymous rejection, separate accounts, concurrent double-charge protection, origin protection. Local database only.');

