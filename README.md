# Barbapp

Aplicación mobile web para gestionar barberías. Fortunato es una demostración; cada cuenta autenticada tiene un espacio independiente. La rama `main` conserva el despliegue de Sites y la rama `vercel-migration` prepara el mismo producto para Vercel con Postgres.

## Incluido

- Agenda diaria, semanal y mensual, alta, cancelación, reprogramación y prevención de superposiciones.
- Multi-sucursal con agenda, equipo, caja, servicios y reservas separados por local.
- Reservas online con selección de sucursal, servicio, profesional, fecha y horario.
- Profesionales con horarios, descansos, comisión, activación y fotos.
- Clientes con teléfono, email, preferencias y consentimiento.
- Cobro registrado, visita de fidelización y actualización del último corte en una sola escritura atómica.
- Meta de fidelización configurable y canje de sellos.
- Ingresos, egresos, balance y exportación JSON.
- Detección de clientes con retorno pendiente y sin próximo turno.
- Avisos automáticos para confirmación, recordatorio, retorno, cancelación y reprogramación.
- WhatsApp vía Twilio y email vía Resend, con historial de entregas y un sweep diario de avisos compatible con Vercel Hobby.
- Registro e inicio de sesión por peluquería, sesiones persistentes y cierre de sesión.
- Modo oscuro persistente en el panel y en la experiencia de reserva pública.
- Recorrido separado para clientes (`/reservar/[slug]`) y dueños (`/panel`); la raíz ofrece una entrada simple para elegir cada recorrido.
- La reserva pública está optimizada mobile-first: acciones grandes, selección de horarios táctil, encabezado compacto y menos contenido secundario en pantallas pequeñas.

## Límites de esta versión

Las credenciales de Twilio, Resend y el secreto del cron deben cargarse en el entorno de producción para activar envíos reales. Las confirmaciones, cancelaciones y reprogramaciones son transaccionales; los recordatorios y avisos de retorno solo se envían cuando el cliente dio consentimiento. Todavía faltan roles avanzados, suscripciones, facturación de Barbapp y cobro electrónico de señas. La tarjeta registra el canje, sin aplicar descuentos automáticamente. Moneda ARS y zona horaria Buenos Aires.

El estado de cada barbería se almacena en un documento con versión, comparación y actualización atómica; límite de 1,5 MB por cuenta. Para escalar corresponde separar las entidades en tablas, agregar membresías y permisos, onboarding, auditoría, copias de seguridad y facturación. El aislamiento usa el identificador autenticado provisto por Sites, nunca un ID elegido por el navegador.

## Desarrollo y validación

`npm run dev` y `npm run build` usan Next.js en la rama de Vercel. En `main`, el flujo Cloudflare se conserva en `npm run dev:cloudflare`, `npm run build:cloudflare` y `npm run start:cloudflare`. `npx tsc --noEmit` comprueba tipos. `node --test tests/model.test.mjs` comprueba reglas del negocio. `tests/api.mjs` prueba exclusivamente el Worker local compilado en el puerto 8787, con identidades de prueba: persistencia, aislamiento, rechazo anónimo, protección de origen y cobros concurrentes. No ejecutar contra producción.

Las migraciones históricas de D1 están en `drizzle/`. Para Vercel, `scripts/migrate-postgres.mjs` crea las tablas de Postgres/Neon y `vercel.json` programa el cron diario a las 12:00 UTC. Para configurar notificaciones, copiar `.env.example` como referencia y cargar los valores mediante variables secretas; usar `CRON_SECRET` para que Vercel autorice el sweep. La ruta `/api/health` permite comprobar rápidamente que la aplicación puede conectarse a Postgres. Fuentes tipográficas externas: Google Fonts; el diseño tiene fuentes alternativas locales.

## GitHub y Vercel

El repositorio puede subirse a GitHub como privado. `.gitignore` excluye dependencias, builds, estado local, archivos `.env` y claves. Antes de hacer el primer push, comprobar que solo se publiquen `.env.example` y el código fuente.

La rama `vercel-migration` reemplaza D1 por Postgres/Neon usando `DATABASE_URL`, adapta las rutas de reservas y avisos al runtime Node de Next.js y reemplaza el cron de Workers por Vercel Cron. En Vercel Hobby, el cron se ejecuta diariamente a las 12:00 UTC (09:00 de Buenos Aires). Antes del primer despliegue, crear una base Neon/Postgres, cargar `DATABASE_URL` y ejecutar `npm run db:migrate:postgres` una vez. También cargar `CRON_SECRET`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_FROM`, `RESEND_API_KEY` y `NOTIFICATIONS_FROM_EMAIL` para los avisos reales. En Twilio, el valor `TWILIO_WHATSAPP_FROM` debe ser el remitente aprobado o el número del Sandbox; en Resend, `NOTIFICATIONS_FROM_EMAIL` debe pertenecer a un dominio verificado. El dueño puede definir otro remitente verificado y nombre desde Reservas online. El panel privado está en `/panel`; `/auth` registra e inicia sesión para dueños; las tablas `auth_users` y `auth_sessions` se crean automáticamente al primer acceso y las contraseñas se almacenan con scrypt. Las reservas públicas funcionan de forma independiente en `/reservar/[slug]`. Para una vista previa en Vercel se puede habilitar explícitamente `BARBAPP_DEMO_MODE=true` junto con `BARBAPP_DEMO_OWNER_ID`; esa opción es solo para demo.
## Identidad visual

La interfaz usa la paleta Barbapp con una proporción visual 60/30/10: Marfil Antiguo `#EEE3CC` como base, Negro Piano `#151515` para la estructura y Turquesa Surf `#00C2B5` para acentos y acciones. El dueño puede personalizar el color principal y de acento de su página pública de reservas desde el panel.
