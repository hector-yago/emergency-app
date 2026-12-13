# emergency-app

- perfil: web-spa · estándares: v0.2.0

- Proyecto **nuevo** y **personal**. App de preparación y respuesta ante emergencias para un hogar urbano en Guadalajara (España), 100 % offline y con modo ahorro de batería. Plataformas: Windows, iPhone 17, Android.

## Estado
- Fase 2: primera versión de escritorio (Windows) evaluable en `app/` (Angular 22, standalone, signals, PWA). Análisis en `docs/analisis-requisitos.md`; diseño actual basado en `docs/diseno/prototipo-v4.html`. Arranque: `iniciar.ps1`.

## Estructura de `app/src/app`
- `core/`: `models.ts`, `kit.ts` (cálculo del kit, funciones puras), `threats.ts` (catálogo base de amenazas y pasos), `emergencies.ts` (emergencias = catálogo + ediciones del usuario + propias; fases de alerta y de emergencia), `prep.ts` (3 fases de Preparación, todo derivado del estado), `library.ts` (guías), `content.ts` (textos comunes y adaptación al hogar), `store.ts` (estado + localStorage, `normalize` valida datos importados, exportar/importar con alcance), `ui.ts` (estado de interfaz).
- `core/sources.ts` (registro de fuentes con nivel de verificación), `core/plants.ts` (catálogo plantas/setas), `core/geo.ts` y `data/osm-data.ts` (mapa; generado con `scripts/osm-*.mjs`, datos ODbL con atribución).
- `screens/`: `prep` (Hoy en Preparación, fases 1-2-3), `flow` (Hoy en Alerta/Emergencia, solo lectura), `planner` (Planificar: único sitio donde se editan las fases), `guides` (biblioteca, mapa, plantas, útiles), `settings` (ahorro de batería, copia de datos), `kits`. Plantillas inline. Mapa y plantas se cargan con `@defer`.
- Navegación: 3 pestañas (Hoy, Planificar, Guías) + Ajustes en la cabecera; menú abajo en móvil y lateral en escritorio. Enlaces directos: `/#plan`, `/#guias/map`…
- **Regla de contenido**: toda ficha de seguridad lleva `refs` a `SOURCES` o queda marcada «sin fuente oficial». No subir el nivel a «leída» sin haber leído el documento. Estado actual en `docs/fuentes-oficiales.md`.
- Tests: `*.spec.ts` (Vitest). Nuevo contenido de seguridad → `content.ts`, siempre con fuente.
- Análisis estático: `npm run lint` en `app/` (ESLint + angular-eslint, config de `templates/`); pasarlo antes de entregar. Análisis de seguridad: `npm audit` en `publicar-web.ps1`.

