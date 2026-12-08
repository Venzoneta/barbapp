import {NextResponse} from 'next/server';
import {cookies} from 'next/headers';
import {randomUUID} from 'node:crypto';
import {createAuthSession, createUser, deleteAuthSession, findUserByEmail, mutate} from '../../../lib/postgres';
import {getChatGPTUser} from '../../chatgpt-auth';
import {hashPassword, hashSessionToken, newSessionToken, normalizeEmail, SESSION_COOKIE, SESSION_MAX_AGE, verifyPassword} from '../../../lib/auth';

export const runtime = 'nodejs';

const cookieOptions = {httpOnly: true, sameSite: 'lax' as const, secure: process.env.NODE_ENV === 'production', path: '/', maxAge: SESSION_MAX_AGE};
const publicUser = (user: {userId: string; displayName: string; email: string}) => ({userId: user.userId, displayName: user.displayName, email: user.email});

export async function GET() {
  const user = await getChatGPTUser();
  return user ? NextResponse.json(publicUser(user)) : NextResponse.json({error: 'No hay una sesión activa.'}, {status: 401});
}

export async function POST(request: Request) {
  try {
    const body = await request.json() as {action?: string; email?: unknown; password?: unknown; businessName?: unknown; displayName?: unknown};
    const action = body.action === 'register' ? 'register' : 'login';
    const email = normalizeEmail(body.email);
    const password = typeof body.password === 'string' ? body.password : '';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return NextResponse.json({error: 'Ingresá un email válido.'}, {status: 400});
    if (password.length < 8 || password.length > 200) return NextResponse.json({error: 'La contraseña debe tener entre 8 y 200 caracteres.'}, {status: 400});
    let user = await findUserByEmail(email);
    if (action === 'register') {
      const displayName = String(body.businessName ?? body.displayName ?? '').trim();
      if (displayName.length < 2 || displayName.length > 80) return NextResponse.json({error: 'Ingresá el nombre de la peluquería.'}, {status: 400});
      if (user) return NextResponse.json({error: 'Ya existe una cuenta con ese email.'}, {status: 409});
      user = await createUser({id: randomUUID(), email, password_hash: hashPassword(password), display_name: displayName});
      await mutate(user.id, state => { state.settings.name = displayName; state.settings.barber = 'Mi agenda'; if (state.locations[0]) { state.locations[0].name = displayName; state.locations[0].data.settings.name = displayName; } return state; });
    } else {
      if (!user || !verifyPassword(password, user.password_hash)) return NextResponse.json({error: 'Email o contraseña incorrectos.'}, {status: 401});
    }
    const token = newSessionToken();
    await createAuthSession(hashSessionToken(token), user.id, Date.now() + SESSION_MAX_AGE * 1000);
    const response = NextResponse.json(publicUser({userId: user.id, email: user.email, displayName: user.display_name}), {status: action === 'register' ? 201 : 200});
    response.cookies.set(SESSION_COOKIE, token, cookieOptions);
    return response;
  } catch (error) {
    const message = error instanceof Error ? error.message : 'No pudimos iniciar sesión.';
    return NextResponse.json({error: message}, {status: 500});
  }
}

export async function DELETE() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteAuthSession(hashSessionToken(token));
  const response = NextResponse.json({ok: true});
  response.cookies.set(SESSION_COOKIE, '', {...cookieOptions, maxAge: 0});
  return response;
}
