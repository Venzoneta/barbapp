import {env} from 'cloudflare:workers';
import {getChatGPTUser} from '../../chatgpt-auth';
import {applyAction} from '../../../lib/model';
import {getState,mutate,json} from '../../../lib/server';
export async function GET(){const user=await getChatGPTUser();if(!user)return json({error:'Iniciá sesión para guardar tus datos.'},401);return json(await getState(user.userId));}
export async function POST(req:Request){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origen no válido.'},403);
 const user=await getChatGPTUser();if(!user)return json({error:'Iniciá sesión para guardar tus datos.'},401);
 const body=await req.text();if(body.length>12000)return json({error:'Solicitud demasiado grande.'},413);
 try{
  const action=JSON.parse(body);let slug='';
  if(action.type==='booking-settings'){
   const existing=await env.DB!.prepare('SELECT slug FROM booking_shops WHERE owner=?').bind(user.userId).first<{slug:string}>();
   slug=existing?.slug||String(action.slug||'');
   if(action.enabled||slug){
    if(!/^[a-z][a-z0-9-]{2,49}$/.test(slug)||['demo','admin','api','reservar'].includes(slug))return json({error:'Elegí un enlace de 3 a 50 letras minúsculas, números o guiones.'},400);
    // Validate all settings before reserving the unique shop address.
    applyAction(await getState(user.userId),action);
    await env.DB!.prepare('INSERT OR IGNORE INTO booking_shops(slug,owner) VALUES(?,?)').bind(slug,user.userId).run();
    const own=await env.DB!.prepare('SELECT owner FROM booking_shops WHERE slug=?').bind(slug).first<{owner:string}>();if(own?.owner!==user.userId)return json({error:'Ese enlace ya está en uso. Elegí otro.'},409);
   }
  }
  const next=await mutate(user.userId,s=>{const result=applyAction(s,action);if(action.type==='booking-settings')result.booking.slug=slug;return result;});return json(next);
 }catch(e){return json({error:e instanceof Error?e.message:'No se pudo guardar.'},400);}
}
