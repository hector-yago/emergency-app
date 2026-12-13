# 0002. Publicar solo la web compilada en GitHub Pages

- **Estado**: aceptado
- **Fecha**: 2026-12 (decisión del usuario; formalizado el 2026-12-13, tarea 864 del hub)

## Contexto
Para instalar la PWA en iPhone y Android sin tienda hace falta servirla por HTTPS. GitHub Pages con repositorio público lo permite, pero el código fuente, el análisis y la guía personal (`.docx`) no deben quedar públicos.

## Opciones consideradas
| Opción | Coste / consecuencias |
|---|---|
| A. Subir solo la web compilada a la rama `gh-pages` | El fuente queda solo en local; sin CI en el repositorio |
| B. Subir el código fuente y desplegar con workflow | CI y trazabilidad, pero expone `docs/`, `CLAUDE.md` y material personal |
| C. Hosting privado de terceros | Coste y cuentas adicionales |

## Decisión
**A**, mediante `publicar-web.ps1`: compila con `--base-href /<repo>/`, ejecuta `npm audit` (alto/crítico) y un escáner de secretos (gitleaks si está instalado, patrones básicos si no) y sube con identidad noreply. `main` conserva solo el README inicial.

## Consecuencias
- No hay CI mientras el fuente no se suba; si se sube, hay que añadir un workflow con `npm audit` y escáner de secretos.
- Git usa `http.sslBackend=schannel`; nunca se desactiva la verificación SSL.
- El origen del móvil (GitHub Pages) es distinto al del PC: los datos se pasan con la copia JSON.
