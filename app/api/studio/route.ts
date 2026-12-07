import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {empty,applyAction} from '../../../lib/model';
export async function GET(){
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Iniciá sesión para guardar tus datos.'},{status:401});
 const row=await env.DB!.prepare('SELECT data FROM studios WHERE owner = ?').bind(user.userId).first<{data:string}>();
 return Response.json(row?JSON.parse(row.data):empty(),{headers:{'Cache-Control':'no-store'}});
}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return Response.json({error:'Origen no válido.'},{status:403});
 const user=await getChatGPTUser();if(!user)return Response.json({error:'Iniciá sesión para guardar tus datos.'},{status:401});
 const body=await req.text();if(body.length>10000)return Response.json({error:'Solicitud demasiado grande.'},{status:413});
 try{
  const action=JSON.parse(body);
  await env.DB!.prepare('INSERT OR IGNORE INTO studios (owner,data,version) VALUES (?,?,0)').bind(user.userId,JSON.stringify(empty())).run();
  for(let i=0;i<4;i++){
   const row=await env.DB!.prepare('SELECT data,version FROM studios WHERE owner=?').bind(user.userId).first<{data:string;version:number}>();
   const next=applyAction(JSON.parse(row!.data),action);
   const result=await env.DB!.prepare('UPDATE studios SET data=?,version=version+1 WHERE owner=? AND version=?').bind(JSON.stringify(next),user.userId,row!.version).run();
   if(result.meta.changes===1)return Response.json(next,{headers:{'Cache-Control':'no-store'}});
  }
  return Response.json({error:'La agenda cambió. Volvé a intentar.'},{status:409});
 }catch(e){return Response.json({error:e instanceof Error?e.message:'No se pudo guardar.'},{status:400});}
}
