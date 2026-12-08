'use client';
import {Moon, Sun} from 'lucide-react';
import {useEffect, useState} from 'react';

export default function ThemeToggle({compact = false}: {compact?: boolean}) {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const saved = localStorage.getItem('barbapp-theme');
    const next = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    setDark(next);
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  }, []);
  function toggle() {
    const next = !dark;
    setDark(next);
    localStorage.setItem('barbapp-theme', next ? 'dark' : 'light');
    document.documentElement.dataset.theme = next ? 'dark' : 'light';
  }
  return <button className={compact ? 'theme-toggle compact' : 'theme-toggle'} onClick={toggle} aria-label={dark ? 'Usar modo claro' : 'Usar modo oscuro'} title={dark ? 'Modo claro' : 'Modo oscuro'}>{dark ? <Sun size={18}/> : <Moon size={18}/>} {!compact && <span>{dark ? 'Claro' : 'Oscuro'}</span>}</button>;
}
