import {addDays,barberName,stamp,today,type Appointment,type NotificationDelivery,type State} from './model';

type NotificationType=NotificationDelivery['type'];
type Channel='whatsapp'|'email';
type Result={channel:Channel;status:NotificationDelivery['status'];recipient:string;error?:string};
type RuntimeEnv={TWILIO_ACCOUNT_SID?:string;TWILIO_AUTH_TOKEN?:string;TWILIO_WHATSAPP_FROM?:string;RESEND_API_KEY?:string;NOTIFICATIONS_FROM_EMAIL?:string};

const text=(v:string)=>v.replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const phone=(value:string)=>value.replace(/\D/g,'');
const firstName=(value:string)=>value.trim().split(/\s+/)[0]||'cliente';
const dateLabel=(date:string)=>new Date(date+'T12:00:00Z').toLocaleDateString('es-AR',{weekday:'long',day:'numeric',month:'long',timeZone:'America/Argentina/Buenos_Aires'});

function contactFor(s:State,a:Appointment){
 const client=s.clients.find(c=>c.id===a.clientId);
 return {name:a.contact?.name||client?.name||'Cliente',phone:a.contact?.phone||client?.phone||'',email:a.contact?.email||client?.email||'',consent:client?.consent===true};
}
function template(s:State,a:Appointment,type:NotificationType,manageUrl=''){
 const c=contactFor(s,a),when=`${dateLabel(a.date)} a las ${a.time} hs`,barber=barberName(s,a);
 const title=type==='confirmation'?'Turno confirmado':type==='reminder'?'Recordatorio de turno':type==='return'?'¿Volvemos a vernos?':type==='cancelled'?'Turno cancelado':'Turno reprogramado';
 const body=type==='confirmation'?`Tu turno en ${s.settings.name} quedó confirmado para el ${when}, con ${barber}, por ${a.service}.`:
  type==='reminder'?`Te esperamos mañana en ${s.settings.name}, el ${when}, con ${barber}. Si necesitás cambiarlo, usá tu enlace de gestión.`:
  type==='return'?`Hola ${firstName(c.name)} 👋 Ya pasaron ${s.booking.notifications.returnDays} días desde tu último corte en ${s.settings.name}. ¿Agendamos una nueva visita?`:
  type==='cancelled'?`Tu turno del ${when} en ${s.settings.name} fue cancelado. Podés reservar otro horario cuando quieras.`:
  `Tu turno en ${s.settings.name} fue reprogramado para el ${when}, con ${barber}.`;
 const link=manageUrl?`\nGestioná tu turno: ${manageUrl}`:'';
 return {title,text:body+link,html:`<p>${text(body).replaceAll('\n','<br>')}</p>${manageUrl?`<p><a href="${text(manageUrl)}">Gestionar mi turno</a></p>`:''}<p>Barbapp · ${text(s.settings.name)}</p>`};
}

async function sendWhatsApp(to:string,body:string){
 const runtime=process.env as RuntimeEnv,sid=runtime.TWILIO_ACCOUNT_SID,token=runtime.TWILIO_AUTH_TOKEN,from=runtime.TWILIO_WHATSAPP_FROM;
 if(!sid||!token||!from)return {status:'failed' as const,error:'Falta configurar el proveedor de WhatsApp (Twilio).'};
 const params=new URLSearchParams({To:`whatsapp:+${phone(to)}`,From:from.startsWith('whatsapp:')?from:`whatsapp:${from}`,Body:body});
 try{const r=await fetch(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,{method:'POST',headers:{Authorization:'Basic '+btoa(`${sid}:${token}`),'Content-Type':'application/x-www-form-urlencoded'},body:params});if(!r.ok){const detail=await r.text();return {status:'failed' as const,error:`Twilio rechazó el mensaje (${r.status}): ${detail.slice(0,180)}`};}return {status:'sent' as const};}catch(e){return {status:'failed' as const,error:e instanceof Error?e.message:'No se pudo conectar con Twilio.'};}
}

