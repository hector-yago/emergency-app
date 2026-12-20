# emergency-app — Análisis y requisitos (borrador 0.1)

Fecha: 2026-11-06 · Estado: **borrador para validar con el usuario** · Contexto: proyecto nuevo, personal.

> **Aviso de contenido.** Nada de lo aquí recogido sustituye las indicaciones de las autoridades (112, Protección Civil, ES-Alert). Cada ficha de la app llevará fuente y fecha de revisión. Las cifras marcadas *(a contrastar)* proceden de prensa o de campañas autonómicas y deben verificarse en la fuente oficial antes de incluirlas como contenido definitivo.

## 1. Perfil y restricciones (confirmado)
- Ciudad: **Guadalajara (España)**; vida urbana; familia en la misma ciudad.
- **Varias personas** en el hogar; **movilidad reducida / poca resistencia física**; conocimientos de supervivencia escasos.
- Prioridad: **quedarse en casa primero**; huida corta y asistida cuando sea imprescindible.
- Plataformas: Windows, iPhone 17, Android moderno. **PWA Angular offline primero, Capacitor después.**
- Funciona **sin conexión** y con **modo ahorro de batería**.

## 2. Qué se aprovecha de la guía Word y qué no
La guía es una semilla personal, no una fuente validada.

| Se mantiene (replanteado) | Se descarta o se sustituye |
|---|---|
| Clasificar la emergencia para saber qué hacer (tipos 1–4) | Tipos fijos por evento → matriz **duración × amenaza** |
| Kits por nivel (casa 2 sem / mochila 72 h) | Kit "calle indefinido" de monte: tienda, tirachinas, yesca, esterilla, saco, guía de plantas |
| Temporizadores: nevera ≈ 4 h, congelador ≈ 48 h *(coincide con criterios habituales de seguridad alimentaria; a contrastar)* | "Posibles alojamientos" con nombres → datos locales del usuario |
| Documentación esencial en pendrive + papel | Referencias 3A/3B/4A/4B sin definir |
| Efectivo (100 €) | Cantidades fijas (40 L, 3 L) → calculadas por nº de personas |

### Incidencias detectadas en la guía
1. 3A/3B/4A/4B citados pero no definidos.
2. Agua "40 L / 2 semanas" ≈ 1 persona; no escala a varias personas.
3. Faltan: potabilización, **monóxido de carbono** con cocina de butano, riesgo de incendio con velas, medicación crónica, mayores/niños/bebés, mascotas, productos de apoyo (bastón, andador, audífono y pilas), comunicaciones sin cobertura, carga del móvil, qué hacer con el agua del grifo, residuos y higiene sin agua.
4. Duplicados/ambiguos: "Tienda"/"Tienda pequeña", "Vela" ×2, "Pasta? / arroz", Higiene "indefinido" vacío, "Plan de evacuación familiar" vacío.
5. Datos personales (nombres de familiares) → solo en el dispositivo del usuario, **nunca en el repo**.

## 3. Hallazgos de la investigación (primera pasada)
Fuentes consultadas por búsqueda web; **no se localizó la lista estatal oficial del Ministerio del Interior**, solo campañas autonómicas y prensa. Pendiente de verificar en origen.

