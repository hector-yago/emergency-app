# emergency-app (código de la app)

App Angular 22 (standalone, signals, PWA con service worker) de preparación y respuesta ante emergencias para un hogar urbano en Guadalajara (España). Funciona sin conexión y no tiene backend, cuentas ni telemetría. Descripción funcional completa en el [README de la raíz](../README.md).

## Requisitos
- Node 22+ y npm · Edge (para `iniciar.ps1` en Windows)

## Instalación y uso
```powershell
cd app
npm install
npm start            # servidor de desarrollo en http://localhost:4200/ (sin service worker)
```
Para probar la versión compilada y offline en Windows, usa `iniciar.ps1` desde la raíz del repositorio (sirve en `http://localhost:4300/`).

## Comandos (ejecutar en `app/`)
| Acción | Comando |
|---|---|
| Arrancar en desarrollo | `npm start` |
| Tests unitarios (Vitest) | `npm test` |
| Tests con cobertura | `npx ng test --watch=false --coverage` |
| Calidad (ESLint) | `npm run lint` |
| Construir | `npm run build` |
| E2E sin red (requiere build previo) | `npm run e2e` |
| Tests de los scripts de servidor | `npm run test:shell` |
| Sincronizar la versión | `npm run version:sync` |

## Estructura
```
app/
├─ src/app/
│  ├─ core/       modelos, kit, amenazas, emergencias, prep, store, content (contenido de seguridad)
│  ├─ screens/    prep, flow, planner, guides, settings, kits, map, tools…
│  └─ data/       datos estáticos (p. ej. servicios de OpenStreetMap)
├─ public/        iconos y favicon
└─ scripts/       servidor local, e2e sin red, datos OSM, versión
```

## Documentación
- [Requisitos](../docs/requisitos.md) · [Decisiones](../docs/decisiones.md) · [ADR](../docs/adr/)
- [Plan de pruebas](../docs/plan-pruebas.md) · [Seguridad](../docs/seguridad/informe-seguridad.md) · [Privacidad](../docs/privacidad.md)
- [Fuentes oficiales](../docs/fuentes-oficiales.md) · [Publicación](../docs/publicacion.md) · [Glosario](../docs/glosario.md)

## Qué no hace
- Sin backend, cuentas ni telemetría: los datos viven solo en el dispositivo.
- Sin botón de llamada directa: el 112 se muestra solo como información.
- No sustituye las indicaciones del 112, Protección Civil o ES-Alert.
