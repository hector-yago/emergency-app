# Plan de pruebas — emergency-app

Origen: tarea 864 del hub (2026-12-13). Casos trazados a `docs/requisitos.md`. Los automáticos están en `app/src/app/**/*.spec.ts` (Vitest, `npm test` en `app/`); los manuales, en la sección 3.

## 1. Entorno, datos y criterios
- Entorno: Windows (Chrome/Edge) para automáticos y e2e; iPhone 17 (Safari y PWA instalada) y Android (Chrome) para los manuales.
- Datos: ficticios; nunca datos reales de la familia.
- Entrada: `npm run lint` limpio y `npm run build` correcto. Salida: automáticos en verde, manuales críticos (M-01…M-05) sin fallo y riesgos de la sección 4 aceptados.
- Mandatos: `npm test`, `npm run lint`, `npm run e2e` (tras `build`), `npm run test:shell`. Resultados no ejecutados en esta tarea; se registrarán al ejecutarlos.

## 2. Casos automáticos
| ID caso | Req | Nivel | Precondición | Pasos/Entrada | Resultado esperado | Auto? |
|---|---|---|---|---|---|---|
| T-01 | RF2 | Unitario | `kit.spec.ts` | Calcular agua y elementos con distinto hogar, vivienda y coche | 3,5 L/persona/día; elementos añadidos según hogar; mochila solo ligera | Sí |
| T-02 | RF2b | Unitario | `kit.spec.ts`, `kits-leave.spec.ts` | Editar cantidad, ocultar, añadir, eliminar kit | Se respetan; el progreso solo cuenta visibles; eliminar limpia datos | Sí |
| T-03 | RF1, RF12 | Unitario | `emergencies.spec.ts` | Catálogo + ediciones + propias | Una emergencia por amenaza; «Antes» = alerta; ediciones sustituyen | Sí |
| T-04 | RF11 | Unitario | `prep.spec.ts` | Completar fases 1-3 y reabrir | Avance y 100 % correctos; cambiar algo anterior reabre | Sí |
| T-05 | RF13 | Unitario | `kits-leave.spec.ts` | Salir sin kit | No se puede completar | Sí |
| T-06 | RF7 | Unitario | `store.spec.ts`, `store-emergencies.spec.ts` | Exportar/importar con cada alcance; archivo de otro alcance | Sin datos personales en «solo emergencias»; rechazo de alcance incorrecto | Sí |
| T-07 | RF7, RNF4 | Unitario | `store*.spec.ts` | Importar copias antiguas, corruptas o con valores no válidos | `normalize` sanea sin lanzar | Sí |
| T-08 | RF7b | Unitario | `backup.spec.ts` | Sin datos / nunca exportado / 14 días | Avisa solo cuando corresponde | Sí |
| T-09 | RNF5 | Unitario | `persist.spec.ts` | Concedido, denegado, sin API | Estado correcto sin error | Sí |
| T-10 | RF3, RF3b | Unitario + integración | `notify.spec.ts`, `store-family.spec.ts`, `family.spec.ts` | Marcadores, enlaces SMS/WhatsApp/Telegram, menú de compartir, sin nombre | Mensaje y enlaces correctos; `&` en SMS de iPhone | Sí |
| T-11 | RF6a-c | Unitario + integración | `device.spec.ts` | Linterna (sin API, torch, sin flash, denegado), brújula (iPhone, Android, sin sensor), SOS, temporizadores | Sin errores; avisos correctos; recursos liberados | Sí |
| T-12 | RF5, RNF8 | Unitario | `threats.spec.ts`, `resources.spec.ts` | Validar fuentes, referencias y plantas | Fuentes con https/fecha/nivel; sin setas comestibles | Sí |
| T-13 | RF10, RF12, RF14 | Integración | `app.spec.ts` | Navegar, cambiar de modo, editar en Planificar, abrir Guías | Tres modos; Hoy sin edición; sin botón de llamada | Sí |
| T-14 | RF9 | Integración | `app.spec.ts` | Activar ahorro de batería | Marca el `body` | Sí |
| T-15 | RNF1 | E2E | `npm run build` previo | `npm run e2e` sin red | La app carga y navega offline | Sí (manual de lanzar) |
| T-16 | RNF1 | No funcional | `scripts/shell.test.mjs` | `npm run test:shell` | Pasa | Sí |

## 3. Casos manuales (dispositivo)
| ID caso | Req | Nivel | Precondición | Pasos/Entrada | Resultado esperado | Auto? |
|---|---|---|---|---|---|---|
| M-01 | RNF1 | E2E | PWA publicada | Instalar en iPhone («Añadir a pantalla de inicio») y Android; abrir en modo avión | Abre y navega sin red | No |
| M-02 | RF6a | E2E | iPhone instalada | Herramientas › Linterna | Luz de pantalla encendida y fija; avisa de que no hay flash LED | No |
| M-03 | RF6a | E2E | Android/Chrome | Linterna | Enciende el LED; al apagar se libera la cámara; denegar permiso no rompe | No |
| M-04 | RF6b | E2E | iPhone | Brújula | Pide permiso; el norte magnético sigue al móvil | No |
| M-05 | RF7 | E2E | Datos en PC y móvil | Exportar en PC e importar en móvil (ambos alcances) | Los datos llegan; el ahorro de batería no se importa | No |
| M-06 | RF3b | E2E | iPhone/Android | Avisar a la familia | Se abre el menú de compartir con el mensaje rellenado | No |
| M-07 | RF9 | E2E | Cualquiera | Ahorro de batería | Negro puro, sin animaciones, texto grande | No |
| M-08 | RNF3 | No funcional | SO con «Reducir movimiento» (Windows: Efectos de animación; iOS: Reducir movimiento; Android: Quitar animaciones) | Usar la app y el SOS | La barra (`.bar i`) cambia sin transición y el SOS no parpadea; regla en `app/src/styles.css` | No |
| M-09 | RNF3 | No funcional | Móvil | Revisar objetivos táctiles (≥ 48 px), contraste AA y uso a una mano | Cumple | No |
| M-10 | RNF5, RNF4 | E2E | iPhone | Actualizar la app publicada con datos guardados | No se pierden datos | No |
| M-11 | RNF7 | No funcional | PWA instalada | Medir tamaño de precaché y arranque en frío | ≲ 15 MB y < 2 s | No |

## 4. Riesgos no cubiertos
- Cobertura de líneas no medida en esta tarea (objetivo ≥ 70 %).
- Sin auditoría de accesibilidad automática (axe/Lighthouse) ni lector de pantalla.
- Purga de almacenamiento de iOS tras semanas sin uso: no reproducible; se mitiga con exportación y aviso a 14 días.
- Contenido de seguridad y médico: los tests validan estructura y fuentes, no la exactitud; guías prácticas, mapa y plantas siguen «Pendiente de revisar».
- Actualización del service worker con versiones antiguas instaladas: solo manual (M-10).
- Sin pruebas de rendimiento ni de batería en dispositivo real salvo M-11.
