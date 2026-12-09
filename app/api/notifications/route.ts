import {applyAction,type State} from '../../../lib/model';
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
  const state=await getState(owner),locationIds=state.locations.length?state.locations.map(v=>v.id):[state.activeLocationId];
  for(const locationId of locationIds){
   const location=locationId===state.activeLocationId?state:structuredClone(state);if(location!==state)applyAction(location,{type:'switch-location',id:locationId});
   const existingIds=new Set(location.notifications.map(n=>n.id));
   const results=await processDueNotifications(location,new URL(req.url).origin);sent+=results.filter(v=>v.status==='sent').length;failed+=results.filter(v=>v.status==='failed').length;processed++;
   const added=location.notifications.filter(n=>!existingIds.has(n.id));
   if(added.length)await persistNotificationLogs(owner,locationId,added);
  }
 }
 return json({processed,sent,failed,at:new Date().toISOString()});
}

async function persistNotificationLogs(owner:string,locationId:string,logs:State['notifications']){
 if(!logs.length)return;
 await mutate(owner,state=>{
  const target=state.locations.find(v=>v.id===locationId),current=target?.data.notifications||state.notifications,ids=new Set(current.map(v=>v.id));
  const merged=[...logs.filter(v=>!ids.has(v.id)),...current].slice(0,500);
  if(target){target.data.notifications=merged;if(state.activeLocationId===target.id)state.notifications=merged;}else state.notifications=merged;
  return state;
 });
}

export const GET = run;
export const POST = run;
