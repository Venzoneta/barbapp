# Barbapp

Primera versión funcional para gestión de barberías. Fortunato es una demostración en memoria; no modifica los datos reales. Cada cuenta autenticada tiene un espacio independiente guardado en D1. La publicación inicial es privada para el propietario.

## Incluido

- Agenda diaria para un barbero, alta y cancelación de turnos, prevención de superposiciones.
- Clientes con teléfono, email, preferencias y consentimiento.
- Cobro registrado, visita de fidelización y actualización del último corte en una sola escritura atómica.
- Meta de fidelización configurable y canje de sellos.
- Ingresos, egresos, balance y exportación JSON.
- Detección de clientes con al menos 21 días sin corte y sin próximo turno.
- Vista previa del mensaje para WhatsApp y email. No se envían mensajes.

## Límites de esta versión

Una agenda por cuenta; aún no hay equipos, reserva pública, edición de clientes, suscripciones ni cobro electrónico. Los canales de mensajería y su ejecución programada no están conectados. No está listo para comercialización masiva. La tarjeta registra el canje, sin aplicar descuentos automáticamente. Los servicios iniciales son fijos; el precio puede modificarse al agendar. Moneda ARS y zona horaria Buenos Aires.

El estado de cada barbería se almacena en un documento con versión, comparación y actualización atómica; límite de 1,5 MB por cuenta. Para escalar corresponde separar las entidades en tablas, agregar membresías y permisos, onboarding, auditoría, copias de seguridad y facturación. El aislamiento usa el identificador autenticado provisto por Sites, nunca un ID elegido por el navegador.

## Desarrollo y validación

`npm run dev` inicia la vista previa. `npm run build` genera el Worker. `npx tsc --noEmit` comprueba tipos. `node --test tests/model.test.mjs` comprueba reglas del negocio. `tests/api.mjs` prueba exclusivamente el Worker local compilado en el puerto 8787, con identidades de prueba: persistencia, aislamiento, rechazo anónimo, protección de origen y cobros concurrentes. No ejecutar contra producción.

Las migraciones están en `drizzle/`. Los datos de prueba se crean únicamente en la base local y no se publican. La publicación utiliza el flujo de Sites y conserva el acceso privado. Fuentes tipográficas externas: Google Fonts; el diseño tiene fuentes alternativas locales.
