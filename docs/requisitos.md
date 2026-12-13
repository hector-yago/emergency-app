# Requisitos — emergency-app

Origen: tarea 864 del hub (2026-12-13). Formaliza en tabla los RF/RNF de `analisis-requisitos.md` (§7-8) y las decisiones cerradas de `CLAUDE.md`; no los duplica en prosa. Estado: **Hecho** (implementado y con test), **Parcial**, **Pendiente**. Lo marcado *(supuesto)* no está confirmado por el usuario.

## 1. Requisitos funcionales
| ID | Requisito | Prioridad | Criterio | Estado |
|---|---|---|---|---|
| RF1 | Asistente por amenaza: Alerta y Emergencia preguntan el tipo y muestran sus fases en orden, marcables | Alta | Elegir tipo muestra las fases de alerta o emergencia de esa amenaza y permite marcar pasos | Hecho |
| RF2 | Kits (Casa 72 h, Casa 2 semanas, Mochila ligera) calculados según hogar, vivienda y coche | Alta | Agua = 3,5 L/persona/día; los elementos cambian con el hogar, la vivienda y el coche | Hecho |
| RF2b | Kits personalizables: editar cantidad, ocultar, añadir propios, restaurar; kits propios desde plantilla | Alta | Las cantidades editadas y los ocultos se respetan; el progreso solo cuenta lo visible | Hecho |
| RF2c | Hogar parametrizable: adultos, jóvenes, niños, bebés, movilidad reducida, mascotas | Alta | Cambiar un contador recalcula los kits | Hecho |
| RF3 | Plan familiar: puntos de encuentro (varios, con indicaciones) y nombre propio, solo en el dispositivo | Alta | Se crean, editan y eligen al decidir si salir | Hecho |
| RF3b | Avisar a la familia con el menú de compartir (o WhatsApp/Telegram/SMS/copiar) sin contactos ni servidor | Media | Sin menú de compartir se ofrecen los tres enlaces y «Copiar mensaje»; el mensaje rellena `{nombre} {modo} {emergencia} {fase} {punto}` | Hecho |
| RF4 | Tarjeta de emergencia por apartados (datos, salud, sanidad y seguro, contactos, otros) | Alta | Se guarda en el dispositivo y no sale en «solo emergencias» | Hecho |
| RF4b | Tarjeta imprimible *(supuesto: de RF4 original)* | Baja | Se puede imprimir desde el navegador | Pendiente |
| RF5 | Biblioteca offline (primeros auxilios, agua, alimentos, CO, calor/frío, ES-Alert, confinamiento), mapa y plantas/setas | Alta | Cada ficha lleva `refs` a fuentes o «sin fuente oficial»; no hay setas comestibles | Hecho (contenido «Pendiente de revisar» en guías prácticas, mapa y plantas) |
| RF6a | Linterna: luz de pantalla siempre; LED solo si el navegador lo permite | Alta | En iPhone avisa de que no hay flash; con torch disponible lo enciende y libera la cámara al apagar | Hecho |
| RF6b | Brújula con sensor de orientación | Media | iPhone pide permiso y usa `webkitCompassHeading`; Android usa el ángulo absoluto; sin sensor o sin datos en 3 s lo dice | Hecho |
| RF6c | SOS visual y temporizadores (predefinidos y propios) | Media | Iniciar, pausar y reiniciar; el SOS no parpadea con «Reducir movimiento» | Hecho |
| RF6d | Calculadora de agua/comida/autonomía de batería | Baja | Estima recargas de móvil | Parcial |
| RF7 | Exportar/importar JSON con alcance (solo emergencias / también datos de Hoy); importar reemplaza | Alta | «Solo emergencias» no contiene datos personales; el ahorro de batería no se importa; un archivo de emergencias se rechaza con alcance «todo» | Hecho |
| RF7b | Aviso si pasan más de 14 días sin exportar la copia completa | Media | No avisa sin datos personales; avisa si nunca se exportó o pasados 14 días | Hecho |
| RF8 | Recordatorios de revisión de kits (caducidades, 6 meses) | Baja | Notificación local | Pendiente (requiere Capacitor) |
| RF9 | Modo ahorro de batería: negro puro, sin animaciones ni imágenes, texto grande | Alta | Se activa en Ajustes y marca el `body`; no se importa | Hecho (sugerencia por batería baja: pendiente) |
| RF10 | Tres modos con semáforo (Preparación, Alerta, Emergencia), cambio manual | Alta | El selector tiene los tres modos y no tiene «Cancelar» | Hecho |
| RF11 | Preparación en 3 fases (base del hogar → material común → por emergencia) con navegación atrás/adelante | Alta | Al 100 % muestra «Toda la información está completada»; cambiar algo anterior reabre su fase | Hecho |
| RF12 | Planificar: único sitio de edición (emergencias, fases, pasos, material, kits, avisos); Hoy solo sigue pasos | Alta | Hoy no ofrece edición de fases | Hecho |
| RF13 | Salir de casa configurable por emergencia (si hace falta, texto y kit) | Alta | Si hace falta salir y no hay kit, la emergencia no se completa | Hecho |
| RF14 | Teléfonos útiles solo en Guías, sin llamada directa | Alta | No hay botón de llamada; el número va en una línea | Hecho |
| RF15 | i18n con castellano como base | Baja | Textos en castellano *(otros idiomas fuera de alcance)* | Parcial |

