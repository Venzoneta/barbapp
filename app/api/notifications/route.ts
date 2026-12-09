import {getState,mutate,json} from '../../../lib/server';
import {processDueNotifications} from '../../../lib/notifications';
import {listOwners} from '../../../lib/postgres';

async function run(req:Request){
 // Vercel sends its cron credential in Authorization: Bearer <CRON_SECRET>.
 // Keep the legacy variable as a fallback so existing deployments keep working.
 const expected=process.env.CRON_SECRET || process.env.NOTIFICATIONS_CRON_SECRET;
 const provided=(req.headers.get('authorization')||'').replace(/^Bearer /,'');
 if(!expected||provided!==expected)return json({error:'No autorizado.'},401);
 let processed=0,sent=0,failed=0;
 for(const owner of await listOwners()){
  const state=await getState(owner),existingIds=new Set(state.notifications.map(n=>n.id));
  const results=await processDueNotifications(state,new URL(req.url).origin);sent+=results.filter(v=>v.status==='sent').length;failed+=results.filter(v=>v.status==='failed').length;processed++;
  const added=state.notifications.filter(n=>!existingIds.has(n.id));
  if(added.length)await mutate(owner,current=>{const ids=new Set(current.notifications.map(n=>n.id));current.notifications=[...added.filter(n=>!ids.has(n.id)),...current.notifications].slice(0,500);return current;});
 }
 return json({processed,sent,failed,at:new Date().toISOString()});
}

export const GET = run;
export const POST = run;
