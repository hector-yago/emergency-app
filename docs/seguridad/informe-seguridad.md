# Informe de verificación de seguridad — emergency-app

Origen: tarea 864 del hub (2026-12-13). Informe **inicial, documental**: recoge los controles existentes y deja explícito lo que no se ejecutó en esta tarea. No se ha ejecutado ningún análisis nuevo.

Fecha: 2026-12-13 · Versión analizada: Angular 22, PWA, sin backend ni base de datos (localStorage) · Edición OWASP usada: 2025 (comprobar si hay una más reciente).

## 1. Resumen ejecutivo
| Área | Resultado |
|---|---|
| Dependencias (`npm audit`) | No ejecutado en esta tarea; se ejecuta (alto/crítico) en cada `publicar-web.ps1` |
| OWASP Top 10 | Parcial: autoevaluación por diseño (sin backend, cuentas ni terceros), sin pruebas dinámicas |
| ENS / ISO 27001 | No aplica por contexto (app personal); no se afirma conformidad |

Hallazgos prioritarios abiertos: SEC-01, SEC-02.

### Qué no puede concluir este informe
- Cumplimiento ENS o ISO 27001.
- Ausencia de vulnerabilidades en dependencias a fecha de hoy.
- Pruebas de intrusión: no se han hecho pruebas dinámicas.

## 2. Metodología y herramientas
| Comprobación | Herramienta | Estado |
|---|---|---|
| Dependencias | `npm audit` (en `publicar-web.ps1`) | Configurado; resultado no registrado |
| Secretos | gitleaks si está instalado; si no, patrones básicos (en `publicar-web.ps1`) | Configurado; resultado no registrado |
| SAST/calidad | ESLint + angular-eslint (`npm run lint` en `app/`) | Configurado; sin reglas de seguridad específicas |
| Revisión del código | No realizada | Pendiente |
| Tests existentes | Vitest (`npm test`) | Cobertura sin medir |

## 3. Dependencias vulnerables
| Etapa | `npm audit` |
|---|---|
| Inicial | No registrado |
| Actual | No ejecutado en esta tarea |

Sin fichero de supresiones.

## 4. OWASP Top 10 (tabla de 2025)
| # | Categoría | Estado | Evidencia |
|---|---|---|---|
| A01 | Control de acceso roto | No aplica | Sin cuentas ni backend; los datos viven en el dispositivo |
| A02 | Configuración de seguridad incorrecta | Parcial | Alojamiento en GitHub Pages (HTTPS); cabeceras no controlables (SEC-02) |
| A03 | Fallos en la cadena de suministro | Parcial | `npm audit` al publicar; sin CI ni SBOM |
| A04 | Fallos criptográficos | Parcial | Datos personales sin cifrar en localStorage (cifrado con PIN pendiente, SEC-01) |
| A05 | Inyección | Parcial | Plantillas Angular con escape por defecto; sin revisión específica de `innerHTML` ni de importación JSON (se sanea con `normalize`) |
| A06 | Diseño inseguro | Cumple | Sin backend ni telemetría; privacidad por diseño (`docs/privacidad.md`) |
| A07 | Fallos de autenticación | No aplica | Sin autenticación |
| A08 | Fallos de integridad de software y datos | Parcial | Importación validada con `normalize` y tests; service worker ngsw sin script propio |
| A09 | Fallos de registro y alertas | No aplica | Sin telemetría por decisión |
| A10 | Gestión incorrecta de condiciones excepcionales | Parcial | Tests de APIs ausentes o denegadas (cámara, sensores, persistencia) |

## 5. Hallazgos y recomendaciones
| ID | Gravedad | Hallazgo | Recomendación |
|---|---|---|---|
| SEC-01 | Media | Tarjeta de emergencia, puntos y nombre se guardan sin cifrar en el dispositivo; la copia JSON completa también | Cifrado opcional con PIN (v1.1); avisar al usuario de proteger el archivo exportado |
| SEC-02 | Baja | GitHub Pages no permite fijar cabeceras (CSP, etc.) | Valorar `<meta>` CSP compatible con Angular y el service worker |
| SEC-03 | Baja | Sin resultados de `npm audit` ni del escáner de secretos registrados | Registrar la salida de cada ejecución de `publicar-web.ps1` en este informe |
| SEC-04 | Baja | Repositorio público: riesgo de subir material personal | Mantener `gh-pages` solo con la web compilada (ADR-0002) y el escáner de secretos |

## 6. Controles técnicos ENS / ISO 27001
No aplica: app personal sin exigencia contractual. Sección omitida.

## 7. Cómo repetir las comprobaciones
```
cd app
npm audit --audit-level=high
npm run lint
npm test
npm run build
npm run e2e
```
Escáner de secretos y publicación: `.\publicar-web.ps1` (`-SoloCompilar` solo compila).
