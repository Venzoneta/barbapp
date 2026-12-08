import {env} from 'cloudflare:workers';
import {empty,normalize,type State} from './model';
export const json=(data:unknown,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
export async function getState(owner:string){const row=await env.DB!.prepare('SELECT data FROM studios WHERE owner=?').bind(owner).first<{data:string}>();return row?normalize(JSON.parse(row.data)):empty();}
export async function mutate(owner:string,fn:(s:State)=>State){
 await env.DB!.prepare('INSERT OR IGNORE INTO studios(owner,data,version) VALUES(?,?,0)').bind(owner,JSON.stringify(empty())).run();
 for(let i=0;i<6;i++){
  const row=await env.DB!.prepare('SELECT data,version FROM studios WHERE owner=?').bind(owner).first<{data:string;version:number}>();
  const next=fn(normalize(JSON.parse(row!.data)));
  const result=await env.DB!.prepare('UPDATE studios SET data=?,version=version+1 WHERE owner=? AND version=?').bind(JSON.stringify(next),owner,row!.version).run();
  if(result.meta.changes===1)return next;
 }
 throw Error('La agenda cambió. Volvé a intentar.');
}
export async function hashToken(token:string){const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(token));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
export async function limit(req:Request,slug:string,kind:string,max:number){
 const now=Math.floor(Date.now()/1000),window=Math.floor(now/3600),ip=req.headers.get('cf-connecting-ip')||'local';
 const key=await hashToken(`${slug}:${ip}:${kind}:${window}`);
 const row=await env.DB!.prepare('INSERT INTO public_limits(key,expires,count) VALUES(?,?,1) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count').bind(key,(window+1)*3600).first<{count:number}>();
 await env.DB!.batch([env.DB!.prepare('DELETE FROM public_limits WHERE expires < ?').bind(now-3600),env.DB!.prepare('DELETE FROM booking_sessions WHERE expires < ?').bind(now-3600)]);
 return row!.count<=max;
}