## 2. Requisitos no funcionales
| ID | Requisito | Prioridad | Criterio | Estado |
|---|---|---|---|---|
| RNF1 | Offline total tras la primera carga, sin backend, cuentas ni telemetría | Alta | `npm run e2e` (sin red, tras `npm run build`) pasa | Hecho |
| RNF2 | Datos personales solo en el dispositivo; ejemplos ficticios; finalidad y retención documentadas | Alta | `docs/privacidad.md` cubre cada dato; el repo no contiene datos reales | Hecho |
| RNF3 | Accesibilidad: objetivos ≥ 48 px, contraste AA, lenguaje simple, movimiento reducido | Alta | `@media (prefers-reduced-motion)` anula animaciones; revisión manual en `plan-pruebas.md` | Parcial (sin auditoría automática) |
| RNF4 | No perder datos al actualizar: normalización de copias antiguas | Alta | `normalize` acepta copias sin los campos nuevos y descarta valores no válidos | Hecho |
| RNF5 | Persistencia: pedir `storage.persist` | Media | Concedido/denegado/no disponible se tratan sin error | Hecho |
| RNF6 | Calidad: cobertura ≥ 70 %, 0 críticas/vulnerabilidades, `npm run lint` limpio | Alta | Cobertura medida y `npm audit` sin altos/críticos | Parcial (cobertura sin medir en esta tarea) |
| RNF7 | Precache ≲ 15 MB y arranque < 2 s | Media | Medido en dispositivo | Pendiente de medir |
| RNF8 | Contenido de seguridad con fuente y fecha; no subir a «leída» sin leer el documento | Alta | Tests de `sources`/`threats` pasan | Hecho |

## 3. Restricciones y fuera de alcance
- Restricciones: sin servidor ni cuentas; 112 solo informativo; publicación solo de la web compilada (ADR-0002).
- Fuera de alcance: sincronización entre dispositivos, contactos o grupos de Telegram, llamada directa, otras ciudades, segunda residencia.

## 4. Entidades principales
Hogar (contadores, vivienda, coche) · Kit (integrado o propio, elementos con cantidad/oculto) · Emergencia (integrada con ediciones, o propia; fases de alerta y de emergencia; salir/kit/puntos) · Punto de encuentro · Tarjeta de emergencia · Temporizador · Mensaje de aviso · Fuente (nivel de verificación).

## 5. Ambigüedades con default
Las de `analisis-requisitos.md` §9 (nº de personas 3, agua 3,5 L, autonomía 72 h, teléfonos 112) siguen vigentes. Adicional *(supuesto)*: política de borrado = «Borrar datos» en Ajustes elimina todo el almacén local; las integradas eliminadas se pueden restaurar.

## 6. Arquitectura y decisiones
Ver `CLAUDE.md` (estructura) y `docs/adr/`. Decisiones pendientes: Capacitor (flash LED, recordatorios), cifrado con PIN, perfiles de hogar guardados, revisión del contenido «Pendiente de revisar».

## 7. Veredicto
Suficiente para el desarrollo actual: los RF de Alta prioridad están hechos. Pueden arrancar ya: revisión de contenido pendiente, medición de cobertura y accesibilidad, y Capacitor. Trazabilidad requisito → caso en `docs/plan-pruebas.md`.
