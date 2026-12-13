# emergency-app

App de preparación y respuesta ante emergencias (apagón, inundación, incendio, ola de calor/frío, pandemia, desabastecimiento…), pensada para un hogar urbano en Guadalajara (España). Funciona **sin conexión** y tiene **modo ahorro de batería**.

- Plataformas: Windows (esta versión), iPhone y Android (después, con Capacitor). PWA Angular.
- Hogar parametrizable (adultos, jóvenes, niños, bebés, movilidad reducida, mascotas), vivienda (piso con planta o casa) y coche.
- **Tres modos con semáforo**: Preparación (verde), Alerta (ámbar: te pregunta qué ocurre) y Emergencia (rojo: pregunta qué ha pasado y guía por fases). El modo se cambia a mano.
- **Hoy** (solo seguir pasos) y **Planificar** (editar). Preparación va en 3 fases: 1 base del hogar, 2 material común (kits) y 3 revisión por emergencia; al completarlo todo muestra «Toda la información está completada».
- **Planificar**: cada emergencia tiene fases de alerta y de emergencia editables (cuántas, cuándo empiezan, qué tener en cuenta, pasos, material). Se pueden crear, editar, eliminar y quitar/añadir al plan (también las integradas). Cada emergencia define si hay que salir de casa y qué kit llevar; sin kit no se puede completar.
- Kits personalizables (Casa 72 h, Casa 2 semanas, Mochila ligera y los que crees): editar cantidades, ocultar, añadir elementos propios.
- 23 emergencias integradas, 28 guías y un catálogo de 34 plantas y setas (prioriza lo peligroso).
- **Avisar a la familia** con el menú de compartir del móvil (WhatsApp, Telegram, SMS…), sin servidor ni contactos: cuándo se propone el aviso (por fase y al elegir punto de encuentro) y el mensaje (con marcadores como `{nombre}`, `{modo}`, `{emergencia}`) son configurables. Puntos de encuentro por emergencia y tarjeta de emergencia por apartados.
- Linterna (pantalla; flash LED donde el navegador lo permite), brújula y tabla de temporizadores con iniciar, pausar y reiniciar: predefinidos (comida y agua, RCP/DEA, primeros auxilios, confinamiento) y propios.
- Mapa cercano sin conexión (servicios de OpenStreetMap: hospitales, farmacias, bomberos, desfibriladores, fuentes…).
- Cada ficha enlaza a su fuente oficial y muestra su nivel de verificación: ver [`docs/fuentes-oficiales.md`](docs/fuentes-oficiales.md).
- Datos solo en el dispositivo (localStorage). Copia JSON en Ajustes con alcance elegible: solo emergencias (fases definidas) o emergencias y datos de Hoy.

## Probar en Windows
Requisitos: Node 22+ y Edge.

```powershell
powershell -ExecutionPolicy Bypass -File .\iniciar.ps1
```

Compila la primera vez, arranca un servidor local en `http://localhost:4300/` (solo 127.0.0.1) y abre Edge como aplicación. Para **instalarla** con icono propio: en Edge, menú `…` → *Aplicaciones* → *Instalar este sitio como una aplicación*. Tras la primera carga funciona sin conexión (service worker). Usa siempre el mismo puerto: los datos pertenecen al origen `localhost:4300`.

Desarrollo (en `app/`): `npm start` (sin service worker), `npm run build`, `npm test`.
Pruebas con cobertura: `npx ng test --watch=false --coverage`.

## Instalar en iPhone o Android (sin tienda)
La web compilada se publica en GitHub Pages con `publicar-web.ps1` (solo la web, no el código). En el móvil: abre la dirección del sitio (HTTPS) en **Safari** (iPhone) o Chrome (Android), pulsa *Compartir → Añadir a pantalla de inicio* y ábrela desde el icono. Hace falta conexión la primera vez; después funciona sin conexión. Los datos del móvil son independientes de los del PC: usa *Ajustes → copia de datos* para pasarlos.

## Documentación
- Requisitos: [`docs/requisitos.md`](docs/requisitos.md) · análisis inicial: [`docs/analisis-requisitos.md`](docs/analisis-requisitos.md)
- Decisiones: [`docs/decisiones.md`](docs/decisiones.md) · [ADR](docs/adr/) · [Glosario](docs/glosario.md)
- Calidad y seguridad: [`docs/plan-pruebas.md`](docs/plan-pruebas.md) · [`docs/seguridad/informe-seguridad.md`](docs/seguridad/informe-seguridad.md) · [`docs/privacidad.md`](docs/privacidad.md)
- Publicación: [`docs/publicacion.md`](docs/publicacion.md) · código de la app y comandos: [`app/README.md`](app/README.md)
- Prototipos visuales: v1 [`prototipo.html`](docs/diseno/prototipo.html) y el último, [`prototipo-v4.html`](docs/diseno/prototipo-v4.html) (base del diseño actual).

## Qué no hace
- Sin backend, cuentas ni telemetría; los datos no salen del dispositivo.
- Sin botón de llamada directa: el 112 solo se muestra como información.
- Sin flash LED en iPhone (la linterna usa la pantalla).

> Contenido orientativo, pendiente de verificar con fuentes oficiales. No sustituye las indicaciones del 112, Protección Civil o ES-Alert.
