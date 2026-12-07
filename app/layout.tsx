import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {title:'Barbapp · Fortunato',description:'Tu barbería, en orden. Agenda, clientes, fidelización y caja.'};
export default function Layout({children}:Readonly<{children:React.ReactNode}>){return <html lang="es"><body>{children}</body></html>}
