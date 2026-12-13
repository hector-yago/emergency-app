# emergency-app

- perfil: web-spa · estándares: v0.2.0
- Contexto: proyecto **nuevo** y **personal**. Preparación y respuesta ante emergencias para un hogar urbano en Guadalajara (España), 100 % offline, con modo ahorro de batería. Windows, iPhone 17, Android. Fase 2: versión de escritorio evaluable en `app/`.

## Stack y comandos
- Angular 22 (standalone, signals, PWA con ngsw), Vitest. Sin backend, cuentas ni telemetría. Capacitor (iOS/Android) después.
- Arranque `iniciar.ps1`; en `app/`: `npm test`, `npm run lint` (pasarlo antes de entregar), `npm run build` + `npm run e2e` (sin red), `npm run test:shell`; publicar con `publicar-web.ps1`.
- Estructura: `app/src/app/core` (modelos, kit, amenazas, emergencias, prep, store, content…) y `screens/` (prep, flow, planner, guides, settings, kits). Contenido de seguridad nuevo → `core/content.ts`.
- Textos de interfaz en `app/src/i18n/es.json` con `t('área.pantalla.elemento')` (`core/i18n.ts`); colores y tamaños en `app/design-tokens.json` → `npm run tokens` genera `src/tokens.css` (sin literales de color). El contenido de seguridad con fuente (`core/content.ts`, `threats.ts`, `library.ts`, `plants.ts`, temporizadores de `tools.ts`) se queda en `core/` con sus `refs`.
- Iconos: solo del catálogo `app/icons.json` (`npm run icons` → `core/icons.ts`) con `<app-ic>`; sin emoji en la interfaz (solo el que escribe el usuario). Esquema de datos versionado en `core/migrations.ts` (un paso N→N+1 por cambio, con fixture).

## Excepciones y decisiones cerradas (detalle en `docs/decisiones.md`)
- **Sin botón de llamada directa**: el 112 solo como información.
- En Alerta/Emergencia (Hoy) **no se muestran fuentes, verificación ni avisos de contenido**; siguen en Guías.
- Modo ahorro de batería: negro puro, sin animaciones ni imágenes, texto grande, solo lo crítico.
- **Excepción cerrada (2026-12-13, `privacidad-rgpd`)**: la importación solo **reemplaza** el alcance elegido, sin fusionar.
- **Excepción cerrada (accesibilidad)**: objetivos táctiles ≥ 48 px (el estándar pide 44 px en móvil y 24 px en escritorio) porque se usa con estrés y manos temblorosas.
- Publicación: solo la web compilada en `gh-pages`; código, `docs/` y `CLAUDE.md` no se suben (`docs/publicacion.md`).

## Reglas propias
- UI y contenido en castellano; código en inglés. Calidad: cobertura ≥ 70 %, 0 críticas/vulnerabilidades.
- Toda ficha de seguridad/médica lleva `refs` a `SOURCES` (fuente y fecha) o «sin fuente oficial»/«a contrastar»; no subir a «leída» sin leer el documento (`docs/fuentes-oficiales.md`).
- Datos personales nunca en repo ni contenido base; ejemplos ficticios; finalidad y retención en `docs/privacidad.md`. `GUÍA DE SUPERVIVENCIA.docx` es material personal, no fuente validada.
- Docs en `docs/` en castellano; ADR en `docs/adr/NNNN-titulo.md`.
