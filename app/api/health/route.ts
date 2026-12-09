import {ensureSchema} from '../../../lib/postgres';
import {json} from '../../../lib/server';

export async function GET() {
 try {
  await ensureSchema();
  return json({ok:true,database:'connected',at:new Date().toISOString()});
 } catch {
  return json({ok:false,error:'Base de datos no disponible.'},503);
 }
}
