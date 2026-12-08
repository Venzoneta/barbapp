'use client';
import {FormEvent, useState} from 'react';
import {ArrowLeft, CheckCircle2, Eye, EyeOff, Scissors} from 'lucide-react';
import ThemeToggle from '../theme-toggle';
import './auth.css';

export default function AuthPage() {
  const [register, setRegister] = useState(false), [busy, setBusy] = useState(false), [error, setError] = useState(''), [showPassword, setShowPassword] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(''); setBusy(true);
    const values = Object.fromEntries(new FormData(event.currentTarget));
    if (register && values.password !== values.confirmPassword) { setError('Las contraseñas no coinciden.'); setBusy(false); return; }
    try {
      const response = await fetch('/api/auth', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({action: register ? 'register' : 'login', email: values.email, password: values.password, businessName: values.businessName})});
      const data = await response.json() as {error?: string};
      if (!response.ok) throw new Error(data.error || 'No pudimos completar la operación.');
      const returnTo = new URLSearchParams(window.location.search).get('returnTo');
      window.location.href = returnTo && returnTo.startsWith('/') && !returnTo.startsWith('//') ? returnTo : '/panel';
    } catch (e) { setError(e instanceof Error ? e.message : 'No pudimos completar la operación.'); setBusy(false); }
  }
  return <main className="auth-page"><div className="auth-top"><a href="/" className="auth-back"><ArrowLeft size={17}/> Volver a la demo</a><ThemeToggle compact/></div><section className="auth-shell"><div className="auth-brand"><div className="brand-icon"><Scissors size={25}/></div><span>barbapp</span></div><div className="auth-copy"><p className="auth-kicker">{register ? 'EMPEZÁ CON EL PIE DERECHO' : 'BIENVENIDO DE VUELTA'}</p><h1>{register ? 'Tu barbería, más simple.' : 'Entrá a tu espacio.'}</h1><p>{register ? 'Creá la cuenta de tu peluquería y empezá a ordenar turnos, clientes y caja.' : 'Gestioná la agenda de tu peluquería desde cualquier dispositivo.'}</p></div><div className="auth-card"><div className="auth-tabs"><button className={!register ? 'selected' : ''} onClick={()=>{setRegister(false);setError('')}}>Iniciar sesión</button><button className={register ? 'selected' : ''} onClick={()=>{setRegister(true);setError('')}}>Crear cuenta</button></div><form onSubmit={submit}>{register&&<label>Nombre de la peluquería<input name="businessName" required minLength={2} maxLength={80} placeholder="Ej. Fortunato" autoComplete="organization"/></label>}<label>Email<input name="email" type="email" required maxLength={200} placeholder="vos@ejemplo.com" autoComplete="email"/></label><label>Contraseña<div className="password-field"><input name="password" type={showPassword?'text':'password'} required minLength={8} maxLength={200} placeholder="Mínimo 8 caracteres" autoComplete={register?'new-password':'current-password'}/><button type="button" aria-label={showPassword?'Ocultar contraseña':'Mostrar contraseña'} onClick={()=>setShowPassword(v=>!v)}>{showPassword?<EyeOff size={18}/>:<Eye size={18}/>}</button></div></label>{register&&<label>Repetí la contraseña<input name="confirmPassword" type="password" required minLength={8} maxLength={200} placeholder="Volvé a escribirla" autoComplete="new-password"/></label>}{error&&<p className="auth-error" role="alert">{error}</p>}<button className="auth-submit" disabled={busy}>{busy ? 'Procesando…' : register ? 'Crear mi cuenta' : 'Ingresar a Barbapp'}</button></form><p className="auth-privacy"><CheckCircle2 size={16}/> Tus datos quedan protegidos y separados de otras peluquerías.</p></div><p className="auth-foot">Al continuar aceptás usar Barbapp para administrar tu negocio.</p></section></main>;
}
