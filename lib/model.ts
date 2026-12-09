export type Client={id:string;name:string;phone:string;email:string;notes:string;consent:boolean;visits:number;redeemed:number;lastVisit:string|null};
export type Service={id:string;name:string;duration:number;price:number;active:boolean};
export type Barber={id:string;name:string;active:boolean;days:number[];start:string;end:string;breakStart:string;breakEnd:string;commission:number;avatar?:string};
export type Block={id:string;barberId:string;date:string;start:string;end:string;reason:string};
export type Appointment={id:string;clientId:string;date:string;time:string;service:string;serviceId?:string;barberId?:string;duration:number;price:number;status:'confirmed'|'done'|'cancelled'|'no_show';payment:string;source?:'online'|'admin';tokenHash?:string;requestId?:string;contact?:{name:string;phone:string;email:string};commissionRate?:number};
export type Movement={id:string;date:string;kind:'income'|'expense';amount:number;concept:string;method:string;appointmentId?:string;barberId?:string;commission?:number};
export type NotificationSettings={enabled:boolean;whatsappEnabled:boolean;emailEnabled:boolean;reminderHours:number;returnDays:number;fromEmail:string;senderName:string};
export type NotificationDelivery={id:string;at:string;type:'confirmation'|'reminder'|'return'|'cancelled'|'rescheduled';channel:'whatsapp'|'email';appointmentId?:string;clientId?:string;recipient:string;status:'queued'|'sent'|'failed'|'skipped';error?:string;attempts:number};
export type BookingSettings={enabled:boolean;slug:string;address:string;description:string;bannerEnabled:boolean;bannerText:string;bannerImage:string;leadMinutes:number;horizonDays:number;cancelHours:number;reward:string;slotInterval:number;firstSlot:string;lastSlot:string;depositEnabled:boolean;depositType:'fixed'|'percent';depositAmount:number;primaryColor:string;accentColor:string;notifications:NotificationSettings};
export type LocationData={clients:Client[];appointments:Appointment[];movements:Movement[];settings:{name:string;barber:string;goal:number;logo?:string;phone:string;email:string;tagline:string};team:Barber[];catalog:Service[];blocks:Block[];booking:BookingSettings;notifications:NotificationDelivery[];audit:{at:string;action:string;summary:string}[]};
export type Location={id:string;name:string;address:string;active:boolean;data:LocationData};
export type State=LocationData&{activeLocationId:string;locations:Location[]};
export const services:Service[]=[{id:'corte',name:'Corte clásico',duration:30,price:12000,active:true},{id:'corte-barba',name:'Corte + barba',duration:45,price:17000,active:true},{id:'barba',name:'Perfilado de barba',duration:15,price:7000,active:true}];
export const defaultBarber=(name='Mi agenda'):Barber=>({id:'main',name,active:true,days:[1,2,3,4,5,6],start:'09:00',end:'21:00',breakStart:'',breakEnd:'',commission:0});
export const emptyData=():LocationData=>({clients:[],appointments:[],movements:[],settings:{name:'Mi barbería',barber:'Mi agenda',goal:8,logo:'',phone:'',email:'',tagline:'Tu próximo corte, a un turno de distancia.'},team:[defaultBarber()],catalog:structuredClone(services),blocks:[],booking:{enabled:false,slug:'',address:'',description:'Tu próximo corte, a un turno de distancia.',bannerEnabled:true,bannerText:'Reservá tu próximo corte en pocos pasos.',bannerImage:'',leadMinutes:60,horizonDays:30,cancelHours:6,reward:'Beneficio a coordinar en la barbería',slotInterval:30,firstSlot:'09:00',lastSlot:'20:30',depositEnabled:false,depositType:'fixed',depositAmount:0,primaryColor:'#151515',accentColor:'#00C2B5',notifications:{enabled:false,whatsappEnabled:true,emailEnabled:true,reminderHours:24,returnDays:21,fromEmail:'',senderName:'Barbapp'}},notifications:[],audit:[]});
export const empty=():State=>({...emptyData(),activeLocationId:'main',locations:[]});
const locationData=(v:any):LocationData=>{const d=emptyData();const settings={...d.settings,...v?.settings};const team=v?.team||[{...d.team[0],name:settings.barber||d.team[0].name}];const booking={...d.booking,...v?.booking,notifications:{...d.booking.notifications,...v?.booking?.notifications}};if(['#1d342b','#14636A','#14636a'].includes(booking.primaryColor))booking.primaryColor=d.booking.primaryColor;if(['#c8ed91','#E9F056','#FF5C34','#ff5c34'].includes(booking.accentColor))booking.accentColor=d.booking.accentColor;return {...d,...v,settings,team,catalog:v?.catalog||d.catalog,booking,notifications:v?.notifications||[],blocks:v?.blocks||[],audit:v?.audit||[]};};
const snapshot=(s:State):LocationData=>({clients:s.clients,appointments:s.appointments,movements:s.movements,settings:s.settings,team:s.team,catalog:s.catalog,blocks:s.blocks,booking:s.booking,notifications:s.notifications,audit:s.audit});
export const syncLocation=(s:State)=>{const i=s.locations.findIndex(v=>v.id===s.activeLocationId);if(i>=0)s.locations[i].data=snapshot(s);return s;};
export function normalize(input:any):State {const d=emptyData();if(Array.isArray(input?.locations)&&input.locations.length){const locations=input.locations.map((v:any)=>({...v,data:locationData(v.data)}));const active=input.activeLocationId||locations[0].id;const current=locations.find((v:any)=>v.id===active)||locations[0];return {...d,...input,...current.data,settings:{...d.settings,...current.data.settings},booking:{...d.booking,...current.data.booking},activeLocationId:current.id,locations};}const legacy=locationData(input);return {...legacy,activeLocationId:'main',locations:[{id:'main',name:legacy.settings.name,address:legacy.booking.address,active:true,data:legacy}]};}
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function addDays(date:string,days:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function daysSince(date:string|null){return date?Math.floor((Date.parse(today()+'T12:00:00Z')-Date.parse(date+'T12:00:00Z'))/86400000):0;}
export function fail(m:string):never {throw new Error(m)}
export const str=(v:unknown,max=100)=>typeof v==='string'&&v.trim().length>0&&v.length<=max?v.trim():fail('Revisá los campos obligatorios.');
const amount=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100000000?Math.round(v*100)/100:fail('El importe no es válido.');
export const validDate=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v?v:fail('La fecha no es válida.');
export const validTime=(v:unknown)=>typeof v==='string'&&/^([01]\d|2[0-3]):[0-5]\d$/.test(v)?v:fail('La hora no es válida.');
export const minutes=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));
export const stamp=(date:string,time:string)=>Date.parse(`${date}T${time}:00-03:00`);
export const barberName=(s:State,a:Appointment)=>s.team.find(b=>b.id===(a.barberId||'main'))?.name||s.settings.barber;
const method=(v:unknown)=>['Efectivo','Transferencia','Tarjeta'].includes(String(v))?String(v):fail('Elegí un medio de pago.');
export function contact(a:any){const name=str(a.name),phone=String(a.phone||'').replace(/[\s()+-]/g,''),email=String(a.email||'').trim().toLowerCase();if(phone&&!/^\d{8,15}$/.test(phone))fail('Ingresá un teléfono válido con código de país.');if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200))fail('El email no es válido.');return {name,phone,email};}
export function available(s:State,barberId:string,date:string,time:string,duration:number,ignoreId='',online=false,now=Date.now()):boolean {
 const b=s.team.find(b=>b.id===barberId&&b.active);if(!b)return false;
 const start=minutes(time),end=start+duration,weekday=new Date(date+'T12:00:00Z').getUTCDay();
 if(!b.days.includes(weekday)||start<minutes(b.start)||end>minutes(b.end))return false;
 if(b.breakStart&&b.breakEnd&&start<minutes(b.breakEnd)&&end>minutes(b.breakStart))return false;
 if(online&&(date<today()||date>addDays(today(),s.booking.horizonDays)||stamp(date,time)<now+s.booking.leadMinutes*60000))return false;
 if(s.blocks.some(v=>v.barberId===barberId&&v.date===date&&start<minutes(v.end)&&end>minutes(v.start)))return false;
 return !s.appointments.some(v=>v.id!==ignoreId&&(v.barberId||'main')===barberId&&v.date===date&&v.status!=='cancelled'&&start<minutes(v.time)+v.duration&&end>minutes(v.time));
}
function bookingSlotAllowed(s:State,time:string){const start=minutes(time),first=minutes(s.booking.firstSlot),last=minutes(s.booking.lastSlot);return start>=first&&start<=last&&(start-first)%s.booking.slotInterval===0;}
export function slots(s:State,serviceId:string,barberId:string,date:string,ignoreId='',durationOverride?:number){validDate(date);const service=s.catalog.find(v=>v.id===serviceId&&v.active);if(!service)return [];const duration=durationOverride||service.duration,first=minutes(s.booking.firstSlot),last=minutes(s.booking.lastSlot),result:string[]=[];for(let m=first;m<=last;m+=s.booking.slotInterval){const t=String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');if(bookingSlotAllowed(s,t)&&available(s,barberId,date,t,duration,ignoreId,true))result.push(t);}return result;}
export function publicInfo(s:State){return {name:s.settings.name,logo:s.settings.logo||'',phone:s.settings.phone,email:s.settings.email,tagline:s.settings.tagline,address:s.booking.address,description:s.booking.description,bannerEnabled:s.booking.bannerEnabled,bannerText:s.booking.bannerText,bannerImage:s.booking.bannerImage,cancelHours:s.booking.cancelHours,leadMinutes:s.booking.leadMinutes,horizonDays:s.booking.horizonDays,reward:s.booking.reward,slotInterval:s.booking.slotInterval,firstSlot:s.booking.firstSlot,lastSlot:s.booking.lastSlot,depositEnabled:s.booking.depositEnabled,depositType:s.booking.depositType,depositAmount:s.booking.depositAmount,primaryColor:s.booking.primaryColor,accentColor:s.booking.accentColor,goal:s.settings.goal,locationId:s.activeLocationId,locations:s.locations.filter(v=>v.active!==false).map(v=>({id:v.id,name:v.name,address:v.address})),services:s.catalog.filter(v=>v.active),barbers:s.team.filter(b=>b.active).map(b=>({id:b.id,name:b.name,avatar:b.avatar||''})),timezone:'America/Argentina/Buenos_Aires'};}
function log(s:State,action:string,summary:string){s.audit=[{at:new Date().toISOString(),action,summary},...s.audit].slice(0,100);}
function checkSize(s:State){if(JSON.stringify(s).length>1500000)fail('Se alcanzó la capacidad de esta versión. Exportá tus datos.');return s;}
export function applyAction(input:State,a:any):State {
 const s=normalize(structuredClone(input));
 if(a.type==='switch-location'){
  syncLocation(s);const next=s.locations.find(v=>v.id===a.id);if(!next)fail('Sucursal no encontrada.');Object.assign(s,next.data,{activeLocationId:next.id});return checkSize(s);
 }else if(a.type==='location'){
  syncLocation(s);const name=str(a.name,80),address=String(a.address||'').slice(0,200),id=a.id||crypto.randomUUID();if(s.locations.some(v=>v.id===id))fail('Esta sucursal ya existe.');if(s.locations.length>=50)fail('El máximo es de 50 sucursales.');const data=emptyData();data.settings.name=name;data.booking.address=address;s.locations.push({id,name,address,active:true,data});
 }else if(a.type==='client'||a.type==='edit-client'){
  const c=contact(a);if(a.type==='client')s.clients.push({...c,id:crypto.randomUUID(),notes:String(a.notes||'').slice(0,600),consent:a.consent===true,visits:0,redeemed:0,lastVisit:null});
  else{const old=s.clients.find(v=>v.id===a.id);if(!old)fail('Cliente no encontrado.');Object.assign(old,c,{notes:String(a.notes||'').slice(0,600),consent:a.consent===true});}
 }else if(a.type==='appointment'||a.type==='reschedule'){
  const old=a.type==='reschedule'?s.appointments.find(v=>v.id===a.id&&v.status==='confirmed'):undefined;if(a.type==='reschedule'&&!old)fail('Este turno ya no puede reprogramarse.');
  if(!s.clients.some(c=>c.id===(old?.clientId||a.clientId)))fail('Elegí un cliente.');
  const service=s.catalog.find(v=>v.active&&(v.id===a.serviceId||v.name===a.service||v.id===old?.serviceId));if(!service&&!old)fail('Elegí un servicio.');
  const date=validDate(a.date),time=validTime(a.time),barberId=a.barberId||old?.barberId||'main';if(date<today())fail('Elegí hoy o una fecha futura.');
  const duration=old?.duration||service!.duration;
  if(!available(s,barberId,date,time,duration,old?.id))fail('Ese horario se superpone con otro turno o está fuera de la disponibilidad del barbero.');
  if(old)Object.assign(old,{date,time,barberId});else s.appointments.push({id:crypto.randomUUID(),clientId:a.clientId,date,time,barberId,serviceId:service!.id,service:service!.name,duration,price:amount(a.price),status:'confirmed',payment:'',source:'admin'});
 }else if(a.type==='complete'){
  const ap=s.appointments.find(v=>v.id===a.id);if(!ap||ap.status!=='confirmed')fail('Este turno ya fue actualizado.');if(ap.date>today())fail('No podés completar un turno de un día futuro.');
  ap.status='done';ap.payment=method(a.method);ap.commissionRate=s.team.find(b=>b.id===(ap.barberId||'main'))?.commission||0;
  const c=s.clients.find(v=>v.id===ap.clientId)!;c.visits++;if(!c.lastVisit||ap.date>c.lastVisit)c.lastVisit=ap.date;
  s.movements.push({id:crypto.randomUUID(),date:ap.date,kind:'income',amount:ap.price,concept:ap.service+' · '+c.name,method:ap.payment,appointmentId:ap.id,barberId:ap.barberId||'main',commission:Math.round(ap.price*ap.commissionRate)/100});
 }else if(a.type==='cancel'||a.type==='no-show'){
  const ap=s.appointments.find(v=>v.id===a.id);if(!ap||ap.status!=='confirmed')fail(a.type==='no-show'?'Solo se pueden marcar ausencias de turnos pendientes.':'Solo se pueden cancelar turnos pendientes.');ap.status='cancelled';
  if(a.type==='no-show')ap.status='no_show';
 }else if(a.type==='movement'){
  if(!['income','expense'].includes(a.kind))fail('Elegí el tipo de movimiento.');const value=amount(a.amount);if(value<=0)fail('El importe debe ser mayor a cero.');s.movements.push({id:crypto.randomUUID(),date:validDate(a.date),kind:a.kind,amount:value,concept:str(a.concept,200),method:method(a.method)});
 }else if(a.type==='redeem'){
  const c=s.clients.find(v=>v.id===a.id);if(!c||c.visits-c.redeemed<s.settings.goal)fail('Todavía no hay una recompensa disponible.');c.redeemed+=s.settings.goal;
 }else if(a.type==='settings'){
  const goal=Number(a.goal);if(!Number.isInteger(goal)||goal<2||goal>20)fail('La meta debe ser de 2 a 20 visitas.');const phone=a.phone===undefined?s.settings.phone:String(a.phone||'').replace(/[\s()+-]/g,'');if(phone&&!/^\d{8,15}$/.test(phone))fail('El celular del local no es válido.');const email=a.email===undefined?s.settings.email:String(a.email||'').trim().toLowerCase();if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200))fail('El email del local no es válido.');s.settings={...s.settings,name:str(a.name,60),barber:str(a.barber,60),goal,phone,email,tagline:a.tagline===undefined?s.settings.tagline:String(a.tagline||'').trim().slice(0,160),logo:typeof a.logo==='string'&&a.logo.startsWith('data:image/')?a.logo:(s.settings.logo||'')};if(s.team[0])s.team[0].name=s.settings.barber;
 }else if(a.type==='barber'){
  const b:Barber={id:a.id||crypto.randomUUID(),name:str(a.name,60),active:a.active!==false,days:a.days,start:validTime(a.start),end:validTime(a.end),breakStart:a.breakStart?validTime(a.breakStart):'',breakEnd:a.breakEnd?validTime(a.breakEnd):'',commission:Number(a.commission),avatar:typeof a.avatar==='string'&&a.avatar.startsWith('data:image/')?a.avatar:''};
  if(!Array.isArray(b.days)||!b.days.length||b.days.some(d=>!Number.isInteger(d)||d<0||d>6))fail('Elegí al menos un día de trabajo.');
  if(minutes(b.start)>=minutes(b.end))fail('El horario de cierre debe ser posterior a la apertura.');
  if(Boolean(b.breakStart)!==Boolean(b.breakEnd)||b.breakStart&&(minutes(b.breakStart)>=minutes(b.breakEnd)||minutes(b.breakStart)<minutes(b.start)||minutes(b.breakEnd)>minutes(b.end)))fail('Revisá el horario de descanso.');
  if(!Number.isFinite(b.commission)||b.commission<0||b.commission>100)fail('La comisión debe ser de 0 a 100%.');
  const i=s.team.findIndex(v=>v.id===b.id);if(i>=0)s.team[i]=b;else{if(s.team.length>=15)fail('El máximo es 15 profesionales.');s.team.push(b);}if(!s.team.some(v=>v.active))fail('Debe quedar al menos un profesional activo.');
 }else if(a.type==='service'){
  const v:Service={id:a.id||crypto.randomUUID(),name:str(a.name,80),duration:Number(a.duration),price:amount(Number(a.price)),active:a.active!==false};if(!Number.isInteger(v.duration)||v.duration<15||v.duration>240||v.duration%15)fail('La duración debe ser múltiplo de 15 minutos, hasta 240.');
  const i=s.catalog.findIndex(c=>c.id===v.id);if(i>=0)s.catalog[i]=v;else{if(s.catalog.length>=30)fail('El máximo es 30 servicios.');s.catalog.push(v);}if(!s.catalog.some(v=>v.active))fail('Debe quedar un servicio activo.');
 }else if(a.type==='block'){
  if(!s.team.some(b=>b.id===a.barberId))fail('Elegí un barbero.');const date=validDate(a.date),start=validTime(a.start),end=validTime(a.end);if(minutes(start)>=minutes(end))fail('Revisá el período de bloqueo.');
  if(s.appointments.some(v=>v.status==='confirmed'&&(v.barberId||'main')===a.barberId&&v.date===date&&minutes(start)<minutes(v.time)+v.duration&&minutes(end)>minutes(v.time)))fail('Reprogramá los turnos de ese período antes de bloquearlo.');
  s.blocks.push({id:crypto.randomUUID(),barberId:a.barberId,date,start,end,reason:str(a.reason,100)});
 }else if(a.type==='unblock'){s.blocks=s.blocks.filter(b=>b.id!==a.id);
 }else if(a.type==='booking-settings'){
  const leadMinutes=Number(a.leadMinutes),horizonDays=Number(a.horizonDays),cancelHours=Number(a.cancelHours),slotInterval=Number(a.slotInterval??s.booking.slotInterval),firstSlot=validTime(a.firstSlot??s.booking.firstSlot),lastSlot=validTime(a.lastSlot??s.booking.lastSlot),depositAmount=Number(a.depositAmount??s.booking.depositAmount),depositType=a.depositType==='percent'?'percent':'fixed';
  if(!Number.isInteger(leadMinutes)||leadMinutes<0||leadMinutes>1440||!Number.isInteger(horizonDays)||horizonDays<1||horizonDays>90||!Number.isInteger(cancelHours)||cancelHours<0||cancelHours>72||![5,10,15,20,30,40,45,60,90,120].includes(slotInterval)||minutes(firstSlot)>=minutes(lastSlot))fail('Revisá los plazos, el intervalo y el rango de horarios.');
  if(!Number.isFinite(depositAmount)||depositAmount<0||depositAmount>100000000||(depositType==='percent'&&depositAmount>100))fail('Revisá el importe de la seña.');
  const n={...s.booking.notifications,...a.notifications};
  if(!Number.isInteger(n.reminderHours)||n.reminderHours<1||n.reminderHours>72||!Number.isInteger(n.returnDays)||n.returnDays<7||n.returnDays>90)fail('Revisá los plazos de los avisos.');
  if(typeof n.fromEmail!=='string'||(n.fromEmail&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(n.fromEmail)||n.fromEmail.length>200)))fail('El email de envío no es válido.');
  if(typeof n.senderName!=='string'||n.senderName.trim().length>80)fail('El nombre del remitente no es válido.');
  const color=(v:unknown,fallback:string)=>typeof v==='string'&&/^#[0-9a-fA-F]{6}$/.test(v)?v:fallback;
  const image=(v:unknown,fallback:string)=>typeof v==='string'&&(!v||v.startsWith('data:image/'))?String(v).slice(0,500000):fallback;
  s.booking={...s.booking,enabled:a.enabled===true,address:String(a.address||'').slice(0,200),description:str(a.description,400),bannerEnabled:a.bannerEnabled===undefined?s.booking.bannerEnabled:a.bannerEnabled!==false,bannerText:a.bannerText===undefined?s.booking.bannerText:String(a.bannerText||'').trim().slice(0,180),bannerImage:image(a.bannerImage,s.booking.bannerImage),reward:str(a.reward,160),leadMinutes,horizonDays,cancelHours,slotInterval,firstSlot,lastSlot,depositEnabled:a.depositEnabled===true,depositType,depositAmount,primaryColor:color(a.primaryColor,s.booking.primaryColor),accentColor:color(a.accentColor,s.booking.accentColor),notifications:{...n,enabled:n.enabled!==false,whatsappEnabled:n.whatsappEnabled!==false,emailEnabled:n.emailEnabled!==false,fromEmail:n.fromEmail.trim(),senderName:n.senderName.trim()||'Barbapp'}};
 }else fail('Acción no válida.');
 log(s,a.type,a.type==='appointment'?'Turno creado':a.type==='complete'?'Turno cobrado':a.type==='cancel'?'Turno cancelado':a.type==='location'?'Sucursal creada':'Configuración o registro actualizado');syncLocation(s);return checkSize(s);
}
export function bookOnline(input:State,a:any,hash:string):State {
 const s=normalize(structuredClone(input));const existing=s.appointments.find(v=>v.tokenHash===hash);if(existing)return s;
 if(!s.booking.enabled)fail('Esta barbería no está recibiendo reservas online.');
 const c=contact(a);if(!c.phone)fail('Necesitamos tu teléfono con código de país.');
 const service=s.catalog.find(v=>v.id===a.serviceId&&v.active);if(!service)fail('El servicio ya no está disponible.');const date=validDate(a.date),time=validTime(a.time);
  if(!bookingSlotAllowed(s,time)||!available(s,a.barberId,date,time,service.duration,'',true))fail('Ese horario ya no está disponible. Elegí otro.');
 // Do not merge by unverified phone or email: that could expose another client's history.
 const clientId=crypto.randomUUID();s.clients.push({...c,id:clientId,notes:'Reserva online · Contacto sin verificar',consent:a.consent===true,visits:0,redeemed:0,lastVisit:null});
 s.appointments.push({id:crypto.randomUUID(),clientId,date,time,barberId:a.barberId,service:service.name,serviceId:service.id,duration:service.duration,price:service.price,status:'confirmed',payment:'',source:'online',tokenHash:hash,contact:c});
 log(s,'online-booking','Reserva online recibida');return checkSize(s);
}
export function manageOnline(input:State,a:any,hash:string):State {
 const s=normalize(structuredClone(input)),ap=s.appointments.find(v=>v.tokenHash===hash);if(!ap)fail('El enlace de gestión no es válido.');if(a.type==='cancel'&&ap.status==='cancelled')return s;
 if(ap.status!=='confirmed')fail('Este turno ya no se puede modificar.');
 if(stamp(ap.date,ap.time)-Date.now()<s.booking.cancelHours*3600000)fail(`Los cambios online cierran ${s.booking.cancelHours} horas antes del turno. Contactá a la barbería.`);
 if(a.type==='cancel')ap.status='cancelled';else if(a.type==='reschedule'){
  if(!s.booking.enabled)fail('Las reservas online están pausadas.');const date=validDate(a.date),time=validTime(a.time),barberId=a.barberId||ap.barberId||'main';
   if(!bookingSlotAllowed(s,time)||!available(s,barberId,date,time,ap.duration,ap.id,true))fail('Ese horario ya no está disponible. Elegí otro.');Object.assign(ap,{date,time,barberId});
 }else fail('Acción no válida.');log(s,'online-'+a.type,'El cliente modificó su reserva');return s;
}
export function bookingSummary(s:State,hash:string){const a=s.appointments.find(v=>v.tokenHash===hash);if(!a)return null;return {id:a.id,date:a.date,time:a.time,service:a.service,serviceId:a.serviceId,barberId:a.barberId||'main',barber:barberName(s,a),duration:a.duration,price:a.price,status:a.status,name:a.contact?.name||'Cliente',cancelHours:s.booking.cancelHours,canChange:a.status==='confirmed'&&stamp(a.date,a.time)-Date.now()>=s.booking.cancelHours*3600000};}
export function demo():State {
  const d=today(),s=empty();s.settings={...s.settings,name:'Fortunato',barber:'Enzo',goal:8,tagline:'Cortes con personalidad. Un espacio para bajar un cambio y salir renovado.'};s.team=[{...defaultBarber('Enzo'),days:[0,1,2,3,4,5,6],commission:40},{...defaultBarber('Mateo'),id:'mateo',days:[0,1,2,3,4,5,6],start:'10:00',end:'20:00',breakStart:'13:00',breakEnd:'14:00',commission:40}];s.booking={...s.booking,enabled:true,slug:'demo',address:'Barbería de ejemplo · Buenos Aires',description:'Cortes con personalidad. Un espacio para bajar un cambio y salir renovado.',bannerText:'Reservá tu próximo corte en pocos pasos.',reward:'20% de descuento en tu próximo corte',slotInterval:30,firstSlot:'09:00',lastSlot:'20:30'};
 s.clients=['Mateo Rodríguez','Lucas Fernández','Nicolás Gómez','Tomás Pérez','Santiago Díaz','Joaquín Ruiz','Emiliano Castro','Bruno Acosta'].map((name,i)=>({id:'c'+i,name,phone:'',email:'',notes:i===0?'Degradado bajo, mantener largo arriba.':'',consent:i!==5,visits:[7,3,8,5,2,4,6,3][i],redeemed:0,lastVisit:addDays(d,-[0,0,22,28,12,35,24,27][i])}));
 s.appointments=['09:00','10:00','11:30','14:00','15:30','17:00'].map((time,i)=>({id:'a'+i,clientId:'c'+i,date:d,time,barberId:'main',serviceId:services[i%3].id,service:services[i%3].name,duration:services[i%3].duration,price:services[i%3].price,status:i<2?'done':'confirmed',payment:i<2?'Efectivo':''}));
 s.movements=s.appointments.filter(a=>a.status==='done').map(a=>({id:a.id,date:d,kind:'income',amount:a.price,concept:a.service+' · '+s.clients.find(c=>c.id===a.clientId)!.name,method:a.payment,appointmentId:a.id,barberId:'main',commission:a.price*.4}));s.movements.push({id:'e1',date:d,kind:'expense',amount:4500,concept:'Insumos de limpieza',method:'Efectivo'});return s;
}