- **Autonomía de 72 h** recomendada por la Comisión Europea (marzo 2025) y reiterada tras el apagón del 28-abr-2025; consigna principal: **confinarse y no evacuar salvo indicación de las autoridades** ([Ara – campaña Protección Civil de Cataluña](https://es.ara.cat/sociedad/sucesos/tienes-kit-emergencia-casa-generalitat-llamamiento-prepararlo_1_5564865.html), [Maldita.es](https://maldita.es/buloteca/claim/proteccion-civil-de-cataluna-pide-a-la-ciudadania-tener-un-kit-de-emergencias-para-cubrir-necesidades-basicas-durante-3-dias)).
- **Agua**: 1,5 L por persona y día para beber (campaña catalana, *a contrastar*); un artículo del CSIC cita "mínimo 5 L por persona" para 72 h ([Casa de la Ciencia – CSIC](https://www.casadelaciencia.csic.es/es/print/blog/que-debe-incluir-un-kit-emergencia)); Cruz Roja Americana/FEMA: ~3,8 L (1 galón) por persona y día incluyendo higiene. **Propuesta de defecto**: 1,5 L beber + 2 L cocina/higiene = **3,5 L/persona/día**, editable.
- **Contenido común**: agua, comida sin cocinado, radio a pilas, linterna, batería externa, efectivo, medicación personal, botiquín, pastillas de yodo (solo si lo indica Protección Civil), cinta americana, extintor, multiherramienta, higiene, ropa de abrigo y manta térmica, copias de documentos y recetas, productos de apoyo (CSIC; campaña catalana).
- **Revisión del kit cada 6 meses** (campaña catalana, *a contrastar*).
- **Guadalajara – inundación**: PRICAM (plan especial de inundaciones de Castilla-La Mancha) activado en fase de emergencia en marzo 2025 por el Henares, con incidencias en Azuqueca, Alovera, Cabanillas, Torija ([112 CLM](https://112.castillalamancha.es/112/comunicacion/desde-la-activacion-del-pricam-se-han-registrado-31-incidencias-la-gran-mayoria-de), [municipios con riesgo](https://112.castillalamancha.es/proteccion-civil/riesgos/mapa-de-inundaciones/municipios-de-la-provincia-de-guadalajara-con-riesgo-por-inundaciones)). En la capital el Ayuntamiento activó el PLATEMUN; la presencia de La Mota reduce el riesgo según la alcaldesa. Pendiente: mapa SNCZI del MITECO a escala de calle.
- **Guadalajara – industrial/ES-Alert**: PLATECAM activado en alerta por un incendio en una planta de baterías del polígono del Ródano, con 5 mensajes ES-Alert en 8 días ([112 CLM](https://112.castillalamancha.es/112/comunicacion/el-gobierno-regional-desactiva-el-platecam-tras-la-favorable-evolucion-del)). **Confirma que la app debe cubrir "confinamiento por humo/contaminación"**.
- **Nuclear**: central de **Trillo** (Guadalajara) con plan exterior **PENGUA** ([CSN](https://www.csn.es/documents/10182/996765/PENGUA%20-%20Plan%20de%20Emergencia%20Nuclear%20Exterior%20a%20las%20Centrales%20Nucleares%20de%20Jos%C3%A9%20Cabrera%20y%20Trillo%20(Guadalajara))). Pendiente: zonas de planificación y reparto de yodo.
- **Pendientes de investigar**: ola de calor y frío (AEMET/Sanidad), incendio forestal (INFOCAM), sismicidad (IGN, riesgo bajo en la zona), ES-Alert (qué es y cómo actuar), pandemia (Sanidad/OMS), potabilización (OMS), primeros auxilios (Cruz Roja/ERC), conservación de alimentos (AESAN), CO (Sanidad), ciberataque/caída de pagos (INCIBE).

## 4. Matriz de amenazas para Guadalajara (hipótesis a validar)
| Amenaza | Prob. | Impacto | Respuesta principal |
|---|---|---|---|
| Apagón | Media | Alto | Quedarse; agua, radio, linternas, efectivo, neveras |
| Ola de calor / frío / nevada | Alta | Medio-alto | Quedarse; hidratación, vulnerables |
| Inundación (Henares, DANA) | Media | Alto | Evitar cauces, subir de planta, avisos AEMET/ES-Alert |
| Incendio en edificio | Media | Alto | Evacuar ya; salida asistida |
| Incendio industrial / químico | Media | Medio | **Confinar** (ventanas cerradas, radio, ES-Alert) |
| Incendio forestal cercano | Media | Medio | Avisos, preparar salida |
| Corte de agua / desabastecimiento | Media | Medio | Reserva de agua y comida |
| Caída de comunicaciones / pagos / ciberataque | Media | Medio-alto | Efectivo, plan sin cobertura, radio |
| Pandemia | Baja-media | Alto | Quedarse semanas, higiene, medicación |
| Terremoto | Baja | Alto | Agacharse–cubrirse–agarrarse; revisar gas |
| Nuclear/radiológico (Trillo) | Muy baja | Muy alto | Confinar; yodo solo por indicación |
| Conflicto / atentado | Baja | Muy alto | Seguir autoridades; plan familiar |
| Derrumbe | Baja | Alto | Evacuar |

## 5. Taxonomía propuesta
Sustituye los 4 tipos por **dos ejes**:
- **Dónde/cuánto**: Quedarse (horas · días · semanas) / Salir (a casa de familia en la ciudad · evacuación asistida fuera de la ciudad).
- **Amenaza**: lista del apartado 4.
El asistente combina ambos: "Apagón + quedarse días" → checklist ordenado (ahora / primeras 4 h / primer día / día 3+).

## 6. Enfoques alternativos y recomendación
| | A. Casa primero + salida asistida | B. Equilibrado casa/huida | C. Plan familiar como eje |
|---|---|---|---|
| Núcleo | Resiliencia en casa; huida corta | Igual peso a ambos | Coordinación entre domicilios de la familia |
| Encaja con el perfil | **Muy alto** | Medio (huida larga poco realista) | Alto |
| Complejidad | Media | Alta (mapas, rutas) | Media |
| Riesgo | Bajo | Contenido que no usarás | Depende de que la familia lo adopte |

**Recomendación: A como base, con el plan familiar (C) integrado desde el inicio**; huida larga (B) como módulo posterior y básico. Justificación: coincide con la consigna oficial de confinamiento y con vuestra movilidad.

## 7. Requisitos funcionales
- RF1 Asistente "¿Qué pasa?": amenaza × duración → pasos ordenados, marcables, con cuenta atrás de hitos (p. ej. nevera 4 h).
- RF2 Kits (Casa 72 h, Casa 2 semanas, Mochila ligera) calculados según el hogar (adultos, jóvenes, niños, bebés, movilidad reducida, mascotas), vivienda y coche; **personalizables** (editar cantidad, ocultar, añadir propios, restaurar); caducidades y revisión cada 6 meses.
- RF2b Menú «Mi hogar» con contadores por categoría, selector de vivienda (piso 1º / piso 4º / chalet) y coche; el asistente añade pasos específicos (p. ej. 4º piso sin ascensor, butano en chalet, biberones, mascotas).
- RF3 Plan familiar: contactos, puntos de encuentro, quién avisa a quién, qué hacer sin cobertura, apoyo a la persona con movilidad reducida. Datos solo locales.
- RF4 Tarjeta médica / de emergencia offline e imprimible.
- RF5 Biblioteca offline: primeros auxilios, agua, alimentos, cocinar sin luz con seguridad (CO), calor/frío, ES-Alert, confinamiento.
- RF6 Herramientas: linterna (pantalla; flash tras Capacitor), SOS visual, temporizadores, calculadora de agua/comida/autonomía de batería, brújula.
- RF7 Exportar/importar datos (JSON) por la purga de almacenamiento en iOS.
- RF8 Recordatorios de revisión.
- RF9 **Modo ahorro de batería**: negro puro, sin animaciones ni imágenes, tipografía grande, solo contenido crítico; manual y sugerido con batería baja (Battery API si existe).
- RF10 i18n con castellano como base.

## 8. Requisitos no funcionales
- Offline total tras la primera carga (service worker + IndexedDB); sin backend, cuentas ni telemetría.
- Datos personales solo en el dispositivo; cifrado opcional con PIN; datos de ejemplo siempre ficticios.
- Accesibilidad: contraste AA, objetivos ≥ 48 px, una mano, lenguaje simple, uso bajo estrés.
- Precache ≲ 15 MB; arranque < 2 s.
- Riesgo iOS: purga tras semanas sin uso y sin linterna web → exportación periódica y Capacitor posterior.

## 9. Ambigüedades con default propuesto
| Tema | Default |
|---|---|
| Nº de personas | 3 editable (ejemplo del prototipo) |
| Agua | 3,5 L/persona/día |
| Autonomía objetivo | 72 h mínimo; ampliable a 14 días |
| Teléfonos | 112; resto configurable |
| Mapas | Fuera de v1 |
| Notificaciones | Solo recordatorios locales (Capacitor) |
| Cifrado | Opcional v1.1 |

## 10. Decisiones cerradas (2026-11-06)
1. Enfoque **A+C** (casa primero + plan familiar) confirmado.
2. **Hogar parametrizable** mediante menú: adultos, jóvenes, niños, bebés, personas con movilidad reducida y mascotas (contadores). Alimenta cantidades del kit, pasos del asistente y consejos.
3. **Viviendas posibles**: piso 1º, piso 4º (sin ascensor en apagón) y chalet (gas/depósito, más reservas). Se elige una activa y se puede cambiar.
4. **Coche propio**: sí (depósito ≥ ½ ante avisos, cargador de coche, uso solo con ruta indicada).
5. **Kits personalizables**: tipos (Casa 72 h, Casa 2 semanas, Mochila ligera), cantidad editable por elemento, ocultar lo que no se necesite, añadir elementos propios y restaurar los calculados.
6. `CLAUDE.md` del proyecto y `README.md` creados.

### Pendientes
- Perfiles de hogar guardados (p. ej. «Piso 4º» y «Chalet» con su propia configuración y kits) y cambio rápido entre ellos.
- Segunda residencia/familiar fuera de la ciudad: no aplica por ahora.
- Completar la investigación listada en el apartado 3 y redactar contenido con fuente y fecha.