function safeHeader(value:string){return value.replace(/[\r\n]/g,' ').trim();}
async function sendEmail(to:string,subject:string,html:string,textBody:string,configuredFrom:string,configuredName:string){
 const runtime=process.env as RuntimeEnv,key=runtime.RESEND_API_KEY,from=configuredFrom.trim()||runtime.NOTIFICATIONS_FROM_EMAIL;
 if(!key||!from)return {status:'failed' as const,error:'Falta configurar el proveedor de email (Resend).'};
 const sender=safeHeader(configuredName)||'Barbapp';
 try{const r=await fetch('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${key}`,'Content-Type':'application/json'},body:JSON.stringify({from:`${sender} <${from}>`,to:[to],subject,html,text:textBody})});if(!r.ok){const detail=await r.text();return {status:'failed' as const,error:`Resend rechazó el mensaje (${r.status}): ${detail.slice(0,180)}`};}return {status:'sent' as const};}catch(e){return {status:'failed' as const,error:e instanceof Error?e.message:'No se pudo conectar con Resend.'};}
}

function duplicate(s:State,type:NotificationType,channel:Channel,a:Appointment){return s.notifications.some(n=>n.type===type&&n.channel===channel&&(a.id?n.appointmentId===a.id:n.clientId===a.clientId)&&n.status==='sent');}
function addLog(s:State,type:NotificationType,channel:Channel,a:Appointment,recipient:string,result:Result){s.notifications=[{id:crypto.randomUUID(),at:new Date().toISOString(),type,channel,appointmentId:a.id,clientId:a.clientId,recipient,status:result.status,error:result.error,attempts:1},...s.notifications].slice(0,500);}

export async function sendAppointmentNotifications(s:State,a:Appointment,type:NotificationType,origin='',token=''){
 const cfg=s.booking.notifications;if(!cfg.enabled)return [];
 const c=contactFor(s,a),transactional=['confirmation','cancelled','rescheduled'].includes(type),manageUrl=token&&origin?`${origin}/reservar/${encodeURIComponent(s.booking.slug||'demo')}#turno=${token}`:'';
 const msg=template(s,a,type,manageUrl),results:Result[]=[];
 if(cfg.whatsappEnabled&&c.phone&&(transactional||c.consent)&&!duplicate(s,type,'whatsapp',a)){const r=await sendWhatsApp(c.phone,msg.text);results.push({channel:'whatsapp',recipient:c.phone,...r});addLog(s,type,'whatsapp',a,c.phone,{channel:'whatsapp',recipient:c.phone,...r});}
 if(cfg.emailEnabled&&c.email&&(transactional||c.consent)&&!duplicate(s,type,'email',a)){const r=await sendEmail(c.email,msg.title,msg.html,msg.text,cfg.fromEmail,cfg.senderName);results.push({channel:'email',recipient:c.email,...r});addLog(s,type,'email',a,c.email,{channel:'email',recipient:c.email,...r});}
 return results;
}

export async function processDueNotifications(s:State,origin=''){
 const now=Date.now(),due:Promise<Result[]>[]=[];
 for(const a of s.appointments){
  if(a.status==='confirmed'&&stamp(a.date,a.time)>now&&stamp(a.date,a.time)<=now+s.booking.notifications.reminderHours*3600000&&!s.notifications.some(n=>n.type==='reminder'&&n.appointmentId===a.id&&n.status==='sent'))due.push(sendAppointmentNotifications(s,a,'reminder',origin));
 }
 const cutoff=addDays(today(),-s.booking.notifications.returnDays);
 for(const c of s.clients){
  const last=s.appointments.filter(a=>a.clientId===c.id&&a.status==='done').sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time))[0];
  if(last&&last.date<=cutoff&&!s.appointments.some(a=>a.clientId===c.id&&a.status==='confirmed')&&!s.notifications.some(n=>n.type==='return'&&n.clientId===c.id&&n.status==='sent'))due.push(sendAppointmentNotifications(s,last,'return',origin));
 }
 return (await Promise.all(due)).flat();
}
