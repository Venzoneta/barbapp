import {env} from 'cloudflare:workers';
import {getState,mutate,json} from '../../../lib/server';
import {processDueNotifications} from '../../../lib/notifications';

export async function POST(req:Request){
 const expected=(env as any).NOTIFICATIONS_CRON_SECRET as string|undefined;
 const provided=(req.headers.get('authorization')||'').replace(/^Bearer /,'');
 if(!expected||provided!==expected)return json({error:'No autorizado.'},401);
 const rows=await env.DB!.prepare('SELECT owner FROM studios').all<{owner:string}>();
 let processed=0,sent=0,failed=0;
 for(const row of rows.results||[]){
  const state=await getState(row.owner),existingIds=new Set(state.notifications.map(n=>n.id));
  const results=await processDueNotifications(state,new URL(req.url).origin);sent+=results.filter(v=>v.status==='sent').length;failed+=results.filter(v=>v.status==='failed').length;processed++;
  const added=state.notifications.filter(n=>!existingIds.has(n.id));
  if(added.length)await mutate(row.owner,current=>{const ids=new Set(current.notifications.map(n=>n.id));current.notifications=[...added.filter(n=>!ids.has(n.id)),...current.notifications].slice(0,500);return current;});
 }
 return json({processed,sent,failed,at:new Date().toISOString()});
}
