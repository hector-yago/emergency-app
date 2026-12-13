# 0001. Decisiones heredadas del perfil web-spa

- **Estado**: aceptado
- **Fecha**: 2026-11-06 (decisiones cerradas en `docs/analisis-requisitos.md` §10; formalizado el 2026-12-13, tarea 864 del hub)

## Contexto
App personal de preparación y respuesta ante emergencias para un hogar urbano, que debe funcionar sin red y en Windows, iPhone y Android sin tienda de aplicaciones. El perfil `web-spa` de los estándares (v0.2.0) fija el punto de partida.

## Opciones consideradas
| Opción | Coste / consecuencias |
|---|---|
| A. PWA Angular offline primero (standalone, signals, service worker ngsw) | Una sola base de código; sin tienda; iOS puede purgar datos tras semanas sin uso y no permite el flash LED |
| B. App nativa desde el inicio (Capacitor) | Acceso a flash y notificaciones locales, pero requiere cuentas de desarrollador y firma desde el primer día |
| C. Web con backend y cuentas | Sincronización entre familiares, pero servidor, coste, datos personales fuera del dispositivo y fallo sin red |

## Decisión
Se elige **A**, con Capacitor (iOS/Android) como paso posterior:
- Angular con componentes standalone y signals; plantillas inline; Vitest para tests.
- Offline total: service worker de Angular (no se escribe uno propio); ficheros con hash cache-first y navegación en «freshness» (red primero, caché de respaldo).
- **Sin backend, cuentas ni telemetría**; los datos viven solo en el dispositivo (localStorage) con exportar/importar JSON, por la posible purga de iOS (`storage.persist` solicitado).
- Hogar parametrizable, vivienda genérica y kits personalizables; los ejemplos y valores por defecto nunca reflejan datos reales.
- Contenido de seguridad con fuente y fecha de revisión (`docs/fuentes-oficiales.md`).

## Consecuencias
- Se gana: funcionamiento sin red, privacidad por diseño y coste cero de servidor.
- Se asume: sin sincronización entre familiares (se avisa con el menú de compartir del móvil); en iPhone la linterna usa la pantalla hasta que exista la app nativa; los datos del móvil son independientes de los del PC y se pasan con la copia.
- Pendiente: Capacitor, cifrado opcional con PIN y recordatorios locales.