## Decisiones cerradas
- PWA **Angular** offline primero (service worker ngsw: ficheros con hash cache-first y navegación/`index.html` en «freshness» = red primero con caché de respaldo; no se escribe SW propio; e2e sin red: `npm run e2e` tras `npm run build`; shell: `npm run test:shell`); Capacitor (iOS/Android) después. Sin backend, cuentas ni telemetría.
- Enfoque: quedarse en casa primero + plan familiar; huida corta y asistida (movilidad reducida, vida urbana).
- Hogar parametrizable (adultos, jóvenes, niños, bebés, movilidad reducida, mascotas), vivienda **genérica** (piso con planta, o casa/chalet) y coche. Los valores por defecto y los ejemplos nunca reflejan datos de la familia del autor. Kits personalizables.
- Teléfono de emergencias 112 solo como información: **sin botón de llamada directa** (decisión del usuario).
- **Tres modos con semáforo** (Preparación verde, Alerta ámbar, Emergencia rojo), cambio manual. Alerta y Emergencia preguntan primero el tipo de emergencia.
- **Dos niveles**: *Planificar* edita (fases, cuándo empiezan, qué tener en cuenta, pasos, material; emergencias propias con icono y título); *Hoy* solo sigue pasos y marca avance. La base del hogar vive en Hoy (Preparación, fase 1).
- Preparación en 3 fases (base del hogar → material común → por emergencia); se puede ir atrás/adelante; al 100 % se muestra «Toda la información está completada».
- Copia de datos con alcance: solo emergencias (sin datos personales) o también los datos de Hoy. El ahorro de batería no se importa. **Excepción cerrada (2026-12-13, `privacidad-rgpd`)**: la importación solo **reemplaza** el alcance elegido, sin opción de fusionar (fusionar emergencias editadas y marcas de avance en un hogar único genera conflictos difíciles de explicar).
- **Planificar** tiene dos pestañas: *Emergencias* (añadir, editar, eliminar y quitar/añadir al plan, tanto las de «Mi plan» como las «Otras»; las integradas eliminadas se pueden restaurar) y *Kits* (los 3 integrados + kits propios a partir de una plantilla).
- **Salir de casa**: cada emergencia es configurable (si hace falta salir, texto y kit a llevar). Si hace falta salir y no hay kit elegido, la emergencia **no se puede completar** en Preparación (fase 3).
- En Alerta/Emergencia (Hoy) **no se muestran fuentes, verificación ni avisos de contenido**: estorban en una emergencia. Las fuentes siguen en Guías.
- Teléfonos útiles solo en Guías (texto, el número siempre en una sola línea, sin llamada).
- **Linterna y brújula** (Herramientas): una web instalada en iPhone **no puede encender el flash LED**; la linterna ilumina con la pantalla (y la mantiene encendida) y usa el LED solo donde el navegador lo permite (Android/Chrome). La brújula usa el sensor de orientación (en iPhone pide permiso expreso; `webkitCompassHeading`) y da el norte magnético. El LED en iPhone solo será posible con la app nativa (Capacitor). Guías prácticas, Mapa y Plantas están marcadas «Pendiente de revisar».
- **Compartir con la familia (decisión del usuario)**: sin servidor ni cuentas. «Avisar a la familia» prepara un mensaje y lo abre por **SMS, WhatsApp o Telegram** (o se copia); no inicia la emergencia en otro dispositivo, cada persona la activa en el suyo. Instalar la app en los móviles de la familia: después, con Capacitor.
- **Avisos** (`core/notify.ts`): se comparten con el **menú de compartir del móvil** (Web Share API: el usuario elige WhatsApp, Telegram, SMS…); sin menú (PC) se ofrecen enlaces de WhatsApp, Telegram y SMS con el mensaje escrito, y siempre «Copiar mensaje». **Sin contactos ni grupos de Telegram** (el usuario los descartó tras probarlo). *Cuándo*: por fase (casilla «avisar al llegar a esta fase»; por defecto la primera de cada modo) y por emergencia (al elegir punto de encuentro). *Qué mensaje*: plantillas en Planificar › Avisos y mensaje propio opcional por fase/emergencia, con marcadores `{nombre} {modo} {emergencia} {fase} {punto}`. Tu nombre se pide en Hoy › Fase 1 › Puntos de encuentro.
- **Puntos de encuentro** (varios, con indicaciones) y tu nombre viven en Hoy › Preparación › Fase 1. Cada emergencia propone sus puntos en Planificar; al decidir si salir se elige entre todos (los propuestos primero). Tu nombre se pide para firmar los avisos.
- **Tarjeta de emergencia** por apartados (datos personales, salud, sanidad y seguro, contactos, otros). Puntos, tarjeta y nombre son datos personales: solo en el dispositivo y solo en la copia completa, nunca en «solo emergencias».
- **Temporizadores** en Herramientas: una tabla (Nombre · Tiempo restante · Iniciar/Pausar/Reiniciar) con predefinidos (comida y agua, RCP/DEA de 2 min, primeros auxilios, confinamiento) y propios. El confinamiento nuclear (48 h) no tiene cifra oficial para la población: CDC recomienda ≥ 24 h y el Plan Básico de Emergencia Nuclear contempla hasta 2 días; manda Protección Civil. Sin mensajes de relleno («escribe solo lo imprescindible», «ajusta las cantidades»…).
- Quitadas a petición del usuario: pantalla «Fuentes y verificación» y «Acerca de» (las fuentes siguen en cada ficha).

## Publicación (iPhone / Android sin tienda)
- **Solo se publica la web compilada** en la rama `gh-pages` del repositorio (GitHub Pages, repo público). El código fuente, `docs/`, `CLAUDE.md` y el `.docx` personal **no se suben** (decisión del usuario); `main` conserva solo el README inicial.
- Se publica con `publicar-web.ps1` (compila con `--base-href /<repo>/`, sube con identidad noreply, sin tu correo). `-SoloCompilar` solo compila.
- git usa `http.sslBackend=schannel` (almacén de Windows); nunca desactivar la verificación SSL.
- `publicar-web.ps1` ejecuta `npm audit` (alto/crítico) y un escáner de secretos (gitleaks si está instalado; si no, patrones básicos) antes de publicar. Sin CI mientras el código fuente no se suba; si se sube, añadir workflow con ambos controles.
- Los datos del móvil son independientes de los del PC (otro origen): se pasan con la copia JSON.

## Reglas
- Idioma: contenido y UI en castellano; código e identificadores en inglés.
- Contenido de seguridad/médico: cada ficha con **fuente y fecha de revisión**; fuentes oficiales (Protección Civil, 112, Cruz Roja, AEMET, Sanidad/OMS, CSN). Lo no verificado se marca «a contrastar».
- **Datos personales**: nunca en el repo ni en el contenido base (nombres de familiares, teléfonos, direcciones, datos médicos). Solo en el dispositivo; ejemplos siempre ficticios. Finalidad, base legal y retención de cada dato en `docs/privacidad.md`; texto breve en Ajustes › Privacidad.
- La guía `GUÍA DE SUPERVIVENCIA.docx` es material personal de partida, no fuente validada; no replicar nombres de personas.
- Modo ahorro de batería: negro puro, sin animaciones ni imágenes, texto grande, solo lo crítico.
- Accesibilidad: objetivos táctiles ≥ 48 px, contraste AA, lenguaje simple.
- Calidad (por defecto del usuario): cobertura ≥ 70 %, 0 críticas/vulnerabilidades.
- Documentación en `docs/` en castellano; ADR en `docs/adr/NNNN-titulo.md`.
