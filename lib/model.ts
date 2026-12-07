export type Client={id:string;name:string;phone:string;email:string;notes:string;consent:boolean;visits:number;redeemed:number;lastVisit:string|null};
export type Appointment={id:string;clientId:string;date:string;time:string;service:string;duration:number;price:number;status:'confirmed'|'done'|'cancelled';payment:string};
export type Movement={id:string;date:string;kind:'income'|'expense';amount:number;concept:string;method:string;appointmentId?:string};
export type State={clients:Client[];appointments:Appointment[];movements:Movement[];settings:{name:string;barber:string;goal:number}};
export const services=[{name:'Corte clásico',duration:30,price:12000},{name:'Corte + barba',duration:45,price:17000},{name:'Perfilado de barba',duration:15,price:7000}];
export const empty=():State=>({clients:[],appointments:[],movements:[],settings:{name:'Mi barbería',barber:'Mi agenda',goal:8}});
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'America/Argentina/Buenos_Aires',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
export function addDays(date:string,days:number){const d=new Date(date+'T12:00:00Z');d.setUTCDate(d.getUTCDate()+days);return d.toISOString().slice(0,10);}
export function daysSince(date:string|null){return date?Math.floor((Date.parse(today()+'T12:00:00Z')-Date.parse(date+'T12:00:00Z'))/86400000):0;}
function fail(m:string):never {throw new Error(m)}
const str=(v:unknown,max=100)=>typeof v==='string'&&v.trim().length>0&&v.length<=max?v.trim():fail('Revisá los campos obligatorios.');
const amount=(v:unknown)=>typeof v==='number'&&Number.isFinite(v)&&v>=0&&v<=100000000?Math.round(v*100)/100:fail('El importe no es válido.');
const validDate=(v:unknown)=>typeof v==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v)&&!isNaN(Date.parse(v))&&new Date(v+'T12:00:00Z').toISOString().slice(0,10)===v?v:fail('La fecha no es válida.');
const method=(v:unknown)=>['Efectivo','Transferencia','Tarjeta'].includes(String(v))?String(v):fail('Elegí un medio de pago.');
export function applyAction(input:State,a:any):State {
 const s:State=structuredClone(input);
 if(a.type==='client'){
  const phone=String(a.phone||'').replace(/[\s()-]/g,'');
  if(phone&&!/^\+?\d{8,15}$/.test(phone))fail('Ingresá un teléfono válido con código de país.');
  const email=String(a.email||'').trim();if(email&&(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)||email.length>200))fail('El email no es válido.');
  s.clients.push({id:crypto.randomUUID(),name:str(a.name),phone,email,notes:String(a.notes||'').slice(0,600),consent:a.consent===true,visits:0,redeemed:0,lastVisit:null});
 } else if(a.type==='appointment'){
  if(!s.clients.some(c=>c.id===a.clientId))fail('Elegí un cliente.');
  const service=services.find(v=>v.name===a.service);if(!service)fail('Elegí un servicio.');
  const date=validDate(a.date);if(date<today())fail('Elegí hoy o una fecha futura.');
  if(typeof a.time!=='string'||!/^([01]\d|2[0-3]):[0-5]\d$/.test(a.time))fail('La hora no es válida.');
  const minutes=(t:string)=>Number(t.slice(0,2))*60+Number(t.slice(3));const start=minutes(a.time);
  if(start<540||start+service.duration>1260)fail('Los turnos deben estar entre las 09:00 y las 21:00.');
  if(s.appointments.some(v=>v.date===date&&v.status!=='cancelled'&&start<minutes(v.time)+v.duration&&start+service.duration>minutes(v.time)))fail('Ese horario se superpone con otro turno.');
  s.appointments.push({id:crypto.randomUUID(),clientId:a.clientId,date,time:a.time,service:service.name,duration:service.duration,price:amount(a.price),status:'confirmed',payment:''});
 } else if(a.type==='complete'){
  const ap=s.appointments.find(v=>v.id===a.id);if(!ap||ap.status!=='confirmed')fail('Este turno ya fue actualizado.');
  if(ap.date>today())fail('No podés completar un turno de un día futuro.');
  ap.status='done';ap.payment=method(a.method);
  const c=s.clients.find(v=>v.id===ap.clientId)!;c.visits++;if(!c.lastVisit||ap.date>c.lastVisit)c.lastVisit=ap.date;
  s.movements.push({id:crypto.randomUUID(),date:ap.date,kind:'income',amount:ap.price,concept:ap.service+' · '+c.name,method:ap.payment,appointmentId:ap.id});
 } else if(a.type==='cancel'){
  const ap=s.appointments.find(v=>v.id===a.id);if(!ap||ap.status!=='confirmed')fail('Solo se pueden cancelar turnos pendientes.');ap.status='cancelled';
 } else if(a.type==='movement'){
  if(!['income','expense'].includes(a.kind))fail('Elegí el tipo de movimiento.');
  const value=amount(a.amount);if(value<=0)fail('El importe debe ser mayor a cero.');
  s.movements.push({id:crypto.randomUUID(),date:validDate(a.date),kind:a.kind,amount:value,concept:str(a.concept,200),method:method(a.method)});
 } else if(a.type==='redeem'){
  const c=s.clients.find(v=>v.id===a.id);if(!c||c.visits-c.redeemed<s.settings.goal)fail('Todavía no hay una recompensa disponible.');c.redeemed+=s.settings.goal;
 } else if(a.type==='settings'){
  const goal=Number(a.goal);if(!Number.isInteger(goal)||goal<2||goal>20)fail('La meta debe ser de 2 a 20 visitas.');
  s.settings={name:str(a.name,60),barber:str(a.barber,60),goal};
 } else fail('Acción no válida.');
 if(JSON.stringify(s).length>1500000)fail('Se alcanzó la capacidad de esta primera versión. Exportá tus datos.');
 return s;
}
export function demo():State {
 const d=today(),s=empty();s.settings={name:'Fortunato',barber:'Enzo',goal:8};
 s.clients=['Mateo Rodríguez','Lucas Fernández','Nicolás Gómez','Tomás Pérez','Santiago Díaz','Joaquín Ruiz','Emiliano Castro','Bruno Acosta'].map((name,i)=>({id:'c'+i,name,phone:'',email:'',notes:i===0?'Degradado bajo, mantener largo arriba.':'',consent:i!==5,visits:[7,3,8,5,2,4,6,3][i],redeemed:0,lastVisit:addDays(d,-[0,0,22,28,12,35,24,27][i])}));
 s.appointments=['09:00','10:00','11:30','14:00','15:30','17:00'].map((time,i)=>({id:'a'+i,clientId:'c'+i,date:d,time,service:services[i%3].name,duration:services[i%3].duration,price:services[i%3].price,status:i<2?'done':'confirmed',payment:i<2?'Efectivo':''}));
 s.movements=s.appointments.filter(a=>a.status==='done').map(a=>({id:a.id,date:d,kind:'income',amount:a.price,concept:a.service+' · '+s.clients.find(c=>c.id===a.clientId)!.name,method:a.payment,appointmentId:a.id}));
 s.movements.push({id:'e1',date:d,kind:'expense',amount:4500,concept:'Insumos de limpieza',method:'Efectivo'});return s;
}


