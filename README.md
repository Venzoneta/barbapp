# Barbapp

Aplicación mobile web para gestionar barberías. Fortunato es una demostración en memoria; no modifica los datos reales. Cada cuenta autenticada tiene un espacio independiente guardado en D1.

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
- Integración preparada para WhatsApp vía Twilio y email vía Resend, con historial de entregas y cron cada 15 minutos.

## Límites de esta versión

Las credenciales de Twilio, Resend y el secreto del cron deben cargarse en el entorno de producción para activar envíos reales. Todavía faltan roles avanzados, suscripciones, facturación de Barbapp y cobro electrónico de señas. La tarjeta registra el canje, sin aplicar descuentos automáticamente. Moneda ARS y zona horaria Buenos Aires.

El estado de cada barbería se almacena en un documento con versión, comparación y actualización atómica; límite de 1,5 MB por cuenta. Para escalar corresponde separar las entidades en tablas, agregar membresías y permisos, onboarding, auditoría, copias de seguridad y facturación. El aislamiento usa el identificador autenticado provisto por Sites, nunca un ID elegido por el navegador.

## Desarrollo y validación

`npm run dev` inicia la vista previa. `npm run build` genera el Worker. `npx tsc --noEmit` comprueba tipos. `node --test tests/model.test.mjs` comprueba reglas del negocio. `tests/api.mjs` prueba exclusivamente el Worker local compilado en el puerto 8787, con identidades de prueba: persistencia, aislamiento, rechazo anónimo, protección de origen y cobros concurrentes. No ejecutar contra producción.

Las migraciones están en `drizzle/`. Los datos de prueba se crean únicamente en la base local y no se publican. La publicación utiliza el flujo de Sites. Para configurar notificaciones, copiar `.env.example` como referencia y cargar los valores mediante variables secretas del Site; nunca subir claves al repositorio. Fuentes tipográficas externas: Google Fonts; el diseño tiene fuentes alternativas locales.

## GitHub y Vercel

El repositorio puede subirse a GitHub como privado. `.gitignore` excluye dependencias, builds, estado local, archivos `.env` y claves. Antes de hacer el primer push, comprobar que solo se publiquen `.env.example` y el código fuente.

La versión actual está preparada para Cloudflare Workers y D1: usa el binding `DB`, el módulo `cloudflare:workers` y un cron de Workers para los avisos. Por eso una importación directa en Vercel no es compatible con la persistencia y las APIs actuales. Para usar Vercel hay que hacer una migración específica a una base compatible (por ejemplo Postgres/Neon), adaptar las rutas de API y reemplazar el cron de Workers por Vercel Cron. Mientras tanto, la publicación funcional continúa en Barbapp Sites.
