import {env} from 'cloudflare:workers';
import {publicInfo,slots,bookOnline,manageOnline,bookingSummary,applyAction,syncLocation,type State} from '../../../../lib/model';
import {getState,mutate,hashToken,limit,json} from '../../../../lib/server';
import {sendAppointmentNotifications} from '../../../../lib/notifications';
type Context={params:Promise<{slug:string}>};
async function findShop(slug:string){if(!/^[a-z][a-z0-9-]{2,49}$/.test(slug)||slug==='demo')return null;return env.DB!.prepare('SELECT owner FROM booking_shops WHERE slug=?').bind(slug).first<{owner:string}>();}
async function tokenHash(req:Request){const token=(req.headers.get('authorization')||'').replace(/^Bearer /,'');return /^[a-f0-9]{64}$/.test(token)?hashToken(token):null;}
function forLocation(s:State,id?:string){if(!id||id===s.activeLocationId)return s;const next=structuredClone(s);applyAction(next,{type:'switch-location',id});return next;}
async function persistNotificationLogs(owner:string,logs:State['notifications']){if(!logs.length)return;await mutate(owner,state=>{const ids=new Set(state.notifications.map(v=>v.id));state.notifications=[...logs.filter(v=>!ids.has(v.id)),...state.notifications].slice(0,500);return state;});}
export async function GET(req:Request,ctx:Context){
 const {slug}=await ctx.params,shop=await findShop(slug);if(!shop)return json({error:'No encontramos esta barbería.'},404);
 if(!await limit(req,slug,'read',300))return json({error:'Demasiadas consultas. Intentá más tarde.'},429);
 const url=new URL(req.url),op=url.searchParams.get('op'),base=await getState(shop.owner),s=forLocation(base,url.searchParams.get('location')||undefined);
 try{
  if(op==='manage'){
   const hash=await tokenHash(req),summary=hash?bookingSummary(s,hash):null;
   return summary?json({shop:publicInfo(s),booking:summary,enabled:s.booking.enabled}):json({error:'El enlace de gestión no es válido.'},404);
  }
  if(!s.booking.enabled)return json({error:'Esta barbería tiene las reservas online pausadas.'},410);
  if(op==='slots'){
   const hash=await tokenHash(req),booking=hash?bookingSummary(s,hash):null;
   const serviceId=url.searchParams.get('service')||'';
   return json({slots:slots(s,serviceId,url.searchParams.get('barber')||'',url.searchParams.get('date')||'',booking?.serviceId===serviceId?booking.id:'',booking?.serviceId===serviceId?booking.duration:undefined)});
  }
  return json(publicInfo(s));
 }catch(e){return json({error:e instanceof Error?e.message:'No pudimos consultar disponibilidad.'},400);}
}
export async function POST(req:Request,ctx:Context){
 if(req.headers.get('origin')!==new URL(req.url).origin)return json({error:'Origen no válido.'},403);
 const {slug}=await ctx.params,shop=await findShop(slug);if(!shop)return json({error:'No encontramos esta barbería.'},404);
 const body=await req.text();if(body.length>5000)return json({error:'Solicitud demasiado grande.'},413);
 try{
  const a=JSON.parse(body);if(a.website)return json({error:'No pudimos confirmar esta solicitud.'},400);
  if(a.type==='session'){
   const s=forLocation(await getState(shop.owner),a.locationId);if(!s.booking.enabled)return json({error:'Las reservas online están pausadas.'},410);
   if(!await limit(req,slug,'session',20))return json({error:'Llegaste al límite de intentos. Intentá nuevamente en una hora.'},429);
   const token=(crypto.randomUUID()+crypto.randomUUID()).replaceAll('-',''),hash=await hashToken(token);
   await env.DB!.prepare('INSERT INTO booking_sessions(hash,owner,expires) VALUES(?,?,?)').bind(hash,shop.owner,Math.floor(Date.now()/1000)+1200).run();return json({token});
  }
  const hash=await tokenHash(req);if(!hash)return json({error:'Falta el permiso de reserva. Volvé a iniciar el proceso.'},401);
  if(!await limit(req,slug,'write',80))return json({error:'Demasiados intentos. Probá más tarde.'},429);
  if(a.type==='reserve'){
   const existing=bookingSummary(forLocation(await getState(shop.owner),a.locationId),hash);if(existing)return json({booking:existing});
   const session=await env.DB!.prepare('SELECT expires FROM booking_sessions WHERE hash=? AND owner=?').bind(hash,shop.owner).first<{expires:number}>();
   if(!session||session.expires<Math.floor(Date.now()/1000))return json({error:'La sesión venció. Volvé a elegir un horario.'},401);
   if(a.acceptPolicy!==true)return json({error:'Aceptá las condiciones de reserva.'},400);
   const s=await mutate(shop.owner,state=>{const next=bookOnline(forLocation(state,a.locationId),a,hash);return syncLocation(next)}),ap=s.appointments.find(v=>v.tokenHash===hash);
   if(ap){const existingIds=new Set(s.notifications.map(n=>n.id));await sendAppointmentNotifications(s,ap,'confirmation',new URL(req.url).origin,((req.headers.get('authorization')||'').replace(/^Bearer /,'')));await persistNotificationLogs(shop.owner,s.notifications.filter(n=>!existingIds.has(n.id)));}
   return json({booking:bookingSummary(s,hash)});
  }
  if(a.type==='cancel'||a.type==='reschedule'){
   if(!bookingSummary(forLocation(await getState(shop.owner),a.locationId),hash))return json({error:'El enlace de gestión no es válido.'},404);
   const s=await mutate(shop.owner,state=>{const next=manageOnline(forLocation(state,a.locationId),a,hash);return syncLocation(next)}),ap=s.appointments.find(v=>v.tokenHash===hash);
   if(ap){const existingIds=new Set(s.notifications.map(n=>n.id));await sendAppointmentNotifications(s,ap,a.type==='cancel'?'cancelled':'rescheduled',new URL(req.url).origin,((req.headers.get('authorization')||'').replace(/^Bearer /,'')));await persistNotificationLogs(shop.owner,s.notifications.filter(n=>!existingIds.has(n.id)));}
   return json({booking:bookingSummary(s,hash)});
  }
  return json({error:'Acción no válida.'},400);
 }catch(e){return json({error:e instanceof Error?e.message:'No pudimos confirmar el turno.'},400);}
}
