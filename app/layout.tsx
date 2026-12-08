import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Barbapp · Fortunato',description:'Tu barbería, en orden. Agenda, clientes, fidelización y caja.'};
export default function Layout({children}:Readonly<{children:React.ReactNode}>){return <html lang="es"><body><script dangerouslySetInnerHTML={{__html:"try{var t=localStorage.getItem('barbapp-theme');if(t)document.documentElement.dataset.theme=t}catch(e){}"}} />{children}</body></html>}
